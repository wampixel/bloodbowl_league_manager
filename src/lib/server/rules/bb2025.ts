export const STARTING_TREASURY = 1_000_000;
export const MIN_PLAYERS = 11;
export const MAX_PLAYERS = 16;

export const APOTHECARY_COST = 50_000;
export const ASSISTANT_COACH_COST = 10_000;
export const CHEERLEADER_COST = 10_000;

export const DEDICATED_FANS_START = 1;
export const DEDICATED_FANS_COST = 10_000;
export const DEDICATED_FANS_MAX_AT_CREATION = 6;
export const DEDICATED_FANS_CAP = 7;
export const DEDICATED_FANS_IN_TEAM_VALUE = false;

export const REROLL_COST_MULTIPLIER_AFTER_CREATION = 2;

export const MAX_REROLLS = 8;
export const MAX_ASSISTANT_COACHES = 12;
export const MAX_CHEERLEADERS = 12;

export const JOURNEYMAN_POSITION_MIN_QUANTITY = 12;
export const JOURNEYMAN_SKILL = 'loner';
export const JOURNEYMAN_LONER = 4;

export type SppAction
    = | 'completion'
        | 'deflection'
        | 'interception'
        | 'casualty'
        | 'touchdown'
        | 'mvp';

export const SPP_STANDARD: Record<SppAction, number> = {
    completion: 1,
    deflection: 1,
    interception: 2,
    casualty: 2,
    touchdown: 3,
    mvp: 4,
};

export const SPP_BRAWLIN_BRUTES: Record<SppAction, number> = {
    ...SPP_STANDARD,
    casualty: 3,
    touchdown: 2,
};

export type AdvancementKind
    = | 'primary_random'
        | 'primary_chosen'
        | 'secondary_random'
        | 'secondary_chosen'
        | 'characteristic';

const ADVANCEMENT_COSTS: Record<AdvancementKind, readonly number[]> = {
    primary_random: [3, 4, 6, 8, 10, 15],
    primary_chosen: [6, 8, 12, 16, 20, 30],
    secondary_random: [6, 8, 12, 16, 20, 30],
    secondary_chosen: [10, 12, 16, 20, 24, 34],
    characteristic: [14, 16, 20, 24, 28, 38],
};

export const MAX_ADVANCEMENTS = 6;

export const CHARACTERISTIC = ['ma', 'st', 'ag', 'pa', 'av'] as const;

export type Characteristic = (typeof CHARACTERISTIC)[number];

const CHARACTERISTIC_TEAM_VALUE: Record<Characteristic, number> = {
    ma: 20_000,
    pa: 20_000,
    av: 10_000,
    ag: 30_000,
    st: 60_000,
};

const SKILL_TEAM_VALUE = {
    primary: 20_000,
    secondary: 40_000,
};

export interface PerformanceTally {
    completions?: number
    deflections?: number
    interceptions?: number
    casualties?: number
    touchdowns?: number
    mvp?: boolean
}

export interface SppOptions {
    brawlinBrutes?: boolean
}

export const sppReward = (
    tally: PerformanceTally,
    options: SppOptions = {},
): number => {
    const table = options.brawlinBrutes ? SPP_BRAWLIN_BRUTES : SPP_STANDARD;
    return (tally.completions ?? 0) * table.completion
        + (tally.deflections ?? 0) * table.deflection
        + (tally.interceptions ?? 0) * table.interception
        + (tally.casualties ?? 0) * table.casualty
        + (tally.touchdowns ?? 0) * table.touchdown
        + (tally.mvp ? table.mvp : 0);
};

export const advancementCost = (kind: AdvancementKind, advancementNumber: number): number => {
    const costs = ADVANCEMENT_COSTS[kind];
    if (advancementNumber < 1 || advancementNumber > costs.length)
        throw new RangeError(`advancement number ${advancementNumber} is out of range`);
    return costs[advancementNumber - 1];
};

