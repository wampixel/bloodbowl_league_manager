import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';

import { db } from '../index';
import {
    approvalTable,
    divisionTable,
    keywordTable,
    leagueMemberTable,
    leagueTable,
    matchTable,
    playerTable,
    playerToSkillTable,
    rosterTable,
    seasonTable,
    skillTable,
    teamPlayerSkillTable,
    teamPlayerTable,
    teamTable,
} from '../schema';
import { leagueTables } from './standings';
import { positionLabel, rosterLabel, ruleDescription, skillLabel } from '$lib/server/rules/labels';
import { teamValue } from '$lib/server/rules/bb2025';
import { EMPTY_RECORD } from '$lib/server/rules/table';

import type { Team } from '../schema';
import type { Locale } from '$lib/i18n';
import type { AdvancementKind, Characteristic, PlayerValueInput } from '$lib/server/rules/bb2025';
import type { TeamRecord } from '$lib/server/rules/table';
import type { PositionSkill, RosterOption } from '$lib/types/league';

export const listRosterOptions = async (locale: Locale): Promise<RosterOption[]> => {
    const [rows, skills] = await Promise.all([
        db
            .select({
                roster: rosterTable.uid,
                rosterCode: rosterTable.code,
                rerollCost: rosterTable.reroll_cost,
                apothecary: rosterTable.apothecary,
                position: playerTable.uid,
                positionCode: playerTable.code,
                cost: playerTable.cost,
                quantity: playerTable.quantity,
                move: playerTable.move,
                strength: playerTable.strength,
                agility: playerTable.agility,
                passing: playerTable.passing,
                armour: playerTable.armour,
            })
            .from(rosterTable)
            .innerJoin(playerTable, eq(playerTable.roster, rosterTable.uid))
            .orderBy(asc(rosterTable.code), desc(playerTable.quantity), asc(playerTable.cost)),
        db
            .select({
                position: playerToSkillTable.player,
                code: skillTable.code,
                threshold: playerToSkillTable.threshold,
                keyword: keywordTable.code,
            })
            .from(playerToSkillTable)
            .innerJoin(skillTable, eq(playerToSkillTable.skill, skillTable.uid))
            .leftJoin(keywordTable, eq(playerToSkillTable.keyword, keywordTable.uid)),
    ]);

    const skillsByPosition = new Map<string, PositionSkill[]>();

    for (const skill of skills) {
        const entry: PositionSkill = {
            code: skill.code,
            label: skillLabel(locale, skill.code, {
                threshold: skill.threshold,
                keyword: skill.keyword,
            }),
            description: ruleDescription(locale, skill.code),
        };
        skillsByPosition.set(skill.position, [...(skillsByPosition.get(skill.position) ?? []), entry]);
    }

    const byRoster = new Map<string, RosterOption>();

    for (const row of rows) {
        let option = byRoster.get(row.roster);

        if (!option) {
            option = {
                uid: row.roster,
                label: rosterLabel(locale, row.rosterCode),
                rerollCost: row.rerollCost,
                apothecary: row.apothecary,
                positions: [],
            };
            byRoster.set(row.roster, option);
        }

        option.positions.push({
            uid: row.position,
            label: positionLabel(locale, row.positionCode),
            cost: row.cost,
            max: row.quantity,
            move: row.move,
            strength: row.strength,
            agility: row.agility,
            passing: row.passing,
            armour: row.armour,
            skills: skillsByPosition.get(row.position) ?? [],
        });
    }

    return [...byRoster.values()].sort((a, b) => a.label.localeCompare(b.label, locale));
};

const SKILL_ADVANCEMENT: Record<string, AdvancementKind | null> = {
    roster: null,
    primary_random: 'primary_random',
    primary_chosen: 'primary_chosen',
    secondary_random: 'secondary_random',
    secondary_chosen: 'secondary_chosen',
};

const CHARACTERISTICS: Characteristic[] = ['ma', 'st', 'ag', 'pa', 'av'];

