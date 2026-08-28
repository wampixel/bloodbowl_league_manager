import { and, eq, inArray } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import { db } from '../index';
import {
    approvalTable,
    matchLineupTable,
    matchPerformanceTable,
    matchTable,
    playerTable,
    teamPlayerTable,
    teamTable,
} from '../schema';
import { writeAudit } from './audit';
import { positionLabel } from '$lib/server/rules/labels';
import {
    LASTING_INJURY_PENALTY,
    canWorsen,
    casualtyEffect,
    dedicatedFansAfter,
    isRatedUpwards,
    sppReward,
    winnings,
} from '$lib/server/rules/bb2025';

import type { NewTeamPlayer } from '../schema';
import type { Transaction } from '../index';
import type { Locale } from '$lib/i18n';
import type { CasualtyOutcome, Characteristic, MatchResult } from '$lib/server/rules/bb2025';

export interface ResultPlayer {
    uid: string
    number: number
    name: string
    position: string
    completions: number
    deflections: number
    interceptions: number
    casualties: number
    touchdowns: number
    mvp: boolean
    casualty: CasualtyOutcome | null
    lastingInjury: Characteristic | null
}

export interface ResultSide {
    teamUid: string
    teamName: string
    coachName: string
    owner: string
    dedicatedFans: number
    attendance: number
    fansRoll: number | null
    noStalling: boolean
    players: ResultPlayer[]
}

export interface ResultSheet {
    matchUid: string
    leagueUid: string
    round: number
    status: 'scheduled' | 'reported' | 'played'
    home: ResultSide
    away: ResultSide
}

const EMPTY_TALLY = {
    completions: 0,
    deflections: 0,
    interceptions: 0,
    casualties: 0,
    touchdowns: 0,
    mvp: false,
    casualty: null,
    lastingInjury: null,
};

export const resultSheet = async (
    matchUid: string,
    locale: Locale,
): Promise<ResultSheet | null> => {
    const homeTeam = alias(teamTable, 'home_result_ref');
    const awayTeam = alias(teamTable, 'away_result_ref');

    const [match] = await db
        .select({
            uid: matchTable.uid,
            league: matchTable.league,
            round: matchTable.round,
            status: matchTable.status,
            homeFans: matchTable.home_fans,
            awayFans: matchTable.away_fans,
            homeFansRoll: matchTable.home_fans_roll,
            awayFansRoll: matchTable.away_fans_roll,
            homeNoStalling: matchTable.home_no_stalling,
            awayNoStalling: matchTable.away_no_stalling,
            homeUid: homeTeam.uid,
            homeName: homeTeam.name,
            homeCoach: homeTeam.coach_name,
            homeOwner: homeTeam.owner,
            homeDedicatedFans: homeTeam.dedicated_fans,
            awayUid: awayTeam.uid,
            awayName: awayTeam.name,
            awayCoach: awayTeam.coach_name,
            awayOwner: awayTeam.owner,
            awayDedicatedFans: awayTeam.dedicated_fans,
        })
        .from(matchTable)
        .innerJoin(homeTeam, eq(homeTeam.uid, matchTable.home_team))
        .innerJoin(awayTeam, eq(awayTeam.uid, matchTable.away_team))
        .where(eq(matchTable.uid, matchUid))
        .limit(1);

    if (!match) return null;

    const [lineup, performances] = await Promise.all([
        db
            .select({
                team: matchLineupTable.team,
                uid: teamPlayerTable.uid,
                number: teamPlayerTable.number,
                name: teamPlayerTable.name,
                positionCode: playerTable.code,
            })
            .from(matchLineupTable)
            .innerJoin(teamPlayerTable, eq(matchLineupTable.team_player, teamPlayerTable.uid))
            .innerJoin(playerTable, eq(teamPlayerTable.position, playerTable.uid))
            .where(eq(matchLineupTable.match, matchUid)),
        db
            .select()
            .from(matchPerformanceTable)
            .where(eq(matchPerformanceTable.match, matchUid)),
    ]);

    const tallies = new Map(performances.map(row => [row.team_player, row]));

    const sideOf = (teamUid: string): ResultPlayer[] => lineup
        .filter(row => row.team === teamUid)
        .map((row) => {
            const tally = tallies.get(row.uid);

            return {
                uid: row.uid,
                number: row.number,
                name: row.name || `#${row.number}`,
                position: positionLabel(locale, row.positionCode),
                ...EMPTY_TALLY,
                ...(tally && {
                    completions: tally.completions,
                    deflections: tally.deflections,
                    interceptions: tally.interceptions,
                    casualties: tally.casualties,
                    touchdowns: tally.touchdowns,
                    mvp: tally.mvp,
                    casualty: tally.casualty,
                    lastingInjury: tally.lasting_injury,
                }),
            };
        })
        .sort((a, b) => a.number - b.number);

    return {
        matchUid: match.uid,
        leagueUid: match.league,
        round: match.round ?? 1,
        status: match.status,
        home: {
            teamUid: match.homeUid,
            teamName: match.homeName,
            coachName: match.homeCoach,
            owner: match.homeOwner,
            dedicatedFans: match.homeDedicatedFans,
            attendance: match.homeFans,
            fansRoll: match.homeFansRoll,
            noStalling: match.homeNoStalling,
            players: sideOf(match.homeUid),
        },
        away: {
            teamUid: match.awayUid,
            teamName: match.awayName,
            coachName: match.awayCoach,
            owner: match.awayOwner,
            dedicatedFans: match.awayDedicatedFans,
            attendance: match.awayFans,
            fansRoll: match.awayFansRoll,
            noStalling: match.awayNoStalling,
            players: sideOf(match.awayUid),
        },
    };
};

