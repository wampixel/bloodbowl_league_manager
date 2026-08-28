import type { MatchOutcome } from '$lib/types/league';

export const LEAGUE_POINTS: Record<'win' | 'draw' | 'loss', number> = {
    win: 3,
    draw: 1,
    loss: 0,
};

export const FORM_LENGTH = 5;

export interface MatchLine {
    teamScore: number
    opponentScore: number
    casualties: number
    playedAt: number
}

export interface TeamRecord {
    played: number
    wins: number
    draws: number
    losses: number
    touchdownsFor: number
    touchdownsAgainst: number
    touchdownDiff: number
    casualties: number
    points: number
    form: MatchOutcome[]
}

export const EMPTY_RECORD: TeamRecord = {
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    touchdownsFor: 0,
    touchdownsAgainst: 0,
    touchdownDiff: 0,
    casualties: 0,
    points: 0,
    form: [],
};

export const outcomeOf = (line: MatchLine): MatchOutcome => {
    if (line.teamScore > line.opponentScore) return 'W';
    if (line.teamScore < line.opponentScore) return 'L';
    return 'D';
};

export const tallyRecord = (lines: MatchLine[]): TeamRecord => {
    const record: TeamRecord = { ...EMPTY_RECORD, form: [] };
    const chronological = [...lines].sort((a, b) => a.playedAt - b.playedAt);

    for (const line of chronological) {
        const outcome = outcomeOf(line);
        record.played += 1;
        record.touchdownsFor += line.teamScore;
        record.touchdownsAgainst += line.opponentScore;
        record.casualties += line.casualties;

        if (outcome === 'W') {
            record.wins += 1;
            record.points += LEAGUE_POINTS.win;
        }
        else if (outcome === 'D') {
            record.draws += 1;
            record.points += LEAGUE_POINTS.draw;
        }
        else {
            record.losses += 1;
            record.points += LEAGUE_POINTS.loss;
        }
    }

    record.touchdownDiff = record.touchdownsFor - record.touchdownsAgainst;
    record.form = chronological.slice(-FORM_LENGTH).map(outcomeOf);
    return record;
};

export interface RankedTeam {
    team: string
    record: TeamRecord
    rank: number
}

export const rankTeams = (records: Map<string, TeamRecord>): RankedTeam[] =>
    [...records.entries()]
        .map(([team, record]) => ({ team, record, rank: 0 }))
        .sort((a, b) =>
            b.record.points - a.record.points
            || b.record.touchdownDiff - a.record.touchdownDiff
            || b.record.touchdownsFor - a.record.touchdownsFor
            || a.team.localeCompare(b.team))
        .map((entry, index) => ({ ...entry, rank: index + 1 }));
