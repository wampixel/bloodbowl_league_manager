import { and, eq, inArray, ne, sql } from 'drizzle-orm';

import { db } from '../index';
import {
    divisionTable,
    matchPerformanceTable,
    matchTable,
    playerTable,
    rosterTable,
    teamPlayerTable,
    teamTable,
} from '../schema';
import { positionLabel, rosterLabel } from '$lib/server/rules/labels';
import { PLAYOFF_SEEDS } from '$lib/server/rules/fixtures';
import { rankTeams, tallyRecord } from '$lib/server/rules/table';

import type { AnyColumn } from 'drizzle-orm';
import type { MatchLine, TeamRecord } from '$lib/server/rules/table';
import type { Locale } from '$lib/i18n';
import type { DivisionSummary } from '$lib/types/league';

export { PLAYOFF_SEEDS as PLAYOFF_PLACES } from '$lib/server/rules/fixtures';

export interface LeagueTable {
    records: Map<string, TeamRecord>
    ranks: Map<string, number>
    teamCount: number
    played: number
}

export const leagueTables = async (
    leagueUids: string[],
): Promise<Map<string, LeagueTable>> => {
    const tables = new Map<string, LeagueTable>();
    if (!leagueUids.length) return tables;

    const teams = await db
        .select({ uid: teamTable.uid, league: teamTable.league })
        .from(teamTable)
        .where(and(inArray(teamTable.league, leagueUids), eq(teamTable.status, 'active')));

    const matches = await db
        .select({
            league: matchTable.league,
            home: matchTable.home_team,
            away: matchTable.away_team,
            homeScore: matchTable.home_score,
            awayScore: matchTable.away_score,
            homeCasualties: matchTable.home_casualties,
            awayCasualties: matchTable.away_casualties,
            playedAt: matchTable.played_at,
            round: matchTable.round,
        })
        .from(matchTable)
        .where(and(
            inArray(matchTable.league, leagueUids),
            eq(matchTable.status, 'played'),
            ne(matchTable.kind, 'friendly'),
        ));

    const lines = new Map<string, MatchLine[]>(teams.map(team => [team.uid, []]));

    for (const match of matches) {
        const playedAt = match.playedAt?.getTime() ?? (match.round ?? 0);

        lines.get(match.home)?.push({
            teamScore: match.homeScore,
            opponentScore: match.awayScore,
            casualties: match.homeCasualties,
            playedAt,
        });
        lines.get(match.away)?.push({
            teamScore: match.awayScore,
            opponentScore: match.homeScore,
            casualties: match.awayCasualties,
            playedAt,
        });
    }

    for (const league of leagueUids) {
        const members = teams.filter(team => team.league === league);
        const records = new Map(
            members.map(team => [team.uid, tallyRecord(lines.get(team.uid) ?? [])]),
        );

        tables.set(league, {
            records,
            ranks: new Map(rankTeams(records).map(entry => [entry.team, entry.rank])),
            teamCount: members.length,
            played: matches.filter(match => match.league === league).length,
        });
    }

    return tables;
};

export interface StandingsEntry {
    uid: string
    name: string
    coachName: string
    roster: string
    divisionUid: string | null
    divisionName: string | null
    rank: number
    qualified: boolean
    record: TeamRecord
}

export interface LeagueStats {
    matchesPlayed: number
    casualties: number
    touchdownsPerMatch: number
}

export interface LeagueStandings {
    entries: StandingsEntry[]
    divisions: DivisionSummary[]
    stats: LeagueStats
}