export const advancementTeamValue = (
    kind: AdvancementKind,
    characteristic?: Characteristic,
): number => {
    if (kind === 'characteristic') {
        if (!characteristic)
            throw new TypeError('a characteristic advancement needs the characteristic it raises');
        return CHARACTERISTIC_TEAM_VALUE[characteristic];
    }
    return kind.startsWith('primary') ? SKILL_TEAM_VALUE.primary : SKILL_TEAM_VALUE.secondary;
};

export interface PlayerValueInput {
    positionCost: number
    advancements?: { kind: AdvancementKind, characteristic?: Characteristic }[]
    dead?: boolean
}

export const playerValue = (player: PlayerValueInput): number => {
    if (player.dead) return 0;
    return (player.advancements ?? []).reduce(
        (total, advancement) => total + advancementTeamValue(advancement.kind, advancement.characteristic),
        player.positionCost,
    );
};

export interface TeamValueInput {
    players: PlayerValueInput[]
    rerolls: number
    rerollCost: number
    apothecary: boolean
    assistantCoaches: number
    cheerleaders: number
    dedicatedFans: number
}

export const teamValue = (team: TeamValueInput): number => {
    const squad = team.players.reduce((total, player) => total + playerValue(player), 0);
    const staff = team.rerolls * team.rerollCost
        + (team.apothecary ? APOTHECARY_COST : 0)
        + team.assistantCoaches * ASSISTANT_COACH_COST
        + team.cheerleaders * CHEERLEADER_COST;
    const fans = DEDICATED_FANS_IN_TEAM_VALUE
        ? Math.max(0, team.dedicatedFans - DEDICATED_FANS_START) * DEDICATED_FANS_COST
        : 0;
    return squad + staff + fans;
};

export interface CreationSpendInput {
    players: { cost: number, quantity: number }[]
    rerolls: number
    rerollCost: number
    apothecary: boolean
    assistantCoaches: number
    cheerleaders: number
    dedicatedFans: number
}

export interface StaffChoice {
    rerolls: number
    rerollCost: number
    apothecary: boolean
    assistantCoaches: number
    cheerleaders: number
    dedicatedFans: number
}

export const staffCost = (staff: StaffChoice): number =>
    staff.rerolls * staff.rerollCost
    + (staff.apothecary ? APOTHECARY_COST : 0)
    + staff.assistantCoaches * ASSISTANT_COACH_COST
    + staff.cheerleaders * CHEERLEADER_COST
    + Math.max(0, staff.dedicatedFans - DEDICATED_FANS_START) * DEDICATED_FANS_COST;

export const spentGold = (creation: CreationSpendInput): number =>
    creation.players.reduce((total, entry) => total + entry.cost * entry.quantity, 0)
    + staffCost(creation);

export interface SquadEntry {
    cost: number
    quantity: number
    max: number
}

export interface PlayerCondition {
    dead: boolean
    missingNextGame: boolean
}

export const canBeFielded = (player: PlayerCondition): boolean =>
    !player.dead && !player.missingNextGame;

export const CASUALTY_OUTCOME = [
    'badly_hurt',
    'seriously_hurt',
    'serious_injury',
    'lasting_injury',
    'dead',
] as const;

export type CasualtyOutcome = (typeof CASUALTY_OUTCOME)[number];

export interface CasualtyEffect {
    missNextGame: boolean
    niggling: number
    lastingInjury: boolean
    dead: boolean
}

const CASUALTY_EFFECTS: Record<CasualtyOutcome, CasualtyEffect> = {
    badly_hurt: { missNextGame: false, niggling: 0, lastingInjury: false, dead: false },
    seriously_hurt: { missNextGame: true, niggling: 0, lastingInjury: false, dead: false },
    serious_injury: { missNextGame: true, niggling: 1, lastingInjury: false, dead: false },
    lasting_injury: { missNextGame: true, niggling: 0, lastingInjury: true, dead: false },
    dead: { missNextGame: false, niggling: 0, lastingInjury: false, dead: true },
};

