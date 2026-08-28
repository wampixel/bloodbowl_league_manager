import { describe, expect, it } from 'vitest';

import {
    firstKickoffDay,
    isLocked,
    kickoffInstant,
    kickoffOf,
    reportAccess,
    roundCount,
    roundRobin,
    semiFinals,
} from './fixtures';

import type { Pairing } from './fixtures';

const squad = (count: number): string[] =>
    Array.from({ length: count }, (_, index) => `t${index + 1}`);

const pairKey = (pairing: Pairing): string => [pairing.home, pairing.away].sort().join('|');

describe('roundCount', () => {
    it('needs two teams before a round exists', () => {
        expect(roundCount(0)).toBe(0);
        expect(roundCount(1)).toBe(0);
    });

    it('gives n-1 rounds for an even count and n for an odd one', () => {
        expect(roundCount(8)).toBe(7);
        expect(roundCount(2)).toBe(1);
        expect(roundCount(7)).toBe(7);
    });
});

describe('roundRobin', () => {
    it('returns nothing when there is no opponent', () => {
        expect(roundRobin([])).toEqual([]);
        expect(roundRobin(['t1'])).toEqual([]);
    });

    it('pairs every team exactly once with every other team', () => {
        const teams = squad(8);
        const pairings = roundRobin(teams);
        const keys = pairings.map(pairKey);

        expect(pairings).toHaveLength((teams.length * (teams.length - 1)) / 2);
        expect(new Set(keys).size).toBe(keys.length);
    });

    it('never asks a team to play twice in the same round', () => {
        for (const count of [4, 5, 8, 9, 12]) {
            const byRound = new Map<number, string[]>();

            for (const pairing of roundRobin(squad(count))) {
                const played = byRound.get(pairing.round) ?? [];
                played.push(pairing.home, pairing.away);
                byRound.set(pairing.round, played);
            }

            for (const played of byRound.values())
                expect(new Set(played).size).toBe(played.length);
        }
    });

    it('rests exactly one team per round when the count is odd', () => {
        const teams = squad(7);
        const pairings = roundRobin(teams);
        const rounds = new Set(pairings.map(pairing => pairing.round));

        expect(rounds.size).toBe(roundCount(teams.length));

        for (const round of rounds) {
            const playing = pairings.filter(pairing => pairing.round === round);
            expect(playing).toHaveLength((teams.length - 1) / 2);
        }
    });

    it('keeps home and away within one game of each other', () => {
        const teams = squad(8);
        const home = new Map(teams.map(team => [team, 0]));
        const away = new Map(teams.map(team => [team, 0]));

        for (const pairing of roundRobin(teams)) {
            home.set(pairing.home, (home.get(pairing.home) ?? 0) + 1);
            away.set(pairing.away, (away.get(pairing.away) ?? 0) + 1);
        }

        for (const team of teams)
            expect(Math.abs((home.get(team) ?? 0) - (away.get(team) ?? 0))).toBeLessThanOrEqual(1);
    });
});

describe('kickoffOf', () => {
    it('spaces the rounds a week apart from the first kickoff', () => {
        const start = new Date('2026-09-04T19:30:00.000Z');

        expect(kickoffOf(start, 1).toISOString()).toBe(start.toISOString());
        expect(kickoffOf(start, 3).toISOString()).toBe('2026-09-18T19:30:00.000Z');
    });
});

describe('firstKickoffDay', () => {
    it('proposes the coming Friday', () => {
        const tuesday = new Date('2026-09-01T12:00:00.000Z');

        expect([firstKickoffDay(tuesday).getUTCDay(), firstKickoffDay(tuesday).getUTCDate()])
            .toEqual([5, 4]);
    });

    it('skips to the following week when today is already Friday', () => {
        const friday = new Date('2026-09-04T12:00:00.000Z');

        expect(friday.getUTCDay()).toBe(5);
        expect(firstKickoffDay(friday).getUTCDate()).toBe(11);
    });
});

describe('kickoffInstant', () => {
    it('reads the typed time in the browser timezone and stores UTC', () => {
        expect(kickoffInstant('2026-09-04', '20:00', -120)?.toISOString())
            .toBe('2026-09-04T18:00:00.000Z');
    });

    it('takes the typed time as UTC when there is no offset', () => {
        expect(kickoffInstant('2026-09-04', '20:00', 0)?.toISOString())
            .toBe('2026-09-04T20:00:00.000Z');
    });

    it('crosses the day boundary when the offset asks for it', () => {
        expect(kickoffInstant('2026-09-04', '01:00', 480)?.toISOString())
            .toBe('2026-09-04T09:00:00.000Z');
    });

    it('refuses a date or a time that is not a real one', () => {
        expect([
            kickoffInstant('2026-13-04', '20:00', 0),
            kickoffInstant('2026-09-31', '20:00', 0),
            kickoffInstant('2026-09-04', '25:00', 0),
            kickoffInstant('not-a-date', '20:00', 0),
            kickoffInstant('2026-09-04', '', 0),
        ]).toEqual([null, null, null, null, null]);
    });

    it('refuses an offset no timezone could produce', () => {
        expect(kickoffInstant('2026-09-04', '20:00', 5000)).toBeNull();
    });
});

describe('isLocked', () => {
    it('locks the sheet 24 hours before kickoff', () => {
        const kickoff = new Date('2026-09-04T19:30:00.000Z');

        expect(isLocked(kickoff, new Date('2026-09-03T19:29:00.000Z'))).toBe(false);
        expect(isLocked(kickoff, new Date('2026-09-03T19:31:00.000Z'))).toBe(true);
        expect(isLocked(null, new Date('2026-09-03T19:31:00.000Z'))).toBe(false);
    });
});

describe('semiFinals', () => {
    it('waits for four ranked teams', () => {
        expect(semiFinals(['a', 'b', 'c'])).toEqual([]);
    });

    it('seeds first against fourth and second against third', () => {
        expect(semiFinals(['a', 'b', 'c', 'd', 'e'])).toEqual([
            { label: 'sf1', home: 'a', away: 'd', homeSeed: 1, awaySeed: 4 },
            { label: 'sf2', home: 'b', away: 'c', homeSeed: 2, awaySeed: 3 },
        ]);
    });
});

describe('reportAccess', () => {
    const game = { played: false, mine: true, sheetsIn: true };

    it('opens the report to a coach of the match once both sheets are in', () => {
        expect(reportAccess(game)).toBe('ready');
    });

    it('holds the report until both sheets are in', () => {
        expect(reportAccess({ ...game, sheetsIn: false })).toBe('pending');
    });

    it('offers nothing to a coach who is not playing the match', () => {
        expect(reportAccess({ ...game, mine: false })).toBeNull();
    });

    it('offers nothing once the match is played', () => {
        expect(reportAccess({ ...game, played: true })).toBeNull();
    });
});
