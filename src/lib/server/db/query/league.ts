import { and, asc, eq, ilike, sql } from 'drizzle-orm';

import { db } from '../index';
import {
    approvalTable,
    divisionTable,
    leagueMemberTable,
    leagueTable,
    seasonTable,
    teamTable,
} from '../schema';
import { pendingTeamsWithoutApproval } from './admin';
import { toRoman } from '$lib/utils/format';

import type { League } from '../schema';
import type { DivisionSummary, LeagueSummary, Role } from '$lib/types/league';

const activeTeamCount = sql<number>`(
    SELECT COUNT(*) FROM ${teamTable}
    WHERE ${teamTable.league} = ${leagueTable.uid} AND ${teamTable.status} = 'active'
)`.mapWith(Number);

interface LeagueRow {
    uid: string
    name: string
    visibility: 'public' | 'private'
    opponentRostersVisible: boolean
    tvCap: number
    role: Role
    seasonNumber: number | null
    round: number | null
    rounds: number | null
    teamCount: number
}

const toSummary = (row: LeagueRow): LeagueSummary => ({
    uid: row.uid,
    name: row.name,
    seasonNumber: row.seasonNumber ?? 1,
    seasonRoman: toRoman(row.seasonNumber ?? 1),
    round: row.round ?? 1,
    rounds: row.rounds ?? 1,
    teamCount: row.teamCount,
    role: row.role,
    visibility: row.visibility,
    opponentRostersVisible: row.opponentRostersVisible,
    tvCap: row.tvCap,
});

export const listLeaguesForUser = async (userUid: string): Promise<LeagueSummary[]> => {
    const rows = await db
        .select({
            uid: leagueTable.uid,
            name: leagueTable.name,
            visibility: leagueTable.visibility,
            opponentRostersVisible: leagueTable.opponent_rosters_visible,
            tvCap: leagueTable.tv_cap,
            role: leagueMemberTable.role,
            seasonNumber: seasonTable.number,
            round: seasonTable.current_round,
            rounds: seasonTable.rounds,
            teamCount: activeTeamCount,
        })
        .from(leagueMemberTable)
        .innerJoin(leagueTable, eq(leagueMemberTable.league, leagueTable.uid))
        .leftJoin(
            seasonTable,
            and(eq(seasonTable.league, leagueTable.uid), eq(seasonTable.active, true)),
        )
        .where(eq(leagueMemberTable.user, userUid))
        .orderBy(asc(leagueTable.created_at));

    return rows.map(toSummary);
};

export const getLeagueSummary = async (
    league: League,
    role: Role,
): Promise<LeagueSummary> => {
    const [row] = await db
        .select({
            seasonNumber: seasonTable.number,
            round: seasonTable.current_round,
            rounds: seasonTable.rounds,
            teamCount: activeTeamCount,
        })
        .from(leagueTable)
        .leftJoin(
            seasonTable,
            and(eq(seasonTable.league, leagueTable.uid), eq(seasonTable.active, true)),
        )
        .where(eq(leagueTable.uid, league.uid));

    return toSummary({
        uid: league.uid,
        name: league.name,
        visibility: league.visibility,
        opponentRostersVisible: league.opponent_rosters_visible,
        tvCap: league.tv_cap,
        role,
        seasonNumber: row?.seasonNumber ?? null,
        round: row?.round ?? null,
        rounds: row?.rounds ?? null,
        teamCount: row?.teamCount ?? 0,
    });
};

export const listDivisions = async (leagueUid: string): Promise<DivisionSummary[]> => {
    const rows = await db
        .select({
            uid: divisionTable.uid,
            name: divisionTable.name,
            teamCount: sql<number>`(
                SELECT COUNT(*) FROM ${teamTable}
                WHERE ${teamTable.division} = ${divisionTable.uid}
                  AND ${teamTable.status} = 'active'
            )`.mapWith(Number),
        })
        .from(divisionTable)
        .where(eq(divisionTable.league, leagueUid))
        .orderBy(asc(divisionTable.position), asc(divisionTable.name));

    return rows;
};

const PUBLIC_LEAGUE_LIMIT = 20;

export const listPublicLeagues = async (): Promise<LeagueSummary[]> => {
    const rows = await db
        .select({
            uid: leagueTable.uid,
            name: leagueTable.name,
            visibility: leagueTable.visibility,
            opponentRostersVisible: leagueTable.opponent_rosters_visible,
            tvCap: leagueTable.tv_cap,
            seasonNumber: seasonTable.number,
            round: seasonTable.current_round,
            rounds: seasonTable.rounds,
            teamCount: activeTeamCount,
        })
        .from(leagueTable)
        .leftJoin(
            seasonTable,
            and(eq(seasonTable.league, leagueTable.uid), eq(seasonTable.active, true)),
        )
        .where(eq(leagueTable.visibility, 'public'))
        .orderBy(asc(leagueTable.created_at))
        .limit(PUBLIC_LEAGUE_LIMIT);

    return rows.map(row => toSummary({ ...row, role: 'visitor' }));
};

export const getVisitorLeagueSummary = async (
    leagueUid: string,
): Promise<LeagueSummary | null> => {
    const league = await db.query.leagueTable.findFirst({
        where: eq(leagueTable.uid, leagueUid),
    });
    if (!league || league.visibility === 'private') return null;
    return getLeagueSummary(league, 'visitor');
};

export const getActiveSeason = async (leagueUid: string) =>
    db.query.seasonTable.findFirst({
        where: and(eq(seasonTable.league, leagueUid), eq(seasonTable.active, true)),
    });

export const countPendingApprovals = async (leagueUid: string): Promise<number> => {
    const [[row], orphans] = await Promise.all([
        db
            .select({ pending: sql<number>`COUNT(*)`.mapWith(Number) })
            .from(approvalTable)
            .where(and(
                eq(approvalTable.league, leagueUid),
                eq(approvalTable.status, 'pending'),
            )),
        pendingTeamsWithoutApproval(leagueUid),
    ]);

    return (row?.pending ?? 0) + orphans.length;
};

export interface CreateLeagueInput {
    owner: string
    name: string
    rounds: number
    divisions: string[]
    tvCap: number
    visibility: League['visibility']
    opponentRostersVisible: boolean
    joinMode: League['join_mode']
}

export const ownsLeagueNamed = async (owner: string, name: string): Promise<boolean> => {
    const [row] = await db
        .select({ uid: leagueTable.uid })
        .from(leagueTable)
        .where(and(eq(leagueTable.owner, owner), ilike(leagueTable.name, name)))
        .limit(1);

    return Boolean(row);
};

export const createLeague = async (input: CreateLeagueInput): Promise<string> =>
    db.transaction(async (tx) => {
        const [league] = await tx
            .insert(leagueTable)
            .values({
                name: input.name,
                owner: input.owner,
                visibility: input.visibility,
                opponent_rosters_visible: input.opponentRostersVisible,
                join_mode: input.joinMode,
                tv_cap: input.tvCap,
            })
            .returning({ uid: leagueTable.uid });

        await tx.insert(seasonTable).values({
            league: league.uid,
            name: 'S1',
            number: 1,
            rounds: input.rounds,
            current_round: 1,
            active: true,
        });

        if (input.divisions.length)
            await tx.insert(divisionTable).values(input.divisions.map((name, index) => ({
                league: league.uid,
                name,
                position: index,
            })));

        await tx.insert(leagueMemberTable).values({
            league: league.uid,
            user: input.owner,
            role: 'commissioner',
        });

        return league.uid;
    });