export const leagueStandings = async (
    leagueUid: string,
    locale: Locale,
): Promise<LeagueStandings> => {
    const [table, teams, divisions] = await Promise.all([
        leagueTables([leagueUid]).then(tables => tables.get(leagueUid)),
        db
            .select({
                uid: teamTable.uid,
                name: teamTable.name,
                coachName: teamTable.coach_name,
                rosterCode: rosterTable.code,
                divisionUid: divisionTable.uid,
                divisionName: divisionTable.name,
            })
            .from(teamTable)
            .innerJoin(rosterTable, eq(teamTable.roster, rosterTable.uid))
            .leftJoin(divisionTable, eq(teamTable.division, divisionTable.uid))
            .where(and(eq(teamTable.league, leagueUid), eq(teamTable.status, 'active'))),
        db
            .select({ uid: divisionTable.uid, name: divisionTable.name })
            .from(divisionTable)
            .where(eq(divisionTable.league, leagueUid)),
    ]);

    const entries: StandingsEntry[] = teams
        .map((team) => {
            const record = table?.records.get(team.uid);
            const rank = table?.ranks.get(team.uid) ?? 0;

            return {
                uid: team.uid,
                name: team.name,
                coachName: team.coachName,
                roster: rosterLabel(locale, team.rosterCode),
                divisionUid: team.divisionUid,
                divisionName: team.divisionName,
                rank,
                qualified: rank > 0 && rank <= PLAYOFF_SEEDS,
                record: record ?? tallyRecord([]),
            };
        })
        .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, locale));

    const touchdowns = entries.reduce((total, entry) => total + entry.record.touchdownsFor, 0);
    const casualties = entries.reduce((total, entry) => total + entry.record.casualties, 0);
    const matchesPlayed = table?.played ?? 0;

    return {
        entries,
        divisions: divisions.map(division => ({
            uid: division.uid,
            name: division.name,
            teamCount: entries.filter(entry => entry.divisionUid === division.uid).length,
        })),
        stats: {
            matchesPlayed,
            casualties,
            touchdownsPerMatch: matchesPlayed ? touchdowns / matchesPlayed : 0,
        },
    };
};

export const LEADER_PLACES = 3;

export interface LeaderEntry {
    player: string
    position: string
    teamUid: string
    teamName: string
    value: number
}

export interface LeagueLeaders {
    scorers: LeaderEntry[]
    bruisers: LeaderEntry[]
    risers: LeaderEntry[]
}

export const leagueLeaders = async (
    leagueUid: string,
    locale: Locale,
): Promise<LeagueLeaders> => {
    const total = (column: AnyColumn) =>
        sql<number>`COALESCE(SUM(${column}), 0)`.mapWith(Number);

    const rows = await db
        .select({
            playerName: teamPlayerTable.name,
            number: teamPlayerTable.number,
            positionCode: playerTable.code,
            teamUid: teamTable.uid,
            teamName: teamTable.name,
            touchdowns: total(matchPerformanceTable.touchdowns),
            casualties: total(matchPerformanceTable.casualties),
            spp: total(matchPerformanceTable.spp_earned),
        })
        .from(matchPerformanceTable)
        .innerJoin(matchTable, eq(matchPerformanceTable.match, matchTable.uid))
        .innerJoin(teamPlayerTable, eq(matchPerformanceTable.team_player, teamPlayerTable.uid))
        .innerJoin(teamTable, eq(teamPlayerTable.team, teamTable.uid))
        .innerJoin(playerTable, eq(teamPlayerTable.position, playerTable.uid))
        .where(and(
            eq(matchTable.league, leagueUid),
            eq(matchTable.status, 'played'),
            ne(matchTable.kind, 'friendly'),
        ))
        .groupBy(
            teamPlayerTable.uid,
            teamPlayerTable.name,
            teamPlayerTable.number,
            playerTable.code,
            teamTable.uid,
            teamTable.name,
        );

    const board = (pick: (row: (typeof rows)[number]) => number): LeaderEntry[] => rows
        .map(row => ({
            player: row.playerName || `#${row.number}`,
            position: positionLabel(locale, row.positionCode),
            teamUid: row.teamUid,
            teamName: row.teamName,
            value: pick(row),
        }))
        .filter(entry => entry.value > 0)
        .sort((a, b) => b.value - a.value || a.player.localeCompare(b.player, locale))
        .slice(0, LEADER_PLACES);

    return {
        scorers: board(row => row.touchdowns),
        bruisers: board(row => row.casualties),
        risers: board(row => row.spp),
    };
};
