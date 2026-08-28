import { describe, expect, it } from 'vitest';

import { draftProblems, matchDraft, restoreDraft, sideTally } from './matchDraft';

import type { DraftOptions, MatchDraft } from './matchDraft';
import type { ResultPlayer, ResultSheet, ResultSide } from '$lib/server/db/query/matchResult';

const OPTIONS: DraftOptions = {
    casualties: ['badly_hurt', 'lasting_injury', 'dead'],
    characteristics: ['ma', 'av'],
};

const player = (uid: string, overrides: Partial<ResultPlayer> = {}): ResultPlayer => ({
    uid,
    number: 1,
    name: `Player ${uid}`,
    position: 'Lineman',
    completions: 0,
    deflections: 0,
    interceptions: 0,
    casualties: 0,
    touchdowns: 0,
    mvp: false,
    casualty: null,
    lastingInjury: null,
    ...overrides,
});

const side = (players: ResultPlayer[], overrides: Partial<ResultSide> = {}): ResultSide => ({
    teamUid: 'team',
    teamName: 'Ashfall Ironclads',
    coachName: 'Kessa Vorn',
    owner: 'coach',
    dedicatedFans: 6,
    attendance: 12000,
    fansRoll: 4,
    noStalling: false,
    players,
    ...overrides,
});

const sheet = (home: ResultSide, away: ResultSide): ResultSheet => ({
    matchUid: 'match',
    leagueUid: 'league',
    round: 8,
    status: 'scheduled',
    home,
    away,
});

const complete = (): MatchDraft => matchDraft(sheet(
    side([player('h1', { mvp: true, touchdowns: 2 })]),
    side([player('a1', { mvp: true })]),
));

describe('matchDraft', () => {
    it('carries the reported tallies and the designated mvp', () => {
        const draft = matchDraft(sheet(
            side([player('h1', { touchdowns: 2, casualties: 1, mvp: true })]),
            side([player('a1', { casualty: 'lasting_injury', lastingInjury: 'ma' })]),
        ));

        expect(draft.home.mvp).toBe('h1');
        expect(draft.home.players.h1.touchdowns).toBe(2);
        expect(draft.away.players.a1).toMatchObject({ casualty: 'lasting_injury', injury: 'ma' });
    });

    it('leaves the mvp empty when nobody was designated', () => {
        expect(matchDraft(sheet(side([player('h1')]), side([player('a1')]))).home.mvp).toBe('');
    });
});

describe('sideTally', () => {
    it('sums a key over the whole roster', () => {
        const draft = matchDraft(sheet(
            side([player('h1', { touchdowns: 2 }), player('h2', { touchdowns: 1 })]),
            side([player('a1')]),
        ));

        expect(sideTally(draft.home, 'touchdowns')).toBe(3);
    });
});

describe('draftProblems', () => {
    it('reports nothing on a complete sheet', () => {
        expect(draftProblems(complete())).toEqual([]);
    });

    it('reports a side left without a fans roll', () => {
        const draft = complete();
        draft.away.fansRoll = null;

        expect(draftProblems(draft)).toContainEqual({ kind: 'fans_roll', side: 'away' });
    });

    it('reports a side left without an mvp', () => {
        const draft = complete();
        draft.home.mvp = '';

        expect(draftProblems(draft)).toContainEqual({ kind: 'mvp', side: 'home' });
    });

    it('reports a lasting injury without its characteristic', () => {
        const draft = complete();
        draft.home.players.h1.casualty = 'lasting_injury';

        expect(draftProblems(draft))
            .toContainEqual({ kind: 'injury_missing', side: 'home', player: 'h1' });
    });

    it('reports a characteristic without a lasting injury', () => {
        const draft = complete();
        draft.home.players.h1.casualty = 'badly_hurt';
        draft.home.players.h1.injury = 'ma';

        expect(draftProblems(draft))
            .toContainEqual({ kind: 'stray_injury', side: 'home', player: 'h1' });
    });
});

describe('restoreDraft', () => {
    it('keeps the server draft when nothing was stored', () => {
        const base = complete();

        expect(restoreDraft(null, base, OPTIONS)).toEqual(base);
    });

    it('keeps the server draft when the stored payload is corrupt', () => {
        const base = complete();

        expect(restoreDraft('{oops', base, OPTIONS)).toEqual(base);
    });

    it('restores the tallies, the roll and the mvp', () => {
        const stored = JSON.stringify({
            home: {
                attendance: 15000,
                fansRoll: 6,
                noStalling: true,
                mvp: 'h1',
                players: { h1: { touchdowns: 3, casualty: 'dead' } },
            },
        });

        const draft = restoreDraft(stored, complete(), OPTIONS);

        expect(draft.home).toMatchObject({ attendance: 15000, fansRoll: 6, noStalling: true });
        expect(draft.home.players.h1).toMatchObject({ touchdowns: 3, casualty: 'dead' });
    });

    it('drops values the rules would refuse', () => {
        const stored = JSON.stringify({
            home: {
                attendance: -3,
                fansRoll: 9,
                mvp: 'ghost',
                players: { h1: { touchdowns: 1.5, casualty: 'sprained' } },
            },
        });

        const draft = restoreDraft(stored, complete(), OPTIONS);

        expect(draft.home).toMatchObject({ attendance: 12000, fansRoll: 4, mvp: 'h1' });
        expect(draft.home.players.h1).toMatchObject({ touchdowns: 2, casualty: '' });
    });

    it('ignores players that are not on the sheet', () => {
        const stored = JSON.stringify({ home: { players: { ghost: { touchdowns: 4 } } } });

        expect(Object.keys(restoreDraft(stored, complete(), OPTIONS).home.players)).toEqual(['h1']);
    });
});
