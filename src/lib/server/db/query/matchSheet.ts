import { and, asc, eq, sql } from 'drizzle-orm';

import { db } from '../index';
import {
    keywordTable,
    playerTable,
    playerToSkillTable,
    rosterTable,
    skillTable,
    teamPlayerSkillTable,
    teamPlayerTable,
    teamTable,
} from '../schema';
import { teamValues } from './team';
import { positionLabel, ruleDescription, skillLabel } from '$lib/server/rules/labels';
import {
    JOURNEYMAN_LONER,
    JOURNEYMAN_SKILL,
    MAX_ADVANCEMENTS,
    MAX_PLAYERS,
    MIN_PLAYERS,
    advancementCost,
    canBeFielded,
    isJourneymanPosition,
    journeymenNeeded,
} from '$lib/server/rules/bb2025';

import type { Locale } from '$lib/i18n';
import type { PositionSkill } from '$lib/types/league';

export type PlayerStatus = 'ok' | 'missing' | 'niggling' | 'dead';

export interface SquadPlayer {
    uid: string
    number: number
    name: string
    position: string
    level: number
    move: number
    strength: number
    agility: number
    passing: number
    armour: number
    stats: string
    skills: PositionSkill[]
    spp: number
    status: PlayerStatus
    selectable: boolean
    journeyman: boolean
}

export interface JourneymanOption {
    position: string
    label: string
}

export interface JourneymenNeed {
    needed: number
    options: JourneymanOption[]
}

export interface RecruitOption {
    position: string
    label: string
    cost: number
    left: number
    affordable: boolean
}

export interface LevelUpCandidate {
    uid: string
    name: string
    position: string
    spp: number
    nextCost: number
}

export interface MatchSheet {
    teamName: string
    roster: string
    value: number
    treasury: number
    dedicatedFans: number
    squad: SquadPlayer[]
    recruits: RecruitOption[]
    levelUps: LevelUpCandidate[]
    journeymen: JourneymenNeed
    minPlayers: number
    maxPlayers: number
}

interface BaseStats {
    move: number
    strength: number
    agility: number
    passing: number
    armour: number
}

interface StatBonus {
    ma: number
    st: number
    ag: number
    pa: number
    av: number
}

const effectiveStats = (base: BaseStats, bonus: StatBonus): BaseStats => ({
    move: base.move + bonus.ma,
    strength: base.strength + bonus.st,
    agility: Math.max(1, base.agility - bonus.ag),
    passing: Math.max(1, base.passing - bonus.pa),
    armour: base.armour + bonus.av,
});

const statLine = (stats: BaseStats): string => [
    `MA ${stats.move}`,
    `ST ${stats.strength}`,
    `AG ${stats.agility}+`,
    `PA ${stats.passing}+`,
    `AV ${stats.armour}+`,
].join(' · ');

const statusOf = (player: {
    dead: boolean
    niggling: number
    missingNextGame: boolean
}): PlayerStatus => {
    if (player.dead) return 'dead';
    if (player.missingNextGame) return 'missing';
    if (player.niggling > 0) return 'niggling';
    return 'ok';
};

