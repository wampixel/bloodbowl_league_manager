const BYE = '';
const ROUND_INTERVAL_DAYS = 7;
const LOCK_HOURS = 24;
const FIRST_KICKOFF_WEEKDAY = 5;

export const PLAYOFF_SEEDS = 4;
export const DEFAULT_KICKOFF_TIME = '20:00';

export interface Pairing {
    round: number
    home: string
    away: string
}

export const roundCount = (teamCount: number): number => {
    if (teamCount < 2) return 0;
    return teamCount % 2 === 0 ? teamCount - 1 : teamCount;
};

export const roundRobin = (teamUids: string[]): Pairing[] => {
    if (teamUids.length < 2) return [];

    const entrants = teamUids.length % 2 === 0 ? [...teamUids] : [...teamUids, BYE];
    const fixed = entrants[0];
    let rotating = entrants.slice(1);
    const pairings: Pairing[] = [];
    const balance = new Map<string, number>(teamUids.map(team => [team, 0]));

    for (let round = 1; round <= entrants.length - 1; round += 1) {
        const pairs: [string, string][] = [[fixed, rotating[rotating.length - 1]]];

        for (let step = 0; step < (rotating.length - 1) / 2; step += 1)
            pairs.push([rotating[step], rotating[rotating.length - 2 - step]]);

        for (const [left, right] of pairs) {
            if (left === BYE || right === BYE) continue;

            const leftBalance = balance.get(left) ?? 0;
            const rightBalance = balance.get(right) ?? 0;
            const swap = leftBalance > rightBalance
                || (leftBalance === rightBalance && round % 2 === 0);
            const home = swap ? right : left;
            const away = swap ? left : right;

            balance.set(home, (balance.get(home) ?? 0) + 1);
            balance.set(away, (balance.get(away) ?? 0) - 1);
            pairings.push({ round, home, away });
        }

        rotating = [rotating[rotating.length - 1], ...rotating.slice(0, -1)];
    }

    return pairings;
};

export const kickoffOf = (start: Date, round: number): Date => {
    const kickoff = new Date(start.getTime());
    kickoff.setUTCDate(kickoff.getUTCDate() + (round - 1) * ROUND_INTERVAL_DAYS);
    return kickoff;
};

export const firstKickoffDay = (from: Date): Date => {
    const day = new Date(from.getTime());
    day.setUTCDate(day.getUTCDate() + ((FIRST_KICKOFF_WEEKDAY - day.getUTCDay() + 7) % 7 || 7));
    return day;
};

export const MAX_TIMEZONE_OFFSET_MINUTES = 840;

export const kickoffInstant = (
    date: string,
    time: string,
    offsetMinutes: number,
): Date | null => {
    if (Math.abs(offsetMinutes) > MAX_TIMEZONE_OFFSET_MINUTES) return null;

    const parts = [...date.split('-'), ...time.split(':')].map(Number);
    if (parts.length < 5 || parts.some(part => !Number.isInteger(part))) return null;

    const [year, month, day, hour, minute] = parts;
    const local = new Date(Date.UTC(year, month - 1, day, hour, minute));

    if (local.getUTCFullYear() !== year
        || local.getUTCMonth() !== month - 1
        || local.getUTCDate() !== day
        || local.getUTCHours() !== hour
        || local.getUTCMinutes() !== minute)
        return null;

    return new Date(local.getTime() + offsetMinutes * 60_000);
};

const lockedAt = (kickoff: Date): Date =>
    new Date(kickoff.getTime() - LOCK_HOURS * 60 * 60 * 1000);

export const isLocked = (kickoff: Date | null, now: Date): boolean =>
    kickoff !== null && lockedAt(kickoff).getTime() <= now.getTime();

export type ReportAccess = 'ready' | 'pending';

export interface ReportEligibility {
    played: boolean
    mine: boolean
    sheetsIn: boolean
}

export const reportAccess = (game: ReportEligibility): ReportAccess | null => {
    if (game.played || !game.mine) return null;
    return game.sheetsIn ? 'ready' : 'pending';
};

export type SemiLabel = 'sf1' | 'sf2';

export interface Seeding {
    label: SemiLabel
    home: string
    away: string
    homeSeed: number
    awaySeed: number
}

export const semiFinals = (rankedUids: string[]): Seeding[] => {
    if (rankedUids.length < PLAYOFF_SEEDS) return [];

    return [
        { label: 'sf1', home: rankedUids[0], away: rankedUids[3], homeSeed: 1, awaySeed: 4 },
        { label: 'sf2', home: rankedUids[1], away: rankedUids[2], homeSeed: 2, awaySeed: 3 },
    ];
};