export interface PerformanceInput {
    player: string
    completions: number
    deflections: number
    interceptions: number
    casualties: number
    touchdowns: number
    mvp: boolean
    casualty: CasualtyOutcome | null
    lastingInjury: Characteristic | null
}

export interface SideInput {
    attendance: number
    fansRoll: number
    noStalling: boolean
}

export interface ResultInput {
    home: SideInput
    away: SideInput
    performances: PerformanceInput[]
}

export type ReportError
    = | 'not_playing'
        | 'already_played'
        | 'unknown_player'
        | 'bad_roll'
        | 'bad_tally'
        | 'stray_lasting_injury'
        | 'too_many_mvp';

export interface ReportNotice {
    round: number
    home: string
    away: string
    homeScore: number
    awayScore: number
}

export type ReportResult
    = | { reported: true, title: string }
        | { reported: false, reason: ReportError };

const isDie = (value: number): boolean => Number.isInteger(value) && value >= 1 && value <= 6;

const isTally = (value: number): boolean => Number.isInteger(value) && value >= 0;

const sideIsSane = (side: SideInput): boolean =>
    isDie(side.fansRoll) && isTally(side.attendance);

export const reportResult = async (
    matchUid: string,
    owner: string,
    input: ResultInput,
    describe: (notice: ReportNotice) => string,
): Promise<ReportResult> =>
    db.transaction(async (tx) => {
        const homeTeam = alias(teamTable, 'home_report_ref');
        const awayTeam = alias(teamTable, 'away_report_ref');

        const [match] = await tx
            .select({
                uid: matchTable.uid,
                league: matchTable.league,
                round: matchTable.round,
                status: matchTable.status,
                homeUid: homeTeam.uid,
                homeName: homeTeam.name,
                homeOwner: homeTeam.owner,
                awayUid: awayTeam.uid,
                awayName: awayTeam.name,
                awayOwner: awayTeam.owner,
            })
            .from(matchTable)
            .innerJoin(homeTeam, eq(homeTeam.uid, matchTable.home_team))
            .innerJoin(awayTeam, eq(awayTeam.uid, matchTable.away_team))
            .where(eq(matchTable.uid, matchUid))
            .limit(1);

        if (!match) return { reported: false, reason: 'not_playing' };
        if (match.homeOwner !== owner && match.awayOwner !== owner)
            return { reported: false, reason: 'not_playing' };
        if (match.status === 'played') return { reported: false, reason: 'already_played' };

        if (!sideIsSane(input.home) || !sideIsSane(input.away))
            return { reported: false, reason: 'bad_roll' };

        const lineup = await tx
            .select({ team: matchLineupTable.team, player: matchLineupTable.team_player })
            .from(matchLineupTable)
            .where(eq(matchLineupTable.match, matchUid));

        const sideOfPlayer = new Map(lineup.map(row => [row.player, row.team]));

        if (input.performances.some(line => !sideOfPlayer.has(line.player)))
            return { reported: false, reason: 'unknown_player' };

        const counts = (line: PerformanceInput) => [
            line.completions,
            line.deflections,
            line.interceptions,
            line.casualties,
            line.touchdowns,
        ];

        if (input.performances.some(line => !counts(line).every(isTally)))
            return { reported: false, reason: 'bad_tally' };

        if (input.performances.some(line => line.lastingInjury && line.casualty !== 'lasting_injury'))
            return { reported: false, reason: 'stray_lasting_injury' };

        if (input.performances.some(line => line.casualty === 'lasting_injury' && !line.lastingInjury))
            return { reported: false, reason: 'stray_lasting_injury' };

        const sideTotal = (teamUid: string, pick: (line: PerformanceInput) => number) => input
            .performances
            .filter(line => sideOfPlayer.get(line.player) === teamUid)
            .reduce((total, line) => total + pick(line), 0);

        const mvps = (teamUid: string) => input.performances
            .filter(line => sideOfPlayer.get(line.player) === teamUid && line.mvp)
            .length;

        if (mvps(match.homeUid) > 1 || mvps(match.awayUid) > 1)
            return { reported: false, reason: 'too_many_mvp' };

        const homeScore = sideTotal(match.homeUid, line => line.touchdowns);
        const awayScore = sideTotal(match.awayUid, line => line.touchdowns);

        await tx
            .update(matchTable)
            .set({
                home_score: homeScore,
                away_score: awayScore,
                home_casualties: sideTotal(match.homeUid, line => line.casualties),
                away_casualties: sideTotal(match.awayUid, line => line.casualties),
                home_fans: input.home.attendance,
                away_fans: input.away.attendance,
                home_fans_roll: input.home.fansRoll,
                away_fans_roll: input.away.fansRoll,
                home_no_stalling: input.home.noStalling,
                away_no_stalling: input.away.noStalling,
                home_winnings: winnings(input.home.attendance, homeScore, input.home.noStalling),
                away_winnings: winnings(input.away.attendance, awayScore, input.away.noStalling),
                status: 'reported',
            })
            .where(eq(matchTable.uid, matchUid));

        await tx
            .delete(matchPerformanceTable)
            .where(eq(matchPerformanceTable.match, matchUid));

        if (input.performances.length)
            await tx.insert(matchPerformanceTable).values(input.performances.map(line => ({
                match: matchUid,
                team_player: line.player,
                completions: line.completions,
                deflections: line.deflections,
                interceptions: line.interceptions,
                casualties: line.casualties,
                touchdowns: line.touchdowns,
                mvp: line.mvp,
                spp_earned: sppReward(line),
                casualty: line.casualty,
                lasting_injury: line.lastingInjury,
            })));

        const title = `${match.homeName} ${homeScore} - ${awayScore} ${match.awayName}`;
        const summary = describe({
            round: match.round ?? 1,
            home: match.homeName,
            away: match.awayName,
            homeScore,
            awayScore,
        });

        await tx
            .delete(approvalTable)
            .where(and(
                eq(approvalTable.type, 'result'),
                eq(approvalTable.status, 'pending'),
                eq(approvalTable.title, title),
            ));

        await tx.insert(approvalTable).values({
            league: match.league,
            type: 'result',
            title,
            summary,
            payload: { match: matchUid },
            submitted_by: owner,
        });

        await writeAudit(tx, match.league, owner, summary);

        return { reported: true, title };
    });