export const matchSheet = async (
    teamUid: string,
    locale: Locale,
): Promise<MatchSheet | null> => {
    const team = await db
        .select({
            uid: teamTable.uid,
            name: teamTable.name,
            treasury: teamTable.treasury,
            dedicatedFans: teamTable.dedicated_fans,
            roster: rosterTable.uid,
            rosterCode: rosterTable.code,
        })
        .from(teamTable)
        .innerJoin(rosterTable, eq(teamTable.roster, rosterTable.uid))
        .where(eq(teamTable.uid, teamUid))
        .limit(1)
        .then(rows => rows[0]);

    if (!team) return null;

    const [players, acquired, innate, positions, values] = await Promise.all([
        db
            .select({
                uid: teamPlayerTable.uid,
                number: teamPlayerTable.number,
                name: teamPlayerTable.name,
                spp: teamPlayerTable.spp,
                advancements: teamPlayerTable.advancements,
                dead: teamPlayerTable.dead,
                niggling: teamPlayerTable.niggling,
                missingNextGame: teamPlayerTable.missing_next_game,
                journeyman: teamPlayerTable.journeyman,
                ma: teamPlayerTable.ma_bonus,
                st: teamPlayerTable.st_bonus,
                ag: teamPlayerTable.ag_bonus,
                pa: teamPlayerTable.pa_bonus,
                av: teamPlayerTable.av_bonus,
                position: playerTable.uid,
                positionCode: playerTable.code,
                move: playerTable.move,
                strength: playerTable.strength,
                agility: playerTable.agility,
                passing: playerTable.passing,
                armour: playerTable.armour,
            })
            .from(teamPlayerTable)
            .innerJoin(playerTable, eq(teamPlayerTable.position, playerTable.uid))
            .where(eq(teamPlayerTable.team, teamUid))
            .orderBy(asc(teamPlayerTable.number)),
        db
            .select({
                player: teamPlayerSkillTable.team_player,
                code: skillTable.code,
                threshold: teamPlayerSkillTable.threshold,
                keyword: keywordTable.code,
            })
            .from(teamPlayerSkillTable)
            .innerJoin(skillTable, eq(teamPlayerSkillTable.skill, skillTable.uid))
            .innerJoin(teamPlayerTable, eq(teamPlayerSkillTable.team_player, teamPlayerTable.uid))
            .leftJoin(keywordTable, eq(teamPlayerSkillTable.keyword, keywordTable.uid))
            .where(eq(teamPlayerTable.team, teamUid)),
        db
            .select({
                position: playerToSkillTable.player,
                code: skillTable.code,
                threshold: playerToSkillTable.threshold,
                keyword: keywordTable.code,
            })
            .from(playerToSkillTable)
            .innerJoin(skillTable, eq(playerToSkillTable.skill, skillTable.uid))
            .innerJoin(playerTable, eq(playerToSkillTable.player, playerTable.uid))
            .leftJoin(keywordTable, eq(playerToSkillTable.keyword, keywordTable.uid))
            .where(eq(playerTable.roster, team.roster)),
        db
            .select({
                uid: playerTable.uid,
                code: playerTable.code,
                cost: playerTable.cost,
                quantity: playerTable.quantity,
                taken: sql<number>`(
                    SELECT COUNT(*) FROM ${teamPlayerTable}
                    WHERE ${teamPlayerTable.team} = ${teamUid}
                      AND ${teamPlayerTable.position} = ${playerTable.uid}
                )`.mapWith(Number),
            })
            .from(playerTable)
            .where(eq(playerTable.roster, team.roster))
            .orderBy(asc(playerTable.cost)),
        teamValues([teamUid]),
    ]);

    const skillsByPlayer = new Map<string, PositionSkill[]>();
    const skillsByPosition = new Map<string, PositionSkill[]>();

    const toSkill = (row: {
        code: string
        threshold: number | null
        keyword: string | null
    }): PositionSkill => ({
        code: row.code,
        label: skillLabel(locale, row.code, {
            threshold: row.threshold,
            keyword: row.keyword,
        }),
        description: ruleDescription(locale, row.code),
    });

    for (const row of innate) {
        skillsByPosition.set(
            row.position,
            [...(skillsByPosition.get(row.position) ?? []), toSkill(row)],
        );
    }

    for (const row of acquired) {
        skillsByPlayer.set(row.player, [...(skillsByPlayer.get(row.player) ?? []), toSkill(row)]);
    }

    const squad: SquadPlayer[] = players.map((player) => {
        const stats = effectiveStats(player, player);
        const skills = [
            ...(skillsByPosition.get(player.position) ?? []),
            ...(skillsByPlayer.get(player.uid) ?? []),
        ];

        return {
            uid: player.uid,
            number: player.number,
            name: player.name || `#${player.number}`,
            position: positionLabel(locale, player.positionCode),
            level: player.advancements + 1,
            ...stats,
            stats: statLine(stats),
            skills: skills.filter(
                (skill, index) => skills.findIndex(other => other.code === skill.code) === index,
            ),
            spp: player.spp,
            status: statusOf(player),
            selectable: canBeFielded(player),
            journeyman: player.journeyman,
        };
    });

    const recruits: RecruitOption[] = positions
        .map(position => ({
            position: position.uid,
            label: positionLabel(locale, position.code),
            cost: position.cost,
            left: position.quantity - position.taken,
            affordable: position.cost <= team.treasury,
        }))
        .filter(option => option.left > 0);

    const levelUps: LevelUpCandidate[] = squad
        .map((player, index) => ({ player, advancements: players[index].advancements }))
        .filter(entry => entry.advancements < MAX_ADVANCEMENTS
            && entry.player.spp >= advancementCost('primary_random', entry.advancements + 1))
        .map(entry => ({
            uid: entry.player.uid,
            name: entry.player.name,
            position: entry.player.position,
            spp: entry.player.spp,
            nextCost: advancementCost('primary_random', entry.advancements + 1),
        }));

    const journeymen: JourneymenNeed = {
        needed: journeymenNeeded(squad.filter(player => player.selectable).length, squad.length),
        options: positions
            .filter(position => isJourneymanPosition(position.quantity))
            .map(position => ({
                position: position.uid,
                label: positionLabel(locale, position.code),
            })),
    };

    return {
        teamName: team.name,
        roster: team.rosterCode,
        value: values.get(teamUid) ?? 0,
        treasury: team.treasury,
        dedicatedFans: team.dedicatedFans,
        squad,
        recruits,
        levelUps,
        journeymen,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
    };
};

