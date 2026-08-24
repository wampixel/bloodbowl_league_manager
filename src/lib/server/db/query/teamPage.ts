import { and, eq, sql } from 'drizzle-orm';

import { db } from '../index';
import {
    divisionTable,
    matchPerformanceTable,
    matchTable,
    playerTable,
    teamPlayerTable,
    teamTable,
} from '../schema';
import { positionLabel } from '$lib/server/rules/labels';
import { EMPTY_RECORD, outcomeOf, tallyRecord } from '$lib/server/rules/table';

import type { AnyColumn } from 'drizzle-orm';
import type { Locale } from '$lib/i18n';
import type { MatchLine, TeamRecord } from '$lib/server/rules/table';
import type { MatchOutcome } from '$lib/types/league';

export const TEAM_METRICS = [
    'touchdownsFor',
    'touchdownsAgainst',
    'casualtiesFor',
    'casualtiesAgainst',
    'completions',
    'interceptions',
] as const;

export type TeamMetric = (typeof TEAM_METRICS)[number];

const LOWER_IS_BETTER = new Set<TeamMetric>(['touchdownsAgainst', 'casualtiesAgainst']);

export interface MetricLine {
    metric: TeamMetric
    value: number
    average: number
    rank: number | null
}

export interface SplitLine {
    label: string
    record: TeamRecord
}

export interface GameLogEntry {
    uid: string
    round: number | null
    outcome: MatchOutcome
    opponent: string
    opponentUid: string
    score: string
    casualties: number
    playedAt: string | null
}

export interface FriendlyEntry {
    uid: string
    opponent: string
    score: string
    playedAt: string | null
}

export interface RosterLine {
    uid: string
    number: number
    name: string
    rawName: string
    position: string
    games: number
    touchdowns: number
    casualties: number
    completions: number
    interceptions: number
    mvp: number
    spp: number
}

export interface TeamPageData {
    record: TeamRecord
    streak: string
    metrics: MetricLine[]
    splits: SplitLine[]
    log: GameLogEntry[]
    friendlies: FriendlyEntry[]
    roster: RosterLine[]
}

type MetricTotals = Record<TeamMetric, number>;

const emptyMetrics = (): MetricTotals => ({
    touchdownsFor: 0,
    touchdownsAgainst: 0,
    casualtiesFor: 0,
    casualtiesAgainst: 0,
    completions: 0,
    interceptions: 0,
});

const streakOf = (form: MatchOutcome[]): string => {
    if (!form.length) return '—';
    const last = form[form.length - 1];
    let run = 0;
    for (let index = form.length - 1; index >= 0 && form[index] === last; index -= 1) run += 1;
    return `${last}${run}`;
};