interface InjuredStats {
    move: number
    strength: number
    agility: number
    passing: number
    armour: number
    maBonus: number
    stBonus: number
    agBonus: number
    paBonus: number
    avBonus: number
}

const CHARACTERISTIC_STATS: Record<
    Characteristic,
    { base: keyof InjuredStats, bonus: keyof InjuredStats }
> = {
    ma: { base: 'move', bonus: 'maBonus' },
    st: { base: 'strength', bonus: 'stBonus' },
    ag: { base: 'agility', bonus: 'agBonus' },
    pa: { base: 'passing', bonus: 'paBonus' },
    av: { base: 'armour', bonus: 'avBonus' },
};

const WORSEN_BONUS: Record<Characteristic, (value: number) => Partial<NewTeamPlayer>> = {
    ma: value => ({ ma_bonus: value }),
    st: value => ({ st_bonus: value }),
    ag: value => ({ ag_bonus: value }),
    pa: value => ({ pa_bonus: value }),
    av: value => ({ av_bonus: value }),
};

const lastingInjuryUpdate = (
    stats: InjuredStats,
    characteristic: Characteristic,
): Partial<NewTeamPlayer> => {
    const { base, bonus } = CHARACTERISTIC_STATS[characteristic];
    const current = isRatedUpwards(characteristic)
        ? stats[base] - stats[bonus]
        : stats[base] + stats[bonus];

    if (!canWorsen(characteristic, current)) return {};

    return WORSEN_BONUS[characteristic](stats[bonus] - LASTING_INJURY_PENALTY);
};

