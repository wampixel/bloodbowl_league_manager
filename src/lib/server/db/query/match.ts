import { and, asc, eq, inArray, min, ne, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import { db } from '../index';
import {
    matchLineupTable,
    matchTable,
    playerTable,
    seasonTable,
    teamPlayerTable,
    teamTable,
} from '../schema';
import { teamValues } from './team';
import { writeAudit } from './audit';
import { getActiveSeason } from './league';
import { positionLabel } from '$lib/server/rules/labels';
import { MAX_PLAYERS, MIN_PLAYERS, canBeFielded } from '$lib/server/rules/bb2025';
import {
    isLocked,
    kickoffOf,
    reportAccess,
    roundCount,
    roundRobin,
    semiFinals,
} from '$lib/server/rules/fixtures';
import { outcomeOf, rankTeams, tallyRecord } from '$lib/server/rules/table';

import type { ReportAccess, SemiLabel } from '$lib/server/rules/fixtures';
import type { Locale } from '$lib/i18n';
import type { MatchLine } from '$lib/server/rules/table';
import type { MatchOutcome } from '$lib/types/league';

export type RoundStatus = 'played' | 'live' | 'final' | 'scheduled';

export interface ScheduleGame {
    uid: string
    homeName: string
    awayName: string
    homeScore: number | null
    awayScore: number | null
    casualties: number
    kickoffAt: Date | null
    outcome: MatchOutcome | null
    report: ReportAccess | null
}

export interface ScheduleRound {
    round: number
    status: RoundStatus
    kickoffAt: Date | null
    games: ScheduleGame[]
}

export interface BracketSeed {
    label: SemiLabel
    homeName: string
    homeSeed: number
    awayName: string
    awaySeed: number
}

export interface LeagueSchedule {
    rounds: ScheduleRound[]
    seasonNumber: number
    semis: BracketSeed[]
    finalRound: number
}

const roundStatusOf = (
    round: number,
    currentRound: number,
    totalRounds: number,
    games: ScheduleGame[],
): RoundStatus => {
    if (games.length && games.every(game => game.homeScore !== null)) return 'played';
    if (round === currentRound) return 'live';
    if (round === totalRounds) return 'final';
    return 'scheduled';
};

export const leagueSchedule = async (
    leagueUid: string,
    viewerUid: string | null,
): Promise<LeagueSchedule | null> => {
    const season = await getActiveSeason(leagueUid);

    if (!season) return null;

    const homeTeam = alias(teamTable, 'home_team_ref');
    const awayTeam = alias(teamTable, 'away_team_ref');

    const rows = await db
        .select({
            uid: matchTable.uid,
            round: matchTable.round,
            homeUid: matchTable.home_team,
            awayUid: matchTable.away_team,
            homeScore: matchTable.home_score,
            awayScore: matchTable.away_score,
            homeCasualties: matchTable.home_casualties,
            awayCasualties: matchTable.away_casualties,
            status: matchTable.status,
            kickoffAt: matchTable.kickoff_at,
            homeName: homeTeam.name,
            awayName: awayTeam.name,
            homeOwner: homeTeam.owner,
            awayOwner: awayTeam.owner,
        })
        .from(matchTable)
        .innerJoin(homeTeam, eq(homeTeam.uid, matchTable.home_team))
        .innerJoin(awayTeam, eq(awayTeam.uid, matchTable.away_team))
        .where(and(
            eq(matchTable.season, season.uid),
            ne(matchTable.kind, 'friendly'),
        ))
        .orderBy(asc(matchTable.round), asc(matchTable.kickoff_at), asc(matchTable.uid));

    const declared = rows.length
        ? await db
            .selectDistinct({ match: matchLineupTable.match, team: matchLineupTable.team })
            .from(matchLineupTable)
            .where(inArray(matchLineupTable.match, rows.map(row => row.uid)))
        : [];

    const sheets = new Set(declared.map(row => `${row.match}|${row.team}`));

    const byRound = new Map<number, ScheduleGame[]>();
    const lines = new Map<string, MatchLine[]>();
    const names = new Map<string, string>();
    let played = 0;

    for (const row of rows) {
        const round = row.round ?? 1;
        const done = row.status === 'played';
        const games = byRound.get(round) ?? [];

        games.push({
            uid: row.uid,
            homeName: row.homeName,
            awayName: row.awayName,
            homeScore: done ? row.homeScore : null,
            awayScore: done ? row.awayScore : null,
            casualties: row.homeCasualties + row.awayCasualties,
            kickoffAt: row.kickoffAt,
            outcome: done
                ? outcomeOf({
                    teamScore: row.homeScore,
                    opponentScore: row.awayScore,
                    casualties: 0,
                    playedAt: 0,
                })
                : null,
            report: reportAccess({
                played: done,
                mine: viewerUid !== null
                    && (row.homeOwner === viewerUid || row.awayOwner === viewerUid),
                sheetsIn: sheets.has(`${row.uid}|${row.homeUid}`)
                    && sheets.has(`${row.uid}|${row.awayUid}`),
            }),
        });
        byRound.set(round, games);

        names.set(row.homeUid, row.homeName);
        names.set(row.awayUid, row.awayName);

        for (const side of [row.homeUid, row.awayUid])
            if (!lines.has(side)) lines.set(side, []);

        if (!done) continue;

        played += 1;
        lines.get(row.homeUid)?.push({
            teamScore: row.homeScore,
            opponentScore: row.awayScore,
            casualties: row.homeCasualties,
            playedAt: round,
        });
        lines.get(row.awayUid)?.push({
            teamScore: row.awayScore,
            opponentScore: row.homeScore,
            casualties: row.awayCasualties,
            playedAt: round,
        });
    }

    const ranked = played
        ? rankTeams(new Map([...lines].map(([uid, entries]) => [uid, tallyRecord(entries)])))
        : [];

    const rounds: ScheduleRound[] = [...byRound.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([round, games]) => ({
            round,
            status: roundStatusOf(round, season.current_round, season.rounds, games),
            kickoffAt: games.find(game => game.kickoffAt)?.kickoffAt ?? null,
            games,
        }));

    return {
        rounds,
        seasonNumber: season.number,
        finalRound: season.rounds + 1,
        semis: semiFinals(ranked.map(entry => entry.team)).map(seed => ({
            label: seed.label,
            homeName: names.get(seed.home) ?? '',
            homeSeed: seed.homeSeed,
            awayName: names.get(seed.away) ?? '',
            awaySeed: seed.awaySeed,
        })),
    };
};

export type GenerateError = 'no_season' | 'too_few_teams' | 'season_started';

export interface GenerateResult {
    created: number
    rounds: number
    error?: GenerateError
}

export interface GenerateNotice {
    season: string
    matches: number
    rounds: number
}

export const generateFixtures = async (
    leagueUid: string,
    actor: string,
    startsAt: Date,
    describe: (notice: GenerateNotice) => string,
): Promise<GenerateResult> =>
    db.transaction(async (tx) => {
        const empty = { created: 0, rounds: 0 };

        const season = await tx.query.seasonTable.findFirst({
            where: and(eq(seasonTable.league, leagueUid), eq(seasonTable.active, true)),
        });

        if (!season) return { ...empty, error: 'no_season' as const };

        const teams = await tx
            .select({ uid: teamTable.uid })
            .from(teamTable)
            .where(and(eq(teamTable.league, leagueUid), eq(teamTable.status, 'active')))
            .orderBy(asc(teamTable.created_at), asc(teamTable.uid));

        if (teams.length < 2) return { ...empty, error: 'too_few_teams' as const };

        const [played] = await tx
            .select({ uid: matchTable.uid })
            .from(matchTable)
            .where(and(
                eq(matchTable.season, season.uid),
                eq(matchTable.status, 'played'),
            ))
            .limit(1);

        if (played) return { ...empty, error: 'season_started' as const };

        await tx
            .delete(matchTable)
            .where(and(eq(matchTable.season, season.uid), eq(matchTable.kind, 'league')));

        const pairings = roundRobin(teams.map(team => team.uid));

        await tx.insert(matchTable).values(pairings.map(pairing => ({
            league: leagueUid,
            season: season.uid,
            round: pairing.round,
            kind: 'league' as const,
            home_team: pairing.home,
            away_team: pairing.away,
            kickoff_at: kickoffOf(startsAt, pairing.round),
        })));

        const rounds = roundCount(teams.length);

        await tx
            .update(seasonTable)
            .set({ rounds, current_round: 1 })
            .where(eq(seasonTable.uid, season.uid));

        await writeAudit(tx, leagueUid, actor, describe({
            season: season.name,
            matches: pairings.length,
            rounds,
        }));

        return { created: pairings.length, rounds };
    });

export interface NextFixture {
    matchUid: string
    round: number
    kickoffAt: Date | null
    locked: boolean
    home: boolean
    opponentUid: string
    opponentName: string
    opponentValue: number
    lineup: string[]
}

export const nextFixture = async (
    teamUid: string,
    now = new Date(),
): Promise<NextFixture | null> => {
    const homeTeam = alias(teamTable, 'home_next_ref');
    const awayTeam = alias(teamTable, 'away_next_ref');

    const [match] = await db
        .select({
            uid: matchTable.uid,
            round: matchTable.round,
            kickoffAt: matchTable.kickoff_at,
            homeUid: matchTable.home_team,
            homeName: homeTeam.name,
            awayUid: matchTable.away_team,
            awayName: awayTeam.name,
        })
        .from(matchTable)
        .innerJoin(homeTeam, eq(homeTeam.uid, matchTable.home_team))
        .innerJoin(awayTeam, eq(awayTeam.uid, matchTable.away_team))
        .where(and(
            eq(matchTable.status, 'scheduled'),
            ne(matchTable.kind, 'friendly'),
            or(eq(matchTable.home_team, teamUid), eq(matchTable.away_team, teamUid)),
        ))
        .orderBy(asc(matchTable.kickoff_at), asc(matchTable.round))
        .limit(1);

    if (!match) return null;

    const home = match.homeUid === teamUid;
    const opponentUid = home ? match.awayUid : match.homeUid;

    const [values, lineup] = await Promise.all([
        teamValues([opponentUid]),
        db
            .select({ player: matchLineupTable.team_player })
            .from(matchLineupTable)
            .where(and(
                eq(matchLineupTable.match, match.uid),
                eq(matchLineupTable.team, teamUid),
            )),
    ]);

    return {
        matchUid: match.uid,
        round: match.round ?? 1,
        kickoffAt: match.kickoffAt,
        locked: isLocked(match.kickoffAt, now),
        home,
        opponentUid,
        opponentName: home ? match.awayName : match.homeName,
        opponentValue: values.get(opponentUid) ?? 0,
        lineup: lineup.map(row => row.player),
    };
};

export interface SheetPlayer {
    uid: string
    number: number
    name: string
    position: string
}

export interface SideSheet {
    teamUid: string
    teamName: string
    coachName: string
    players: SheetPlayer[]
}

export interface FixtureSheets {
    matchUid: string
    kickoffAt: Date | null
    locked: boolean
    home: SideSheet
    away: SideSheet
}

export interface RoundSheets {
    round: number
    fixtures: FixtureSheets[]
}

export const roundSheets = async (
    leagueUid: string,
    locale: Locale,
    now = new Date(),
): Promise<RoundSheets | null> => {
    const season = await getActiveSeason(leagueUid);
    if (!season) return null;

    const homeTeam = alias(teamTable, 'home_sheet_ref');
    const awayTeam = alias(teamTable, 'away_sheet_ref');

    const pending = and(
        eq(matchTable.season, season.uid),
        eq(matchTable.status, 'scheduled'),
        eq(matchTable.kind, 'league'),
    );

    const nextRound = db
        .select({ round: min(matchTable.round) })
        .from(matchTable)
        .where(pending);

    const current = await db
        .select({
            uid: matchTable.uid,
            round: matchTable.round,
            kickoffAt: matchTable.kickoff_at,
            homeUid: matchTable.home_team,
            homeName: homeTeam.name,
            homeCoach: homeTeam.coach_name,
            awayUid: matchTable.away_team,
            awayName: awayTeam.name,
            awayCoach: awayTeam.coach_name,
        })
        .from(matchTable)
        .innerJoin(homeTeam, eq(homeTeam.uid, matchTable.home_team))
        .innerJoin(awayTeam, eq(awayTeam.uid, matchTable.away_team))
        .where(and(pending, eq(matchTable.round, sql`(${nextRound})`)))
        .orderBy(asc(matchTable.kickoff_at), asc(matchTable.uid));

    const round = current[0]?.round ?? null;
    if (round === null) return null;

    const declared = await db
        .select({
            match: matchLineupTable.match,
            team: matchLineupTable.team,
            uid: teamPlayerTable.uid,
            number: teamPlayerTable.number,
            name: teamPlayerTable.name,
            positionCode: playerTable.code,
        })
        .from(matchLineupTable)
        .innerJoin(teamPlayerTable, eq(matchLineupTable.team_player, teamPlayerTable.uid))
        .innerJoin(playerTable, eq(teamPlayerTable.position, playerTable.uid))
        .where(inArray(matchLineupTable.match, current.map(fixture => fixture.uid)))
        .orderBy(asc(teamPlayerTable.number));

    const byside = new Map<string, SheetPlayer[]>();

    for (const row of declared) {
        const key = `${row.match}:${row.team}`;
        const players = byside.get(key) ?? [];
        players.push({
            uid: row.uid,
            number: row.number,
            name: row.name || `#${row.number}`,
            position: positionLabel(locale, row.positionCode),
        });
        byside.set(key, players);
    }

    return {
        round,
        fixtures: current.map(fixture => ({
            matchUid: fixture.uid,
            kickoffAt: fixture.kickoffAt,
            locked: isLocked(fixture.kickoffAt, now),
            home: {
                teamUid: fixture.homeUid,
                teamName: fixture.homeName,
                coachName: fixture.homeCoach,
                players: byside.get(`${fixture.uid}:${fixture.homeUid}`) ?? [],
            },
            away: {
                teamUid: fixture.awayUid,
                teamName: fixture.awayName,
                coachName: fixture.awayCoach,
                players: byside.get(`${fixture.uid}:${fixture.awayUid}`) ?? [],
            },
        })),
    };
};

export type LineupError
    = | 'not_playing'
        | 'locked'
        | 'squad_size'
        | 'unavailable_player';

export interface LineupResult {
    submitted: number
    error?: LineupError
}

export interface LineupNotice {
    round: number
    count: number
}

export const submitLineup = async (
    matchUid: string,
    teamUid: string,
    owner: string,
    playerUids: string[],
    describe: (notice: LineupNotice) => string,
    now = new Date(),
): Promise<LineupResult> =>
    db.transaction(async (tx) => {
        const team = await tx.query.teamTable.findFirst({
            where: and(eq(teamTable.uid, teamUid), eq(teamTable.owner, owner)),
        });

        if (!team) return { submitted: 0, error: 'not_playing' as const };

        const match = await tx.query.matchTable.findFirst({
            where: and(
                eq(matchTable.uid, matchUid),
                eq(matchTable.status, 'scheduled'),
                or(eq(matchTable.home_team, teamUid), eq(matchTable.away_team, teamUid)),
            ),
        });

        if (!match) return { submitted: 0, error: 'not_playing' as const };
        if (isLocked(match.kickoff_at, now)) return { submitted: 0, error: 'locked' as const };

        const wanted = [...new Set(playerUids)];

        if (wanted.length < MIN_PLAYERS || wanted.length > MAX_PLAYERS)
            return { submitted: 0, error: 'squad_size' as const };

        const candidates = await tx
            .select({
                uid: teamPlayerTable.uid,
                dead: teamPlayerTable.dead,
                missingNextGame: teamPlayerTable.missing_next_game,
            })
            .from(teamPlayerTable)
            .where(and(
                eq(teamPlayerTable.team, teamUid),
                inArray(teamPlayerTable.uid, wanted),
            ));

        const players = candidates.filter(canBeFielded);

        if (players.length !== wanted.length)
            return { submitted: 0, error: 'unavailable_player' as const };

        await tx
            .delete(matchLineupTable)
            .where(and(
                eq(matchLineupTable.match, matchUid),
                eq(matchLineupTable.team, teamUid),
            ));

        await tx.insert(matchLineupTable).values(players.map(player => ({
            match: matchUid,
            team: teamUid,
            team_player: player.uid,
        })));

        await writeAudit(tx, match.league, owner, describe({
            round: match.round ?? 1,
            count: players.length,
        }));

        return { submitted: players.length };
    });