export const teamValues = async (teamUids: string[]): Promise<Map<string, number>> => {
    const values = new Map<string, number>();
    if (!teamUids.length) return values;

    const [teams, players, skills] = await Promise.all([
        db
            .select({
                uid: teamTable.uid,
                rerolls: teamTable.rerolls,
                apothecary: teamTable.apothecary,
                assistantCoaches: teamTable.assistant_coaches,
                cheerleaders: teamTable.cheerleaders,
                dedicatedFans: teamTable.dedicated_fans,
                rerollCost: rosterTable.reroll_cost,
            })
            .from(teamTable)
            .innerJoin(rosterTable, eq(teamTable.roster, rosterTable.uid))
            .where(inArray(teamTable.uid, teamUids)),
        db
            .select({
                uid: teamPlayerTable.uid,
                team: teamPlayerTable.team,
                cost: playerTable.cost,
                dead: teamPlayerTable.dead,
                ma: teamPlayerTable.ma_bonus,
                st: teamPlayerTable.st_bonus,
                ag: teamPlayerTable.ag_bonus,
                pa: teamPlayerTable.pa_bonus,
                av: teamPlayerTable.av_bonus,
            })
            .from(teamPlayerTable)
            .innerJoin(playerTable, eq(teamPlayerTable.position, playerTable.uid))
            .where(inArray(teamPlayerTable.team, teamUids)),
        db
            .select({
                player: teamPlayerSkillTable.team_player,
                source: teamPlayerSkillTable.source,
            })
            .from(teamPlayerSkillTable)
            .innerJoin(teamPlayerTable, eq(teamPlayerSkillTable.team_player, teamPlayerTable.uid))
            .where(inArray(teamPlayerTable.team, teamUids)),
    ]);

    const skillsByPlayer = new Map<string, AdvancementKind[]>();
    for (const skill of skills) {
        const kind = SKILL_ADVANCEMENT[skill.source];
        if (!kind) continue;
        skillsByPlayer.set(skill.player, [...(skillsByPlayer.get(skill.player) ?? []), kind]);
    }

    const squads = new Map<string, PlayerValueInput[]>(teamUids.map(uid => [uid, []]));

    for (const player of players) {
        const advancements: NonNullable<PlayerValueInput['advancements']>
            = (skillsByPlayer.get(player.uid) ?? []).map(kind => ({ kind }));

        for (const characteristic of CHARACTERISTICS)
            for (let raised = 0; raised < player[characteristic]; raised += 1)
                advancements.push({ kind: 'characteristic', characteristic });

        squads.get(player.team)?.push({
            positionCost: player.cost,
            advancements,
            dead: player.dead,
        });
    }

    for (const team of teams)
        values.set(team.uid, teamValue({
            players: squads.get(team.uid) ?? [],
            rerolls: team.rerolls,
            rerollCost: team.rerollCost,
            apothecary: team.apothecary,
            assistantCoaches: team.assistantCoaches,
            cheerleaders: team.cheerleaders,
            dedicatedFans: team.dedicatedFans,
        }));

    return values;
};

export interface TeamCard {
    uid: string
    name: string
    coachName: string
    owner: string
    leagueUid: string
    leagueName: string
    seasonNumber: number
    divisionName: string | null
    roster: string
    rosterCode: string
    status: Team['status']
    record: TeamRecord
    rank: number | null
    teamCount: number
    value: number
}

const teamCardColumns = {
    uid: teamTable.uid,
    name: teamTable.name,
    coachName: teamTable.coach_name,
    owner: teamTable.owner,
    status: teamTable.status,
    leagueUid: leagueTable.uid,
    leagueName: leagueTable.name,
    seasonNumber: seasonTable.number,
    divisionName: divisionTable.name,
    rosterCode: rosterTable.code,
};

type TeamCardRow = {
    [K in keyof typeof teamCardColumns]: K extends 'seasonNumber' | 'divisionName'
        ? number | string | null
        : string
};