const outcomeFor = (own: number, other: number): MatchResult => {
    if (own > other) return 'win';
    if (own < other) return 'loss';
    return 'draw';
};

export const applyMatchResult = async (
    tx: Transaction,
    matchUid: string,
    approved: boolean,
): Promise<void> => {
    const [match] = await tx
        .select()
        .from(matchTable)
        .where(and(eq(matchTable.uid, matchUid), eq(matchTable.status, 'reported')))
        .limit(1);

    if (!match) return;

    if (!approved) {
        await tx
            .update(matchTable)
            .set({ status: 'scheduled' })
            .where(eq(matchTable.uid, matchUid));
        return;
    }

    const sides = [
        {
            team: match.home_team,
            winnings: match.home_winnings,
            roll: match.home_fans_roll,
            outcome: outcomeFor(match.home_score, match.away_score),
        },
        {
            team: match.away_team,
            winnings: match.away_winnings,
            roll: match.away_fans_roll,
            outcome: outcomeFor(match.away_score, match.home_score),
        },
    ];

    const teams = await tx
        .select({
            uid: teamTable.uid,
            treasury: teamTable.treasury,
            dedicatedFans: teamTable.dedicated_fans,
        })
        .from(teamTable)
        .where(inArray(teamTable.uid, sides.map(side => side.team)));

    const performances = await tx
        .select({
            player: matchPerformanceTable.team_player,
            spp: matchPerformanceTable.spp_earned,
            casualty: matchPerformanceTable.casualty,
            lastingInjury: matchPerformanceTable.lasting_injury,
            currentSpp: teamPlayerTable.spp,
            currentTotal: teamPlayerTable.spp_total,
            niggling: teamPlayerTable.niggling,
            maBonus: teamPlayerTable.ma_bonus,
            stBonus: teamPlayerTable.st_bonus,
            agBonus: teamPlayerTable.ag_bonus,
            paBonus: teamPlayerTable.pa_bonus,
            avBonus: teamPlayerTable.av_bonus,
            move: playerTable.move,
            strength: playerTable.strength,
            agility: playerTable.agility,
            passing: playerTable.passing,
            armour: playerTable.armour,
        })
        .from(matchPerformanceTable)
        .innerJoin(teamPlayerTable, eq(matchPerformanceTable.team_player, teamPlayerTable.uid))
        .innerJoin(playerTable, eq(teamPlayerTable.position, playerTable.uid))
        .where(eq(matchPerformanceTable.match, matchUid));

    await tx
        .update(teamPlayerTable)
        .set({ missing_next_game: false })
        .where(inArray(teamPlayerTable.team, sides.map(side => side.team)));

    for (const line of performances) {
        const effect = line.casualty ? casualtyEffect(line.casualty) : null;

        const update: Partial<NewTeamPlayer> = {
            spp: line.currentSpp + line.spp,
            spp_total: line.currentTotal + line.spp,
        };

        if (effect) {
            update.missing_next_game = effect.missNextGame;
            update.niggling = line.niggling + effect.niggling;
            if (effect.dead) update.dead = true;
            if (effect.lastingInjury && line.lastingInjury)
                Object.assign(update, lastingInjuryUpdate(line, line.lastingInjury));
        }

        await tx
            .update(teamPlayerTable)
            .set(update)
            .where(eq(teamPlayerTable.uid, line.player));
    }

    for (const side of sides) {
        const team = teams.find(row => row.uid === side.team);
        if (!team) continue;

        await tx
            .update(teamTable)
            .set({
                treasury: team.treasury + side.winnings,
                dedicated_fans: side.roll === null
                    ? team.dedicatedFans
                    : dedicatedFansAfter(side.outcome, team.dedicatedFans, side.roll),
            })
            .where(eq(teamTable.uid, side.team));
    }

    await tx
        .delete(teamPlayerTable)
        .where(and(
            inArray(teamPlayerTable.team, sides.map(side => side.team)),
            eq(teamPlayerTable.journeyman, true),
        ));

    await tx
        .update(matchTable)
        .set({ status: 'played', played_at: new Date() })
        .where(eq(matchTable.uid, matchUid));
};
