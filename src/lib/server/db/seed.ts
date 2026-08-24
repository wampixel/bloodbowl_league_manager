import { and, eq } from 'drizzle-orm';

import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

import * as schema from './schema';
import {
    keywordTable,
    playerTable,
    playerToKeywordTable,
    playerToSkillTable,
    rosterTable,
    skillTable,
} from './schema/rules';

import { ROSTERS_RULES } from './static/rules';
import { SKILLS } from './static/skills';

type Database = PostgresJsDatabase<typeof schema>;

const seedSkills = async (db: Database): Promise<Map<string, string>> => {
    const stored = await db.query.skillTable.findMany({});
    const byCode = new Map(stored.map(skill => [skill.code, skill]));

    const missing = SKILLS.filter(skill => !byCode.has(skill.code));
    if (missing.length > 0) {
        const inserted = await db.insert(skillTable).values(missing).returning();
        for (const skill of inserted) byCode.set(skill.code, skill);
    }

    for (const skill of SKILLS) {
        const current = byCode.get(skill.code);
        if (!current) continue;

        const stale = current.type !== skill.type
            || current.mandatory !== skill.mandatory
            || current.parameter !== (skill.parameter ?? null);

        if (stale)
            await db.update(skillTable)
                .set({
                    type: skill.type,
                    mandatory: skill.mandatory,
                    parameter: skill.parameter ?? null,
                })
                .where(eq(skillTable.uid, current.uid));
    }

    return new Map([...byCode].map(([code, skill]) => [code, skill.uid]));
};

const seedKeywords = async (db: Database): Promise<Map<string, string>> => {
    const codes = [...new Set(
        Object.values(ROSTERS_RULES).flatMap(roster => roster.players.flatMap(player => [
            ...player.keywords,
            ...player.skills.map(skill => skill.keyword).filter(code => code !== undefined),
        ])),
    )];

    const stored = await db.query.keywordTable.findMany({});
    const byCode = new Map(stored.map(keyword => [keyword.code, keyword.uid]));

    const missing = codes.filter(code => !byCode.has(code)).map(code => ({ code }));
    if (missing.length > 0) {
        const inserted = await db.insert(keywordTable).values(missing).returning();
        for (const keyword of inserted) byCode.set(keyword.code, keyword.uid);
    }

    return byCode;
};

export const seed = async (db: Database) => {
    const skillIds = await seedSkills(db);
    const keywordIds = await seedKeywords(db);

    for (const [code, team] of Object.entries(ROSTERS_RULES)) {
        const { players, ...rosterData } = team;

        let roster = await db.query.rosterTable.findFirst({
            where: eq(rosterTable.code, code),
        });
        if (!roster) {
            const inserted = await db
                .insert(rosterTable)
                .values([{ code, ...rosterData }])
                .onConflictDoNothing()
                .returning();
            roster = inserted[0];
        }
        if (!roster) throw new Error(`Seed failed: roster ${code} could not be inserted`);

        for (const item of players) {
            const { skills, keywords, ...player } = item;

            const existing = await db.query.playerTable.findFirst({
                where: and(
                    eq(playerTable.code, player.code),
                    eq(playerTable.roster, roster.uid),
                ),
            });
            if (existing) continue;

            const [created] = await db
                .insert(playerTable)
                .values({ ...player, roster: roster.uid })
                .returning();
            if (!created)
                throw new Error(`Seed failed: player ${player.code} could not be inserted`);

            const skillRows = skills.flatMap((skill) => {
                const skillUid = skillIds.get(skill.code);
                if (!skillUid) return [];

                return [{
                    player: created.uid,
                    skill: skillUid,
                    threshold: skill.threshold ?? null,
                    keyword: skill.keyword ? keywordIds.get(skill.keyword) ?? null : null,
                }];
            });
            if (skillRows.length > 0)
                await db.insert(playerToSkillTable).values(skillRows).onConflictDoNothing();

            const keywordRows = keywords
                .filter(keyword => keywordIds.has(keyword))
                .map(keyword => ({
                    player: created.uid,
                    keyword: keywordIds.get(keyword) as string,
                }));
            if (keywordRows.length > 0)
                await db.insert(playerToKeywordTable).values(keywordRows).onConflictDoNothing();
        }
    }
};
