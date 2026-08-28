export type Role = 'visitor' | 'coach' | 'commissioner';

export type MatchOutcome = 'W' | 'D' | 'L';

export type Density = 'comfortable' | 'compact';

export type Tone = 'neutral' | 'positive' | 'warn' | 'danger';

export interface DivisionSummary {
    uid: string
    name: string
    teamCount: number
}

export interface LeagueSummary {
    uid: string
    name: string
    seasonNumber: number
    seasonRoman: string
    round: number
    rounds: number
    teamCount: number
    role: Role
    visibility: 'public' | 'private'
    opponentRostersVisible: boolean
    tvCap: number
}

export interface PositionSkill {
    code: string
    label: string
    description: string | null
}

export interface PositionOption {
    uid: string
    label: string
    cost: number
    max: number
    move: number
    strength: number
    agility: number
    passing: number
    armour: number
    skills: PositionSkill[]
}

export interface RosterOption {
    uid: string
    label: string
    rerollCost: number
    apothecary: boolean
    positions: PositionOption[]
}

export interface StandingsRow {
    uid: string
    name: string
    race: string
    coach: string
    division: string | null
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
