import { describe, expect, it } from 'vitest';

import { EMPTY_RECORD, LEAGUE_POINTS, outcomeOf, rankTeams, tallyRecord } from './table';

import type { MatchLine, TeamRecord } from './table';

let clock = 0;

const line = (teamScore: number, opponentScore: number, casualties = 0): MatchLine => {
    clock += 1;
    return { teamScore, opponentScore, casualties, playedAt: clock };
};

describe('outcomeOf', () => {
    it('reads the result from the two scores', () => {
        expect(outcomeOf(line(2, 1))).toBe('W');
        expect(outcomeOf(line(1, 1))).toBe('D');
        expect(outcomeOf(line(0, 3))).toBe('L');
    });
});

describe('tallyRecord', () => {
    it('returns an empty record for a team that has not played', () => {
        expect(tallyRecord([])).toEqual(EMPTY_RECORD);
    });

    it('accumulates results, touchdowns, casualties and points', () => {
        const record = tallyRecord([
            line(2, 1, 3),
            line(1, 1, 0),
            line(0, 2, 1),
            line(3, 0, 2),
        ]);

        expect(record).toEqual<TeamRecord>({
            played: 4,
            wins: 2,
            draws: 1,
            losses: 1,
            touchdownsFor: 6,
            touchdownsAgainst: 4,
            touchdownDiff: 2,
            casualties: 6,
            points: 2 * LEAGUE_POINTS.win + LEAGUE_POINTS.draw,
            form: ['W', 'D', 'L', 'W'],
        });
    });

    it('keeps the last five results in chronological order, whatever the input order', () => {
        const first = { teamScore: 1, opponentScore: 0, casualties: 0, playedAt: 10 };
        const second = { teamScore: 0, opponentScore: 0, casualties: 0, playedAt: 20 };
        const third = { teamScore: 0, opponentScore: 2, casualties: 0, playedAt: 30 };

        expect(tallyRecord([third, first, second]).form).toEqual(['W', 'D', 'L']);
    });

    it('keeps only the five most recent results', () => {
        const lines: MatchLine[] = Array.from({ length: 7 }, (unused, index) => ({
            teamScore: index < 2 ? 0 : 3,
            opponentScore: index < 2 ? 3 : 0,
            casualties: 0,
            playedAt: index,
        }));

        expect(tallyRecord(lines).form).toEqual(['W', 'W', 'W', 'W', 'W']);
    });
});

describe('rankTeams', () => {
    const recordOf = (points: number, diff: number, scored: number): TeamRecord => ({
        ...EMPTY_RECORD,
        points,
        touchdownDiff: diff,
        touchdownsFor: scored,
    });

    it('ranks on points first', () => {
        const ranked = rankTeams(new Map([
            ['a', recordOf(3, 9, 9)],
            ['b', recordOf(7, 0, 0)],
        ]));

        expect(ranked.map(entry => entry.team)).toEqual(['b', 'a']);
        expect(ranked.map(entry => entry.rank)).toEqual([1, 2]);
    });

    it('breaks a points tie on touchdown difference, then on touchdowns scored', () => {
        const ranked = rankTeams(new Map([
            ['a', recordOf(6, 2, 5)],
            ['b', recordOf(6, 4, 4)],
            ['c', recordOf(6, 2, 8)],
        ]));

        expect(ranked.map(entry => entry.team)).toEqual(['b', 'c', 'a']);
    });

    it('ranks every team of an unplayed season without collapsing them', () => {
        const ranked = rankTeams(new Map([
            ['a', { ...EMPTY_RECORD }],
            ['b', { ...EMPTY_RECORD }],
            ['c', { ...EMPTY_RECORD }],
        ]));

        expect(ranked.map(entry => entry.rank)).toEqual([1, 2, 3]);
    });
});