const toCards = async (rows: TeamCardRow[], locale: Locale): Promise<TeamCard[]> => {
    if (!rows.length) return [];

    const [tables, values] = await Promise.all([
        leagueTables([...new Set(rows.map(row => String(row.leagueUid)))]),
        teamValues(rows.map(row => String(row.uid))),
    ]);

    return rows.map((row) => {
        const table = tables.get(String(row.leagueUid));
        const uid = String(row.uid);

        return {
            uid,
            name: String(row.name),
            coachName: String(row.coachName),
            owner: String(row.owner),
            leagueUid: String(row.leagueUid),
            leagueName: String(row.leagueName),
            seasonNumber: Number(row.seasonNumber ?? 1),
            divisionName: row.divisionName === null ? null : String(row.divisionName),
            roster: rosterLabel(locale, String(row.rosterCode)),
            rosterCode: String(row.rosterCode),
            status: row.status as Team['status'],
            record: table?.records.get(uid) ?? { ...EMPTY_RECORD },
            rank: table && table.played > 0 ? table.ranks.get(uid) ?? null : null,
            teamCount: table?.teamCount ?? 0,
            value: values.get(uid) ?? 0,
        };
    });
};

const teamCardQuery = () => db
    .select(teamCardColumns)
    .from(teamTable)
    .innerJoin(leagueTable, eq(teamTable.league, leagueTable.uid))
    .innerJoin(rosterTable, eq(teamTable.roster, rosterTable.uid))
    .leftJoin(divisionTable, eq(teamTable.division, divisionTable.uid))
    .leftJoin(
        seasonTable,
        and(eq(seasonTable.league, leagueTable.uid), eq(seasonTable.active, true)),
    );

export const listTeamsForUser = async (
    userUid: string,
    locale: Locale,
): Promise<TeamCard[]> => {
    const rows = await teamCardQuery()
        .where(eq(teamTable.owner, userUid))
        .orderBy(asc(leagueTable.created_at), asc(teamTable.created_at));

    return toCards(rows, locale);
};

export const PLAYER_NAME_MAX = 60;

export const renameTeamPlayers = async (
    teamUid: string,
    owner: string,
    names: Map<string, string>,
): Promise<number> =>
    db.transaction(async (tx) => {
        const team = await tx.query.teamTable.findFirst({
            where: and(eq(teamTable.uid, teamUid), eq(teamTable.owner, owner)),
        });

        if (!team) return 0;

        const players = await tx
            .select({ uid: teamPlayerTable.uid })
            .from(teamPlayerTable)
            .where(eq(teamPlayerTable.team, teamUid));

        const mine = new Set(players.map(player => player.uid));
        let changed = 0;

        for (const [uid, name] of names) {
            if (!mine.has(uid)) continue;

            await tx
                .update(teamPlayerTable)
                .set({ name: name.slice(0, PLAYER_NAME_MAX) })
                .where(eq(teamPlayerTable.uid, uid));

            changed += 1;
        }

        return changed;
    });

export type RemoveOutcome = 'deleted' | 'archived' | 'missing';

export interface RemoveResult {
    outcome: RemoveOutcome
    name: string
}

export const removeTeam = async (
    teamUid: string,
    owner: string,
): Promise<RemoveResult> =>
    db.transaction(async (tx) => {
        const team = await tx.query.teamTable.findFirst({
            where: and(eq(teamTable.uid, teamUid), eq(teamTable.owner, owner)),
        });

        if (!team) return { outcome: 'missing' as const, name: '' };

        const [{ played }] = await tx
            .select({ played: sql<number>`COUNT(*)`.mapWith(Number) })
            .from(matchTable)
            .where(and(
                eq(matchTable.status, 'played'),
                or(eq(matchTable.home_team, teamUid), eq(matchTable.away_team, teamUid)),
            ));

        if (played > 0) {
            await tx
                .update(teamTable)
                .set({ status: 'archived' })
                .where(eq(teamTable.uid, teamUid));
            return { outcome: 'archived' as const, name: team.name };
        }

        await tx
            .delete(approvalTable)
            .where(and(
                eq(approvalTable.league, team.league),
                sql`${approvalTable.payload} ->> 'team' = ${teamUid}`,
            ));

        await tx.delete(teamTable).where(eq(teamTable.uid, teamUid));

        return { outcome: 'deleted' as const, name: team.name };
    });

export const getTeamCard = async (
    teamUid: string,
    locale: Locale,
): Promise<TeamCard | null> => {
    const rows = await teamCardQuery().where(eq(teamTable.uid, teamUid)).limit(1);
    const [card] = await toCards(rows, locale);
    return card ?? null;
};

