import type { CasualtyOutcome, Characteristic } from '$lib/server/rules/bb2025';
import type { ResultSheet, ResultSide } from '$lib/server/db/query/matchResult';

export type MatchSide = 'home' | 'away';

export type TallyKey
    = | 'touchdowns'
        | 'completions'
        | 'deflections'
        | 'interceptions'
        | 'casualties';

export const TALLY_KEYS: TallyKey[] = [
    'touchdowns',
    'completions',
    'deflections',
    'interceptions',
    'casualties',
];

export interface PlayerDraft {
    touchdowns: number
    completions: number
    deflections: number
    interceptions: number
    casualties: number
    casualty: CasualtyOutcome | ''
    injury: Characteristic | ''
}

export interface SideDraft {
    attendance: number
    fansRoll: number | null
    noStalling: boolean
    mvp: string
    players: Record<string, PlayerDraft>
}

export interface MatchDraft {
    home: SideDraft
    away: SideDraft
}

export type DraftProblem
    = | { kind: 'fans_roll', side: MatchSide }
        | { kind: 'mvp', side: MatchSide }
        | { kind: 'injury_missing', side: MatchSide, player: string }
        | { kind: 'stray_injury', side: MatchSide, player: string };

const sideDraft = (side: ResultSide): SideDraft => ({
    attendance: side.attendance,
    fansRoll: side.fansRoll,
    noStalling: side.noStalling,
    mvp: side.players.find(player => player.mvp)?.uid ?? '',
    players: Object.fromEntries(side.players.map(player => [player.uid, {
        touchdowns: player.touchdowns,
        completions: player.completions,
        deflections: player.deflections,
        interceptions: player.interceptions,
        casualties: player.casualties,
        casualty: player.casualty ?? '',
        injury: player.lastingInjury ?? '',
    }])),
});

export const matchDraft = (sheet: ResultSheet): MatchDraft => ({
    home: sideDraft(sheet.home),
    away: sideDraft(sheet.away),
});

export const sideTally = (side: SideDraft, key: TallyKey): number =>
    Object.values(side.players).reduce((total, player) => total + player[key], 0);

export const sideProblems = (side: SideDraft, name: MatchSide): DraftProblem[] => {
    const problems: DraftProblem[] = [];

    if (side.fansRoll === null) problems.push({ kind: 'fans_roll', side: name });
    if (!side.mvp) problems.push({ kind: 'mvp', side: name });

    for (const [player, line] of Object.entries(side.players)) {
        if (line.casualty === 'lasting_injury' && !line.injury)
            problems.push({ kind: 'injury_missing', side: name, player });
        if (line.casualty !== 'lasting_injury' && line.injury)
            problems.push({ kind: 'stray_injury', side: name, player });
    }

    return problems;
};

export const draftProblems = (draft: MatchDraft): DraftProblem[] =>
    [...sideProblems(draft.home, 'home'), ...sideProblems(draft.away, 'away')];

const asRecord = (value: unknown): Record<string, unknown> | null =>
    typeof value === 'object' && value !== null && !Array.isArray(value)
        ? value as Record<string, unknown>
        : null;

const asTally = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : fallback;

const asDie = (value: unknown, fallback: number | null): number | null =>
    typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6
        ? value
        : fallback;

const asText = <T extends string>(value: unknown, allowed: readonly T[], fallback: T | ''): T | '' =>
    allowed.find(option => option === value) ?? (value === '' ? '' : fallback);

export interface DraftOptions {
    casualties: readonly CasualtyOutcome[]
    characteristics: readonly Characteristic[]
}

const mergePlayer = (stored: unknown, base: PlayerDraft, options: DraftOptions): PlayerDraft => {
    const line = asRecord(stored);
    if (!line) return base;

    return {
        touchdowns: asTally(line.touchdowns, base.touchdowns),
        completions: asTally(line.completions, base.completions),
        deflections: asTally(line.deflections, base.deflections),
        interceptions: asTally(line.interceptions, base.interceptions),
        casualties: asTally(line.casualties, base.casualties),
        casualty: asText(line.casualty, options.casualties, base.casualty),
        injury: asText(line.injury, options.characteristics, base.injury),
    };
};

const mergeSide = (stored: unknown, base: SideDraft, options: DraftOptions): SideDraft => {
    const side = asRecord(stored);
    if (!side) return base;

    const players = asRecord(side.players) ?? {};

    return {
        attendance: asTally(side.attendance, base.attendance),
        fansRoll: asDie(side.fansRoll, base.fansRoll),
        noStalling: typeof side.noStalling === 'boolean' ? side.noStalling : base.noStalling,
        mvp: typeof side.mvp === 'string' && side.mvp in base.players ? side.mvp : base.mvp,
        players: Object.fromEntries(Object.entries(base.players)
            .map(([uid, line]) => [uid, mergePlayer(players[uid], line, options)])),
    };
};

export const mergeDraft = (
    stored: unknown,
    base: MatchDraft,
    options: DraftOptions,
): MatchDraft => {
    const draft = asRecord(stored);
    if (!draft) return base;

    return {
        home: mergeSide(draft.home, base.home, options),
        away: mergeSide(draft.away, base.away, options),
    };
};

export const restoreDraft = (
    raw: string | null,
    base: MatchDraft,
    options: DraftOptions,
): MatchDraft => {
    if (!raw) return base;

    try {
        return mergeDraft(JSON.parse(raw), base, options);
    }
    catch {
        return base;
    }
};

export const draftKey = (matchUid: string): string => `bb-match-draft-${matchUid}`;
