import { describe, expect, it } from 'vitest';

import {
    APOTHECARY_COST,
    DEDICATED_FANS_CAP,
    DEDICATED_FANS_START,
    MAX_PLAYERS,
    MIN_PLAYERS,
    STARTING_TREASURY,
    advancementCost,
    advancementTeamValue,
    dedicatedFansAfter,
    canBeFielded,
    canWorsen,
    casualtyEffect,
    isJourneymanPosition,
    isRatedUpwards,
    journeymenNeeded,
    playerValue,
    rerollCostFor,
    spentGold,
    sppReward,
    squadCost,
    squadSize,
    staffCost,
    teamValue,
    validateTeamBuild,
    winnings,
} from './bb2025';

import type { SquadEntry, StaffChoice } from './bb2025';

describe('sppReward', () => {
    it('scores each action with the standard table', () => {
        expect(sppReward({
            completions: 2,
            deflections: 1,
            interceptions: 1,
            casualties: 2,
            touchdowns: 1,
            mvp: true,
        })).toBe(2 + 1 + 2 + 4 + 3 + 4);
    });

    it('returns zero for an empty tally', () => {
        expect(sppReward({})).toBe(0);
    });

    it('swaps casualty and touchdown values under the Brawlin Brutes variant', () => {
        const tally = { casualties: 1, touchdowns: 1 };
        expect(sppReward(tally)).toBe(5);
        expect(sppReward(tally, { brawlinBrutes: true })).toBe(5);
        expect(sppReward({ casualties: 2 }, { brawlinBrutes: true })).toBe(6);
    });
});

describe('advancementCost', () => {
    it('follows the published cost grid', () => {
        expect(advancementCost('primary_random', 1)).toBe(3);
        expect(advancementCost('primary_chosen', 3)).toBe(12);
        expect(advancementCost('secondary_chosen', 6)).toBe(34);
        expect(advancementCost('characteristic', 1)).toBe(14);
    });

    it('rejects an advancement number outside 1-6', () => {
        expect(() => advancementCost('primary_random', 0)).toThrow(RangeError);
        expect(() => advancementCost('primary_random', 7)).toThrow(RangeError);
    });
});

describe('advancementTeamValue', () => {
    it('prices skills by tree and characteristics individually', () => {
        expect(advancementTeamValue('primary_chosen')).toBe(20_000);
        expect(advancementTeamValue('secondary_random')).toBe(40_000);
        expect(advancementTeamValue('characteristic', 'st')).toBe(60_000);
        expect(advancementTeamValue('characteristic', 'av')).toBe(10_000);
    });

    it('refuses a characteristic advancement without its characteristic', () => {
        expect(() => advancementTeamValue('characteristic')).toThrow(TypeError);
    });
});

describe('playerValue', () => {
    it('adds every advancement to the position cost', () => {
        expect(playerValue({
            positionCost: 85_000,
            advancements: [
                { kind: 'primary_random' },
                { kind: 'characteristic', characteristic: 'ag' },
            ],
        })).toBe(85_000 + 20_000 + 30_000);
    });

    it('values a dead player at zero', () => {
        expect(playerValue({ positionCost: 85_000, dead: true })).toBe(0);
    });
});

describe('teamValue', () => {
    it('sums squad and staff without the treasury', () => {
        expect(teamValue({
            players: [{ positionCost: 50_000 }, { positionCost: 85_000 }],
            rerolls: 2,
            rerollCost: 60_000,
            apothecary: true,
            assistantCoaches: 1,
            cheerleaders: 2,
            dedicatedFans: 3,
        })).toBe(135_000 + 120_000 + APOTHECARY_COST + 10_000 + 20_000);
    });
});

describe('spentGold', () => {
    it('keeps a legal starting roster inside the treasury', () => {
        const spent = spentGold({
            players: [
                { cost: 85_000, quantity: 2 },
                { cost: 80_000, quantity: 1 },
                { cost: 65_000, quantity: 2 },
                { cost: 50_000, quantity: 6 },
            ],
            rerolls: 3,
            rerollCost: 50_000,
            apothecary: true,
            assistantCoaches: 0,
            cheerleaders: 0,
            dedicatedFans: DEDICATED_FANS_START,
        });
        expect(spent).toBe(170_000 + 80_000 + 130_000 + 300_000 + 150_000 + APOTHECARY_COST);
        expect(spent).toBeLessThanOrEqual(STARTING_TREASURY);
    });

    it('charges only the dedicated fans bought above the starting one', () => {
        const base = {
            players: [],
            rerolls: 0,
            rerollCost: 50_000,
            apothecary: false,
            assistantCoaches: 0,
            cheerleaders: 0,
        };
        expect(spentGold({ ...base, dedicatedFans: 1 })).toBe(0);
        expect(spentGold({ ...base, dedicatedFans: 6 })).toBe(50_000);
    });
});

