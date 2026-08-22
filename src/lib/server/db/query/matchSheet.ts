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
import { positionLabel, skillLabel } from '$lib/server/rules/labels';
import { MAX_ADVANCEMENTS, MAX_PLAYERS, MIN_PLAYERS, advancementCost } from '$lib/server/rules/bb2025';

import type { Locale } from '$lib/i18n';

export type PlayerStatus = 'ok' | 'missing' | 'niggling' | 'dead';

export interface SquadPlayer {
    uid: string
    number: number
    name: string
    position: string
    level: number
    stats: string
    skills: string[]
    spp: number
    status: PlayerStatus
    selectable: boolean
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
    minPlayers: number
    maxPlayers: number
}

const statLine = (base: {
    move: number
    strength: number
    agility: number
    passing: number
    armour: number
}, bonus: {
    ma: number
    st: number
    ag: number
    pa: number
    av: number
}): string => [
    `MA ${base.move + bonus.ma}`,
    `ST ${base.strength + bonus.st}`,
    `AG ${Math.max(1, base.agility - bonus.ag)}+`,
    `PA ${Math.max(1, base.passing - bonus.pa)}+`,
    `AV ${base.armour + bonus.av}+`,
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

    const skillsByPlayer = new Map<string, string[]>();
    const skillsByPosition = new Map<string, string[]>();

    for (const row of innate) {
        const label = skillLabel(locale, row.code, {
            threshold: row.threshold,
            keyword: row.keyword,
        });
        skillsByPosition.set(row.position, [...(skillsByPosition.get(row.position) ?? []), label]);
    }

    for (const row of acquired) {
        const label = skillLabel(locale, row.code, {
            threshold: row.threshold,
            keyword: row.keyword,
        });
        skillsByPlayer.set(row.player, [...(skillsByPlayer.get(row.player) ?? []), label]);
    }

    const squad: SquadPlayer[] = players.map((player) => {
        const status = statusOf(player);

        return {
            uid: player.uid,
            number: player.number,
            name: player.name || `#${player.number}`,
            position: positionLabel(locale, player.positionCode),
            level: player.advancements + 1,
            stats: statLine(player, player),
            skills: [
                ...(skillsByPosition.get(player.position) ?? []),
                ...(skillsByPlayer.get(player.uid) ?? []),
            ],
            spp: player.spp,
            status,
            selectable: status !== 'dead' && status !== 'missing',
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

    return {
        teamName: team.name,
        roster: team.rosterCode,
        value: values.get(teamUid) ?? 0,
        treasury: team.treasury,
        dedicatedFans: team.dedicatedFans,
        squad,
        recruits,
        levelUps,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
    };
};

export interface HireResult {
    hired: boolean
    reason?: 'squad_full' | 'no_slot' | 'too_poor' | 'unknown_position'
}

export const hirePlayer = async (
    teamUid: string,
    owner: string,
    positionUid: string,
): Promise<HireResult> =>
    db.transaction(async (tx) => {
        const team = await tx.query.teamTable.findFirst({
            where: and(eq(teamTable.uid, teamUid), eq(teamTable.owner, owner)),
        });

        if (!team) return { hired: false, reason: 'unknown_position' as const };

        const position = await tx.query.playerTable.findFirst({
            where: and(eq(playerTable.uid, positionUid), eq(playerTable.roster, team.roster)),
        });

        if (!position) return { hired: false, reason: 'unknown_position' as const };

        const roster = await tx
            .select({ number: teamPlayerTable.number, position: teamPlayerTable.position })
            .from(teamPlayerTable)
            .where(eq(teamPlayerTable.team, teamUid));

        if (roster.length >= MAX_PLAYERS) return { hired: false, reason: 'squad_full' as const };

        const taken = roster.filter(player => player.position === positionUid).length;
        if (taken >= position.quantity) return { hired: false, reason: 'no_slot' as const };

        if (position.cost > team.treasury) return { hired: false, reason: 'too_poor' as const };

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