export type HireError = 'squad_full' | 'no_slot' | 'too_poor' | 'unknown_position';

export type HireResult
    = | { hired: true }
        | { hired: false, reason: HireError };

export const hirePlayer = async (
    teamUid: string,
    owner: string,
    positionUid: string,
): Promise<HireResult> =>
    db.transaction(async (tx) => {
        const team = await tx.query.teamTable.findFirst({
            where: and(eq(teamTable.uid, teamUid), eq(teamTable.owner, owner)),
        });

        if (!team) return { hired: false, reason: 'unknown_position' };

        const position = await tx.query.playerTable.findFirst({
            where: and(eq(playerTable.uid, positionUid), eq(playerTable.roster, team.roster)),
        });

        if (!position) return { hired: false, reason: 'unknown_position' };

        const roster = await tx
            .select({ number: teamPlayerTable.number, position: teamPlayerTable.position })
            .from(teamPlayerTable)
            .where(eq(teamPlayerTable.team, teamUid));

        if (roster.length >= MAX_PLAYERS) return { hired: false, reason: 'squad_full' };

        const taken = roster.filter(player => player.position === positionUid).length;
        if (taken >= position.quantity) return { hired: false, reason: 'no_slot' };

        if (position.cost > team.treasury) return { hired: false, reason: 'too_poor' };

        const used = new Set(roster.map(player => player.number));
        let number = 1;
        while (used.has(number)) number += 1;

        await tx.insert(teamPlayerTable).values({
            team: teamUid,
            position: positionUid,
            name: '',
            number,
        });

        await tx
            .update(teamTable)
            .set({ treasury: team.treasury - position.cost })
            .where(eq(teamTable.uid, teamUid));

        return { hired: true };
    });

export type JourneymanError = 'not_short' | 'squad_full' | 'unknown_position';

export type JourneymanResult
    = | { taken: true, count: number }
        | { taken: false, reason: JourneymanError };

export const takeOnJourneymen = async (
    teamUid: string,
    owner: string,
    positionUid: string,
): Promise<JourneymanResult> =>
    db.transaction(async (tx) => {
        const team = await tx.query.teamTable.findFirst({
            where: and(eq(teamTable.uid, teamUid), eq(teamTable.owner, owner)),
        });

        if (!team) return { taken: false, reason: 'unknown_position' };

        const position = await tx.query.playerTable.findFirst({
            where: and(eq(playerTable.uid, positionUid), eq(playerTable.roster, team.roster)),
        });

        if (!position || !isJourneymanPosition(position.quantity))
            return { taken: false, reason: 'unknown_position' };

        const roster = await tx
            .select({
                number: teamPlayerTable.number,
                dead: teamPlayerTable.dead,
                missingNextGame: teamPlayerTable.missing_next_game,
            })
            .from(teamPlayerTable)
            .where(eq(teamPlayerTable.team, teamUid));

        const count = journeymenNeeded(roster.filter(canBeFielded).length, roster.length);

        if (count === 0)
            return {
                taken: false,
                reason: roster.length >= MAX_PLAYERS ? 'squad_full' : 'not_short',
            };

        const loner = await tx.query.skillTable.findFirst({
            where: eq(skillTable.code, JOURNEYMAN_SKILL),
        });

        if (!loner) throw new Error(`the ${JOURNEYMAN_SKILL} skill is missing from the rules data`);

        const used = new Set(roster.map(player => player.number));
        const numbers: number[] = [];

        for (let number = 1; numbers.length < count; number += 1) {
            if (!used.has(number)) numbers.push(number);
        }

        const created = await tx
            .insert(teamPlayerTable)
            .values(numbers.map(number => ({
                team: teamUid,
                position: positionUid,
                name: '',
                number,
                journeyman: true,
            })))
            .returning({ uid: teamPlayerTable.uid });

        await tx.insert(teamPlayerSkillTable).values(created.map(player => ({
            team_player: player.uid,
            skill: loner.uid,
            threshold: JOURNEYMAN_LONER,
            source: 'journeyman' as const,
        })));

        return { taken: true, count };
    });