describe('winnings', () => {
    it('pays half the attendance plus touchdowns plus the no-stalling bonus', () => {
        expect(winnings(9, 2)).toBe((4 + 2 + 1) * 10_000);
        expect(winnings(9, 2, false)).toBe((4 + 2) * 10_000);
    });
});

describe('dedicatedFansAfter', () => {
    it('gains a fan on a win when the roll matches or beats the current value', () => {
        expect(dedicatedFansAfter('win', 3, 3)).toBe(4);
        expect(dedicatedFansAfter('win', 3, 2)).toBe(3);
    });

    it('loses a fan on a loss when the roll is under the current value', () => {
        expect(dedicatedFansAfter('loss', 3, 2)).toBe(2);
        expect(dedicatedFansAfter('loss', 3, 5)).toBe(3);
    });

    it('never leaves the 1-7 range and ignores draws', () => {
        expect(dedicatedFansAfter('win', DEDICATED_FANS_CAP, 6)).toBe(DEDICATED_FANS_CAP);
        expect(dedicatedFansAfter('loss', DEDICATED_FANS_START, 0)).toBe(DEDICATED_FANS_START);
        expect(dedicatedFansAfter('draw', 4, 1)).toBe(4);
    });
});

describe('rerollCostFor', () => {
    it('doubles the price once the team has been created', () => {
        expect(rerollCostFor(60_000, true)).toBe(60_000);
        expect(rerollCostFor(60_000, false)).toBe(120_000);
    });
});

describe('validateTeamBuild', () => {
    const legal: SquadEntry[] = [
        { cost: 50_000, quantity: 8, max: 16 },
        { cost: 85_000, quantity: 2, max: 4 },
        { cost: 80_000, quantity: 1, max: 2 },
    ];

    const noStaff: StaffChoice = {
        rerolls: 0,
        rerollCost: 60_000,
        apothecary: false,
        assistantCoaches: 0,
        cheerleaders: 0,
        dedicatedFans: DEDICATED_FANS_START,
    };

    const full = { requireFullSquad: true };

    it('sizes and prices a squad', () => {
        expect(squadSize(legal)).toBe(11);
        expect(squadCost(legal)).toBe(650_000);
    });

    it('prices staff, counting only the fans bought above the free first one', () => {
        expect(staffCost({
            ...noStaff,
            rerolls: 2,
            apothecary: true,
            assistantCoaches: 1,
            cheerleaders: 2,
            dedicatedFans: 3,
        })).toBe(120_000 + APOTHECARY_COST + 10_000 + 20_000 + 20_000);
    });

    it('accepts a legal starting team', () => {
        expect(validateTeamBuild(legal, { ...noStaff, rerolls: 2 }, full)).toBeNull();
    });

    it('rejects a position past its allowed quantity', () => {
        expect(validateTeamBuild(
            [{ cost: 50_000, quantity: 5, max: 4 }],
            noStaff,
            full,
        )).toBe('position_limit');
    });

    it('rejects a squad below eleven only when the full squad is required', () => {
        const short: SquadEntry[] = [{ cost: 50_000, quantity: 6, max: 16 }];
        expect(validateTeamBuild(short, noStaff, full)).toBe('squad_size');
        expect(validateTeamBuild(short, noStaff)).toBeNull();
    });

    it('rejects a squad above sixteen even as a draft', () => {
        expect(validateTeamBuild(
            [{ cost: 50_000, quantity: 17, max: 20 }],
            noStaff,
        )).toBe('squad_size');
    });

    it('rejects staff past its limit', () => {
        expect(validateTeamBuild(legal, { ...noStaff, rerolls: 9 }, full)).toBe('staff_limit');
        expect(validateTeamBuild(legal, { ...noStaff, cheerleaders: 13 }, full)).toBe('staff_limit');
        expect(validateTeamBuild(legal, { ...noStaff, dedicatedFans: 7 }, full)).toBe('staff_limit');
    });

    it('rejects an apothecary the roster is not allowed to hire', () => {
        const staff = { ...noStaff, apothecary: true };
        expect(validateTeamBuild(legal, staff, { ...full, apothecaryAllowed: false }))
            .toBe('staff_limit');
        expect(validateTeamBuild(legal, staff, { ...full, apothecaryAllowed: true }))
            .toBeNull();
    });

    it('counts staff against the starting budget', () => {
        const squad: SquadEntry[] = [{ cost: 88_000, quantity: 11, max: 16 }];
        expect(validateTeamBuild(squad, noStaff, full)).toBeNull();
        expect(validateTeamBuild(squad, { ...noStaff, rerolls: 1 }, full)).toBe('over_budget');
    });

    it('accepts a team spending the whole treasury', () => {
        expect(validateTeamBuild(
            [{ cost: STARTING_TREASURY / 11, quantity: 11, max: 16 }],
            noStaff,
            full,
        )).toBeNull();
    });
});