export const casualtyEffect = (outcome: CasualtyOutcome): CasualtyEffect =>
    CASUALTY_EFFECTS[outcome];

export const LASTING_INJURY_PENALTY = 1;

const CHARACTERISTIC_WORST: Record<Characteristic, number> = {
    ma: 1,
    st: 1,
    ag: 6,
    pa: 6,
    av: 3,
};

const RATED_UPWARDS: Characteristic[] = ['ag', 'pa'];

export const isRatedUpwards = (characteristic: Characteristic): boolean =>
    RATED_UPWARDS.includes(characteristic);

export const canWorsen = (characteristic: Characteristic, current: number): boolean =>
    isRatedUpwards(characteristic)
        ? current < CHARACTERISTIC_WORST[characteristic]
        : current > CHARACTERISTIC_WORST[characteristic];

export const isJourneymanPosition = (positionQuantity: number): boolean =>
    positionQuantity >= JOURNEYMAN_POSITION_MIN_QUANTITY;

export const journeymenNeeded = (available: number, rosterSize: number): number =>
    Math.max(0, Math.min(MIN_PLAYERS - available, MAX_PLAYERS - rosterSize));

export type TeamBuildError
    = | 'position_limit'
        | 'squad_size'
        | 'staff_limit'
        | 'over_budget';

export interface TeamBuildOptions {
    requireFullSquad?: boolean
    apothecaryAllowed?: boolean
}

export const squadSize = (entries: SquadEntry[]): number =>
    entries.reduce((total, entry) => total + entry.quantity, 0);

export const squadCost = (entries: SquadEntry[]): number =>
    entries.reduce((total, entry) => total + entry.cost * entry.quantity, 0);

export const validateTeamBuild = (
    entries: SquadEntry[],
    staff: StaffChoice,
    options: TeamBuildOptions = {},
): TeamBuildError | null => {
    if (entries.some(entry => entry.quantity < 0 || entry.quantity > entry.max))
        return 'position_limit';

    const size = squadSize(entries);
    if (size > MAX_PLAYERS) return 'squad_size';
    if (options.requireFullSquad && size < MIN_PLAYERS) return 'squad_size';

    if (staff.rerolls < 0 || staff.rerolls > MAX_REROLLS) return 'staff_limit';
    if (staff.assistantCoaches < 0 || staff.assistantCoaches > MAX_ASSISTANT_COACHES)
        return 'staff_limit';
    if (staff.cheerleaders < 0 || staff.cheerleaders > MAX_CHEERLEADERS) return 'staff_limit';
    if (staff.dedicatedFans < DEDICATED_FANS_START
        || staff.dedicatedFans > DEDICATED_FANS_MAX_AT_CREATION) return 'staff_limit';
    if (staff.apothecary && options.apothecaryAllowed === false) return 'staff_limit';

    if (squadCost(entries) + staffCost(staff) > STARTING_TREASURY) return 'over_budget';

    return null;
};

export const winnings = (
    attendance: number,
    touchdowns: number,
    withoutStalling = true,
): number => (Math.floor(attendance / 2) + touchdowns + (withoutStalling ? 1 : 0)) * 10_000;

export type MatchResult = 'win' | 'draw' | 'loss';

export const dedicatedFansAfter = (
    result: MatchResult,
    current: number,
    roll: number,
): number => {
    if (result === 'win' && roll >= current)
        return Math.min(DEDICATED_FANS_CAP, current + 1);
    if (result === 'loss' && roll < current)
        return Math.max(DEDICATED_FANS_START, current - 1);
    return current;
};

export const rerollCostFor = (baseCost: number, duringCreation: boolean): number =>
    duringCreation ? baseCost : baseCost * REROLL_COST_MULTIPLIER_AFTER_CREATION;