export const teamPage = async (
    teamUid: string,
    leagueUid: string,
    locale: Locale,
): Promise<TeamPageData> => {
    const total = (column: AnyColumn) => sql<number>`COALESCE(SUM(${column}), 0)`.mapWith(Number);

    const [matches, divisions, performances, players] = await Promise.all([
        db
            .select({
                uid: matchTable.uid,
                kind: matchTable.kind,
                round: matchTable.round,
                home: matchTable.home_team,
                away: matchTable.away_team,
                homeScore: matchTable.home_score,
                awayScore: matchTable.away_score,
                homeCasualties: matchTable.home_casualties,
                awayCasualties: matchTable.away_casualties,
                playedAt: matchTable.played_at,
            })
            .from(matchTable)
            .where(and(eq(matchTable.league, leagueUid), eq(matchTable.status, 'played'))),
        db
            .select({
                team: teamTable.uid,
                name: teamTable.name,
                division: divisionTable.name,
            })
            .from(teamTable)
            .leftJoin(divisionTable, eq(teamTable.division, divisionTable.uid))
            .where(eq(teamTable.league, leagueUid)),
        db
            .select({
                team: teamPlayerTable.team,
                player: teamPlayerTable.uid,
                completions: total(matchPerformanceTable.completions),
                interceptions: total(matchPerformanceTable.interceptions),
                touchdowns: total(matchPerformanceTable.touchdowns),
                casualties: total(matchPerformanceTable.casualties),
                spp: total(matchPerformanceTable.spp_earned),
                games: sql<number>`COUNT(*)`.mapWith(Number),
                mvp: sql<number>`COALESCE(SUM(CASE WHEN ${matchPerformanceTable.mvp} THEN 1 ELSE 0 END), 0)`.mapWith(Number),
            })
            .from(matchPerformanceTable)
            .innerJoin(teamPlayerTable, eq(matchPerformanceTable.team_player, teamPlayerTable.uid))
            .innerJoin(matchTable, eq(matchPerformanceTable.match, matchTable.uid))
            .where(and(eq(matchTable.league, leagueUid), eq(matchTable.status, 'played')))
            .groupBy(teamPlayerTable.team, teamPlayerTable.uid),
        db
            .select({
                uid: teamPlayerTable.uid,
                number: teamPlayerTable.number,
                name: teamPlayerTable.name,
                positionCode: playerTable.code,
                dead: teamPlayerTable.dead,
            })
            .from(teamPlayerTable)
            .innerJoin(playerTable, eq(teamPlayerTable.position, playerTable.uid))
            .where(eq(teamPlayerTable.team, teamUid)),
    ]);

    const byTeam = new Map(divisions.map(row => [row.team, row]));
    const league = matches.filter(match => match.kind !== 'friendly');

    const totals = new Map<string, MetricTotals>();
    const lines = new Map<string, MatchLine[]>();

    const totalsOf = (team: string): MetricTotals => {
        const known = totals.get(team);
        if (known) return known;

        const fresh = emptyMetrics();
        totals.set(team, fresh);
        return fresh;
    };

    const linesOf = (team: string): MatchLine[] => {
        const known = lines.get(team);
        if (known) return known;

        const fresh: MatchLine[] = [];
        lines.set(team, fresh);
        return fresh;
    };

    for (const match of league) {
        const playedAt = match.playedAt?.getTime() ?? (match.round ?? 0);

        const sides = [
            {
                team: match.home,
                score: match.homeScore,
                against: match.awayScore,
                cas: match.homeCasualties,
                casAgainst: match.awayCasualties,
            },
            {
                team: match.away,
                score: match.awayScore,
                against: match.homeScore,
                cas: match.awayCasualties,
                casAgainst: match.homeCasualties,
            },
        ];

        for (const side of sides) {
            const bucket = totalsOf(side.team);
            bucket.touchdownsFor += side.score;
            bucket.touchdownsAgainst += side.against;
            bucket.casualtiesFor += side.cas;
            bucket.casualtiesAgainst += side.casAgainst;

            linesOf(side.team).push({
                teamScore: side.score,
                opponentScore: side.against,
                casualties: side.cas,
                playedAt,
            });
        }
    }

    for (const row of performances) {
        const bucket = totalsOf(row.team);
        bucket.completions += row.completions;
        bucket.interceptions += row.interceptions;
    }

    const record = tallyRecord(lines.get(teamUid) ?? []);
    const mine = totals.get(teamUid) ?? emptyMetrics();

    const metrics: MetricLine[] = TEAM_METRICS.map((metric) => {
        const value = mine[metric];
        const ordered = [...totals.entries()]
            .map(([team, bucket]) => ({ team, value: bucket[metric] }))
            .sort((a, b) => LOWER_IS_BETTER.has(metric)
                ? a.value - b.value
                : b.value - a.value);

        const position = ordered.findIndex(entry => entry.team === teamUid);

        return {
            metric,
            value,
            average: record.played ? value / record.played : 0,
            rank: record.played && position >= 0 ? position + 1 : null,
        };
    });

    const splitOf = (keep: (match: (typeof league)[number]) => boolean): TeamRecord => {
        const kept = league.filter(match =>
            (match.home === teamUid || match.away === teamUid) && keep(match));

        return tallyRecord(kept.map((match) => {
            const home = match.home === teamUid;
            return {
                teamScore: home ? match.homeScore : match.awayScore,
                opponentScore: home ? match.awayScore : match.homeScore,
                casualties: home ? match.homeCasualties : match.awayCasualties,
                playedAt: match.playedAt?.getTime() ?? (match.round ?? 0),
            };
        }));
    };

    const divisionNames = [...new Set(
        divisions.map(row => row.division).filter((name): name is string => Boolean(name)),
    )].sort((a, b) => a.localeCompare(b, locale));

    const splits: SplitLine[] = [
        { label: 'home', record: splitOf(match => match.home === teamUid) },
        { label: 'away', record: splitOf(match => match.away === teamUid) },
        ...divisionNames.map(name => ({
            label: name,
            record: splitOf((match) => {
                const opponent = match.home === teamUid ? match.away : match.home;
                return byTeam.get(opponent)?.division === name;
            }),
        })),
    ];

    const mineMatches = matches.filter(
        match => match.home === teamUid || match.away === teamUid,
    );

    const entryOf = (match: (typeof matches)[number]) => {
        const home = match.home === teamUid;
        const opponent = home ? match.away : match.home;
        const teamScore = home ? match.homeScore : match.awayScore;
        const opponentScore = home ? match.awayScore : match.homeScore;

        return {
            uid: match.uid,
            opponentUid: opponent,
            opponent: byTeam.get(opponent)?.name ?? '—',
            score: `${teamScore} – ${opponentScore}`,
            outcome: outcomeOf({
                teamScore,
                opponentScore,
                casualties: 0,
                playedAt: 0,
            }),
            casualties: home ? match.homeCasualties : match.awayCasualties,
            playedAt: match.playedAt?.toISOString() ?? null,
            round: match.round,
        };
    };

    const log: GameLogEntry[] = mineMatches
        .filter(match => match.kind !== 'friendly')
        .map(entryOf)
        .sort((a, b) => (b.round ?? 0) - (a.round ?? 0));

    const friendlies: FriendlyEntry[] = mineMatches
        .filter(match => match.kind === 'friendly')
        .map(entryOf)
        .map(entry => ({
            uid: entry.uid,
            opponent: entry.opponent,
            score: entry.score,
            playedAt: entry.playedAt,
        }));

    const statsByPlayer = new Map(performances.map(row => [row.player, row]));

    const roster: RosterLine[] = players
        .map((player) => {
            const stats = statsByPlayer.get(player.uid);
            return {
                uid: player.uid,
                number: player.number,
                name: player.name || `#${player.number}`,
                rawName: player.name,
                position: positionLabel(locale, player.positionCode),
                games: stats?.games ?? 0,
                touchdowns: stats?.touchdowns ?? 0,
                casualties: stats?.casualties ?? 0,
                completions: stats?.completions ?? 0,
                interceptions: stats?.interceptions ?? 0,
                mvp: stats?.mvp ?? 0,
                spp: stats?.spp ?? 0,
            };
        })
        .sort((a, b) => a.number - b.number);

    return {
        record: record.played ? record : { ...EMPTY_RECORD },
        streak: streakOf(record.form),
        metrics,
        splits,
        log,
        friendlies,
        roster,
    };
};