describe('canBeFielded', () => {
    it('keeps out the dead and the players missing the next game', () => {
        expect(canBeFielded({ dead: false, missingNextGame: false })).toBe(true);
        expect(canBeFielded({ dead: true, missingNextGame: false })).toBe(false);
        expect(canBeFielded({ dead: false, missingNextGame: true })).toBe(false);
    });
});

describe('isJourneymanPosition', () => {
    it('accepts the positions a roster offers by the dozen', () => {
        expect(isJourneymanPosition(12)).toBe(true);
        expect(isJourneymanPosition(16)).toBe(true);
    });

    it('rejects the limited positions', () => {
        expect(isJourneymanPosition(11)).toBe(false);
        expect(isJourneymanPosition(4)).toBe(false);
        expect(isJourneymanPosition(1)).toBe(false);
    });
});

describe('journeymenNeeded', () => {
    it('fills the squad up to the minimum', () => {
        expect(journeymenNeeded(9, 9)).toBe(2);
        expect(journeymenNeeded(1, 1)).toBe(10);
    });

    it('asks for none once the minimum is met', () => {
        expect(journeymenNeeded(MIN_PLAYERS, MIN_PLAYERS)).toBe(0);
        expect(journeymenNeeded(MAX_PLAYERS, MAX_PLAYERS)).toBe(0);
    });

    it('counts the unavailable players as gaps to fill', () => {
        expect(journeymenNeeded(8, 13)).toBe(3);
    });

    it('never pushes the squad past its maximum', () => {
        expect(journeymenNeeded(4, MAX_PLAYERS)).toBe(0);
        expect(journeymenNeeded(6, 15)).toBe(1);
    });
});

describe('casualtyEffect', () => {
    it('lets a badly hurt player take the field again', () => {
        expect(casualtyEffect('badly_hurt'))
            .toEqual({ missNextGame: false, niggling: 0, lastingInjury: false, dead: false });
    });

    it('benches a seriously hurt player for one game', () => {
        expect(casualtyEffect('seriously_hurt').missNextGame).toBe(true);
        expect(casualtyEffect('seriously_hurt').niggling).toBe(0);
    });

    it('adds a niggling injury on a serious one', () => {
        expect(casualtyEffect('serious_injury'))
            .toEqual({ missNextGame: true, niggling: 1, lastingInjury: false, dead: false });
    });

    it('marks a lasting injury as needing a characteristic', () => {
        expect(casualtyEffect('lasting_injury').lastingInjury).toBe(true);
    });

    it('takes a dead player out for good, without benching him first', () => {
        expect(casualtyEffect('dead'))
            .toEqual({ missNextGame: false, niggling: 0, lastingInjury: false, dead: true });
    });
});

describe('canWorsen', () => {
    it('lowers the characteristics rated downwards until their floor', () => {
        expect([canWorsen('ma', 6), canWorsen('ma', 1)]).toEqual([true, false]);
        expect([canWorsen('st', 3), canWorsen('st', 1)]).toEqual([true, false]);
        expect([canWorsen('av', 9), canWorsen('av', 3)]).toEqual([true, false]);
    });

    it('raises the target numbers until they reach six', () => {
        expect([canWorsen('ag', 3), canWorsen('ag', 6)]).toEqual([true, false]);
        expect([canWorsen('pa', 4), canWorsen('pa', 6)]).toEqual([true, false]);
    });

    it('tells apart the two ratings', () => {
        expect([isRatedUpwards('ag'), isRatedUpwards('pa')]).toEqual([true, true]);
        expect([isRatedUpwards('ma'), isRatedUpwards('st'), isRatedUpwards('av')])
            .toEqual([false, false, false]);
    });
});