export const listTeamsByLeague = async (
    leagueUid: string,
    locale: Locale,
): Promise<TeamCard[]> => {
    const rows = await teamCardQuery()
        .where(and(eq(teamTable.league, leagueUid), eq(teamTable.status, 'active')))
        .orderBy(asc(teamTable.name));

    const cards = await toCards(rows, locale);
    return cards.sort((a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
      || a.name.localeCompare(b.name, locale));
};

export const listPendingTeamsByLeague = async (
    leagueUid: string,
    locale: Locale,
): Promise<TeamCard[]> => {
    const rows = await teamCardQuery()
        .where(and(eq(teamTable.league, leagueUid), eq(teamTable.status, 'pending')))
        .orderBy(asc(teamTable.name));

    return toCards(rows, locale);
};

export const HELD_TEAM_STATUS = ['draft', 'pending', 'active'] as const;

export const ownedTeamInLeague = async (
    leagueUid: string,
    owner: string,
): Promise<string | null> => {
    const [team] = await db
        .select({ uid: teamTable.uid })
        .from(teamTable)
        .where(and(
            eq(teamTable.league, leagueUid),
            eq(teamTable.owner, owner),
            inArray(teamTable.status, [...HELD_TEAM_STATUS]),
        ))
        .limit(1);

    return team?.uid ?? null;
};

export const teamNameTaken = async (leagueUid: string, name: string): Promise<boolean> => {
    const [row] = await db
        .select({ uid: teamTable.uid })
        .from(teamTable)
        .where(and(eq(teamTable.league, leagueUid), ilike(teamTable.name, name)))
        .limit(1);

    return Boolean(row);
};

export interface TeamSelection {
    position: string
    quantity: number
}

export interface CreateTeamInput {
    league: string
    owner: string
    name: string
    coachName: string
    roster: string
    treasury: number
    rerolls: number
    apothecary: boolean
    assistantCoaches: number
    cheerleaders: number
    dedicatedFans: number
    selection: TeamSelection[]
    status: Extract<Team['status'], 'draft' | 'pending'>
    approvalSummary: string
    joinAsCoach: boolean
}

export type CreateTeamResult
    = | { created: true, uid: string }
      | { created: false, reason: 'already_owns' };

export const createTeam = async (input: CreateTeamInput): Promise<CreateTeamResult> =>
    db.transaction(async (tx) => {
        const [owned] = await tx
            .select({ uid: teamTable.uid })
            .from(teamTable)
            .where(and(
                eq(teamTable.league, input.league),
                eq(teamTable.owner, input.owner),
                inArray(teamTable.status, [...HELD_TEAM_STATUS]),
            ))
            .limit(1);

        if (owned) return { created: false, reason: 'already_owns' };

        const [team] = await tx
            .insert(teamTable)
            .values({
                name: input.name,
                coach_name: input.coachName,
                owner: input.owner,
                league: input.league,
                roster: input.roster,
                treasury: input.treasury,
                rerolls: input.rerolls,
                apothecary: input.apothecary,
                assistant_coaches: input.assistantCoaches,
                cheerleaders: input.cheerleaders,
                dedicated_fans: input.dedicatedFans,
                status: input.status,
            })
            .returning({ uid: teamTable.uid });

        const players = input.selection.flatMap(entry =>
            Array.from({ length: entry.quantity }, () => entry.position));

        if (players.length)
            await tx.insert(teamPlayerTable).values(players.map((position, index) => ({
                team: team.uid,
                position,
                name: '',
                number: index + 1,
            })));

        if (input.status === 'pending')
            await tx.insert(approvalTable).values({
                league: input.league,
                type: 'roster',
                title: input.name,
                summary: input.approvalSummary,
                payload: { team: team.uid },
                submitted_by: input.owner,
            });

        if (input.joinAsCoach)
            await tx
                .insert(leagueMemberTable)
                .values({ league: input.league, user: input.owner, role: 'coach' })
                .onConflictDoNothing();

        return { created: true, uid: team.uid };
    });
