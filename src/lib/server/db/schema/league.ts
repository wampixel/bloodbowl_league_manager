import { relations, sql } from 'drizzle-orm';
import {
    boolean,
    check,
    index,
    integer,
    jsonb,
    pgSchema,
    smallint,
    timestamp,
    unique,
    uuid,
    varchar,
} from 'drizzle-orm/pg-core';

import {
    CASUALTY_OUTCOME,
    CHARACTERISTIC,
    DEDICATED_FANS_CAP,
    DEDICATED_FANS_START,
    MAX_ADVANCEMENTS,
    MAX_PLAYERS,
} from '../../rules/bb2025';
import { userTable } from './public';
import { keywordTable, playerTable, rosterTable, skillTable } from './rules';

export const leagueSchema = pgSchema('league');

export const LEAGUE_VISIBILITY = ['public', 'private'] as const;
export const LEAGUE_JOIN_MODE = ['invite', 'open'] as const;
export const LEAGUE_ROLE = ['coach', 'commissioner'] as const;
export const TEAM_STATUS = ['draft', 'pending', 'active', 'archived'] as const;
export const SKILL_SOURCE = [
    'roster',
    'primary_random',
    'primary_chosen',
    'secondary_random',
    'secondary_chosen',
    'journeyman',
] as const;
export const MATCH_KIND = ['league', 'playoff', 'friendly'] as const;
export const MATCH_STATUS = ['scheduled', 'reported', 'played'] as const;
export const APPROVAL_TYPE = ['roster', 'transfer', 'result', 'sanction'] as const;
export const APPROVAL_STATUS = ['pending', 'approved', 'rejected'] as const;

export const leagueTable = leagueSchema.table(
    'league',
    {
        uid: uuid().defaultRandom().primaryKey(),
        name: varchar({ length: 120 }).notNull(),
        owner: uuid().notNull().references(() => userTable.uid, { onDelete: 'cascade' }),
        visibility: varchar({ enum: LEAGUE_VISIBILITY }).notNull().default('public'),
        opponent_rosters_visible: boolean().notNull().default(true),
        join_mode: varchar({ enum: LEAGUE_JOIN_MODE }).notNull().default('invite'),
        tv_cap: integer().notNull().default(1_600_000),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [check('league_tv_cap_positive', sql`${table.tv_cap} > 0`)],
);

export const seasonTable = leagueSchema.table(
    'season',
    {
        uid: uuid().defaultRandom().primaryKey(),
        league: uuid().notNull().references(() => leagueTable.uid, { onDelete: 'cascade' }),
        name: varchar({ length: 60 }).notNull(),
        number: smallint().notNull().default(1),
        rounds: smallint().notNull().default(9),
        current_round: smallint().notNull().default(1),
        active: boolean().notNull().default(true),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [
        check('season_number_positive', sql`${table.number} >= 1`),
        check('season_rounds_positive', sql`${table.rounds} >= 1`),
        check('season_current_round_in_range', sql`${table.current_round} >= 1 AND ${table.current_round} <= ${table.rounds} + 1`),
        unique('season_league_number').on(table.league, table.number),
    ],
);

export const divisionTable = leagueSchema.table(
    'division',
    {
        uid: uuid().defaultRandom().primaryKey(),
        league: uuid().notNull().references(() => leagueTable.uid, { onDelete: 'cascade' }),
        name: varchar({ length: 60 }).notNull(),
        position: smallint().notNull().default(0),
    },
    table => [unique('division_league_name').on(table.league, table.name)],
);

export const leagueMemberTable = leagueSchema.table(
    'league_member',
    {
        uid: uuid().defaultRandom().primaryKey(),
        league: uuid().notNull().references(() => leagueTable.uid, { onDelete: 'cascade' }),
        user: uuid().notNull().references(() => userTable.uid, { onDelete: 'cascade' }),
        role: varchar({ enum: LEAGUE_ROLE }).notNull().default('coach'),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [unique('league_member_unique').on(table.league, table.user)],
);

export const leagueInviteTable = leagueSchema.table(
    'league_invite',
    {
        uid: uuid().defaultRandom().primaryKey(),
        league: uuid().notNull().references(() => leagueTable.uid, { onDelete: 'cascade' }),
        token: varchar({ length: 64 }).notNull().unique(),
        role: varchar({ enum: LEAGUE_ROLE }).notNull().default('coach'),
        created_by: uuid().notNull().references(() => userTable.uid, { onDelete: 'cascade' }),
        expires_at: timestamp({ withTimezone: true }).notNull(),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [index('league_invite_league_idx').on(table.league)],
);

export const teamTable = leagueSchema.table(
    'team',
    {
        uid: uuid().defaultRandom().primaryKey(),
        name: varchar({ length: 120 }).notNull(),
        coach_name: varchar({ length: 60 }).notNull(),
        owner: uuid().notNull().references(() => userTable.uid, { onDelete: 'cascade' }),
        league: uuid().notNull().references(() => leagueTable.uid, { onDelete: 'cascade' }),
        division: uuid().references(() => divisionTable.uid, { onDelete: 'set null' }),
        roster: uuid().notNull().references(() => rosterTable.uid),
        treasury: integer().notNull().default(0),
        rerolls: smallint().notNull().default(0),
        apothecary: boolean().notNull().default(false),
        assistant_coaches: smallint().notNull().default(0),
        cheerleaders: smallint().notNull().default(0),
        dedicated_fans: smallint().notNull().default(DEDICATED_FANS_START),
        status: varchar({ enum: TEAM_STATUS }).notNull().default('draft'),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [
        check('team_treasury_positive', sql`${table.treasury} >= 0`),
        check('team_rerolls_positive', sql`${table.rerolls} >= 0`),
        check('team_staff_positive', sql`${table.assistant_coaches} >= 0 AND ${table.cheerleaders} >= 0`),
        check(
            'team_fans_in_range',
            sql`${table.dedicated_fans} >= ${sql.raw(String(DEDICATED_FANS_START))} AND ${table.dedicated_fans} <= ${sql.raw(String(DEDICATED_FANS_CAP))}`,
        ),
        unique('team_league_name').on(table.league, table.name),
        index('team_owner_idx').on(table.owner),
    ],
);

export const teamPlayerTable = leagueSchema.table(
    'team_player',
    {
        uid: uuid().defaultRandom().primaryKey(),
        team: uuid().notNull().references(() => teamTable.uid, { onDelete: 'cascade' }),
        position: uuid().notNull().references(() => playerTable.uid),
        name: varchar({ length: 60 }).notNull(),
        number: smallint().notNull(),
        spp: integer().notNull().default(0),
        spp_total: integer().notNull().default(0),
        advancements: smallint().notNull().default(0),
        ma_bonus: smallint().notNull().default(0),
        st_bonus: smallint().notNull().default(0),
        ag_bonus: smallint().notNull().default(0),
        pa_bonus: smallint().notNull().default(0),
        av_bonus: smallint().notNull().default(0),
        missing_next_game: boolean().notNull().default(false),
        niggling: smallint().notNull().default(0),
        dead: boolean().notNull().default(false),
        journeyman: boolean().notNull().default(false),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [
        check(
            'team_player_number_in_range',
            sql`${table.number} >= 1 AND ${table.number} <= ${sql.raw(String(MAX_PLAYERS))}`,
        ),
        check('team_player_spp_positive', sql`${table.spp} >= 0 AND ${table.spp_total} >= 0`),
        check(
            'team_player_advancements_in_range',
            sql`${table.advancements} >= 0 AND ${table.advancements} <= ${sql.raw(String(MAX_ADVANCEMENTS))}`,
        ),
        unique('team_player_number_unique').on(table.team, table.number),
    ],
);

export const teamPlayerSkillTable = leagueSchema.table(
    'team_player_skill',
    {
        uid: uuid().defaultRandom().primaryKey(),
        team_player: uuid().notNull().references(() => teamPlayerTable.uid, { onDelete: 'cascade' }),
        skill: uuid().notNull().references(() => skillTable.uid),
        threshold: smallint(),
        keyword: uuid().references(() => keywordTable.uid, { onDelete: 'set null' }),
        source: varchar({ enum: SKILL_SOURCE }).notNull().default('roster'),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [
        check('team_player_skill_threshold_in_range', sql`${table.threshold} IS NULL OR (${table.threshold} >= 1 AND ${table.threshold} <= 6)`),
        unique('team_player_skill_unique').on(table.team_player, table.skill),
    ],
);

export const matchTable = leagueSchema.table(
    'match',
    {
        uid: uuid().defaultRandom().primaryKey(),
        league: uuid().notNull().references(() => leagueTable.uid, { onDelete: 'cascade' }),
        season: uuid().references(() => seasonTable.uid, { onDelete: 'cascade' }),
        round: smallint(),
        kind: varchar({ enum: MATCH_KIND }).notNull().default('league'),
        home_team: uuid().notNull().references(() => teamTable.uid, { onDelete: 'cascade' }),
        away_team: uuid().notNull().references(() => teamTable.uid, { onDelete: 'cascade' }),
        home_score: smallint().notNull().default(0),
        away_score: smallint().notNull().default(0),
        home_casualties: smallint().notNull().default(0),
        away_casualties: smallint().notNull().default(0),
        home_fans: smallint().notNull().default(0),
        away_fans: smallint().notNull().default(0),
        home_winnings: integer().notNull().default(0),
        away_winnings: integer().notNull().default(0),
        home_fans_roll: smallint(),
        away_fans_roll: smallint(),
        home_no_stalling: boolean().notNull().default(true),
        away_no_stalling: boolean().notNull().default(true),
        status: varchar({ enum: MATCH_STATUS }).notNull().default('scheduled'),
        home_confirmed: boolean().notNull().default(false),
        away_confirmed: boolean().notNull().default(false),
        kickoff_at: timestamp({ withTimezone: true }),
        played_at: timestamp({ withTimezone: true }),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [
        check('match_distinct_teams', sql`${table.home_team} <> ${table.away_team}`),
        check('match_scores_positive', sql`${table.home_score} >= 0 AND ${table.away_score} >= 0`),
        check(
            'match_fans_rolls_are_dice',
            sql`(${table.home_fans_roll} IS NULL OR (${table.home_fans_roll} >= 1 AND ${table.home_fans_roll} <= 6))
                AND (${table.away_fans_roll} IS NULL OR (${table.away_fans_roll} >= 1 AND ${table.away_fans_roll} <= 6))`,
        ),
        index('match_league_status_idx').on(table.league, table.status),
    ],
);

export const matchLineupTable = leagueSchema.table(
    'match_lineup',
    {
        uid: uuid().defaultRandom().primaryKey(),
        match: uuid().notNull().references(() => matchTable.uid, { onDelete: 'cascade' }),
        team: uuid().notNull().references(() => teamTable.uid, { onDelete: 'cascade' }),
        team_player: uuid().notNull().references(() => teamPlayerTable.uid, { onDelete: 'cascade' }),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [unique('match_lineup_unique').on(table.match, table.team_player)],
);

export const matchPerformanceTable = leagueSchema.table(
    'match_performance',
    {
        uid: uuid().defaultRandom().primaryKey(),
        match: uuid().notNull().references(() => matchTable.uid, { onDelete: 'cascade' }),
        team_player: uuid().notNull().references(() => teamPlayerTable.uid, { onDelete: 'cascade' }),
        completions: smallint().notNull().default(0),
        deflections: smallint().notNull().default(0),
        interceptions: smallint().notNull().default(0),
        casualties: smallint().notNull().default(0),
        touchdowns: smallint().notNull().default(0),
        mvp: boolean().notNull().default(false),
        spp_earned: smallint().notNull().default(0),
        casualty: varchar({ enum: CASUALTY_OUTCOME }),
        lasting_injury: varchar({ enum: CHARACTERISTIC }),
    },
    table => [
        unique('match_performance_unique').on(table.match, table.team_player),
        check(
            'match_performance_lasting_injury_needs_casualty',
            sql`${table.lasting_injury} IS NULL OR ${table.casualty} = 'lasting_injury'`,
        ),
    ],
);

export const approvalTable = leagueSchema.table(
    'approval',
    {
        uid: uuid().defaultRandom().primaryKey(),
        league: uuid().notNull().references(() => leagueTable.uid, { onDelete: 'cascade' }),
        type: varchar({ enum: APPROVAL_TYPE }).notNull(),
        title: varchar({ length: 160 }).notNull(),
        summary: varchar({ length: 400 }),
        payload: jsonb().$type<Record<string, string>>(),
        submitted_by: uuid().notNull().references(() => userTable.uid, { onDelete: 'cascade' }),
        status: varchar({ enum: APPROVAL_STATUS }).notNull().default('pending'),
        resolved_by: uuid().references(() => userTable.uid, { onDelete: 'set null' }),
        resolved_at: timestamp({ withTimezone: true }),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [index('approval_league_status_idx').on(table.league, table.status)],
);

export const AUDIT_MESSAGE_MAX = 256;

export const auditEntryTable = leagueSchema.table(
    'audit_entry',
    {
        uid: uuid().defaultRandom().primaryKey(),
        league: uuid().notNull().references(() => leagueTable.uid, { onDelete: 'cascade' }),
        actor: uuid().references(() => userTable.uid, { onDelete: 'set null' }),
        message: varchar({ length: AUDIT_MESSAGE_MAX }).notNull(),
        created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
    },
    table => [index('audit_entry_league_idx').on(table.league)],
);

export const leagueRelations = relations(leagueTable, ({ one, many }) => ({
    ownerAccount: one(userTable, {
        fields: [leagueTable.owner],
        references: [userTable.uid],
    }),
    seasons: many(seasonTable),
    divisions: many(divisionTable),
    members: many(leagueMemberTable),
    invites: many(leagueInviteTable),
    teams: many(teamTable),
    matches: many(matchTable),
    approvals: many(approvalTable),
    auditEntries: many(auditEntryTable),
}));

export const seasonRelations = relations(seasonTable, ({ one, many }) => ({
    leagueRef: one(leagueTable, {
        fields: [seasonTable.league],
        references: [leagueTable.uid],
    }),
    matches: many(matchTable),
}));

export const divisionRelations = relations(divisionTable, ({ one, many }) => ({
    leagueRef: one(leagueTable, {
        fields: [divisionTable.league],
        references: [leagueTable.uid],
    }),
    teams: many(teamTable),
}));

export const leagueMemberRelations = relations(leagueMemberTable, ({ one }) => ({
    leagueRef: one(leagueTable, {
        fields: [leagueMemberTable.league],
        references: [leagueTable.uid],
    }),
    account: one(userTable, {
        fields: [leagueMemberTable.user],
        references: [userTable.uid],
    }),
}));

export const teamRelations = relations(teamTable, ({ one, many }) => ({
    leagueRef: one(leagueTable, {
        fields: [teamTable.league],
        references: [leagueTable.uid],
    }),
    divisionRef: one(divisionTable, {
        fields: [teamTable.division],
        references: [divisionTable.uid],
    }),
    rosterRule: one(rosterTable, {
        fields: [teamTable.roster],
        references: [rosterTable.uid],
    }),
    ownerAccount: one(userTable, {
        fields: [teamTable.owner],
        references: [userTable.uid],
    }),
    players: many(teamPlayerTable),
}));

export const teamPlayerRelations = relations(teamPlayerTable, ({ one, many }) => ({
    team: one(teamTable, {
        fields: [teamPlayerTable.team],
        references: [teamTable.uid],
    }),
    positionRule: one(playerTable, {
        fields: [teamPlayerTable.position],
        references: [playerTable.uid],
    }),
    skills: many(teamPlayerSkillTable),
    performances: many(matchPerformanceTable),
}));

export const teamPlayerSkillRelations = relations(teamPlayerSkillTable, ({ one }) => ({
    teamPlayer: one(teamPlayerTable, {
        fields: [teamPlayerSkillTable.team_player],
        references: [teamPlayerTable.uid],
    }),
    skillRule: one(skillTable, {
        fields: [teamPlayerSkillTable.skill],
        references: [skillTable.uid],
    }),
}));

export const matchRelations = relations(matchTable, ({ one, many }) => ({
    leagueRef: one(leagueTable, {
        fields: [matchTable.league],
        references: [leagueTable.uid],
    }),
    seasonRef: one(seasonTable, {
        fields: [matchTable.season],
        references: [seasonTable.uid],
    }),
    homeTeam: one(teamTable, {
        fields: [matchTable.home_team],
        references: [teamTable.uid],
        relationName: 'homeTeam',
    }),
    awayTeam: one(teamTable, {
        fields: [matchTable.away_team],
        references: [teamTable.uid],
        relationName: 'awayTeam',
    }),
    lineup: many(matchLineupTable),
    performances: many(matchPerformanceTable),
}));

export const matchLineupRelations = relations(matchLineupTable, ({ one }) => ({
    matchRef: one(matchTable, {
        fields: [matchLineupTable.match],
        references: [matchTable.uid],
    }),
    teamPlayer: one(teamPlayerTable, {
        fields: [matchLineupTable.team_player],
        references: [teamPlayerTable.uid],
    }),
}));

export const matchPerformanceRelations = relations(matchPerformanceTable, ({ one }) => ({
    matchRef: one(matchTable, {
        fields: [matchPerformanceTable.match],
        references: [matchTable.uid],
    }),
    teamPlayer: one(teamPlayerTable, {
        fields: [matchPerformanceTable.team_player],
        references: [teamPlayerTable.uid],
    }),
}));

export const approvalRelations = relations(approvalTable, ({ one }) => ({
    leagueRef: one(leagueTable, {
        fields: [approvalTable.league],
        references: [leagueTable.uid],
    }),
}));

export const leagueInviteRelations = relations(leagueInviteTable, ({ one }) => ({
    leagueRef: one(leagueTable, {
        fields: [leagueInviteTable.league],
        references: [leagueTable.uid],
    }),
}));

export const auditEntryRelations = relations(auditEntryTable, ({ one }) => ({
    leagueRef: one(leagueTable, {
        fields: [auditEntryTable.league],
        references: [leagueTable.uid],
    }),
}));

export type League = typeof leagueTable.$inferSelect;
export type NewLeague = typeof leagueTable.$inferInsert;
export type Season = typeof seasonTable.$inferSelect;
export type NewSeason = typeof seasonTable.$inferInsert;
export type Division = typeof divisionTable.$inferSelect;
export type LeagueMember = typeof leagueMemberTable.$inferSelect;
export type LeagueInvite = typeof leagueInviteTable.$inferSelect;
export type LeagueRole = (typeof LEAGUE_ROLE)[number];
export type Team = typeof teamTable.$inferSelect;
export type NewTeam = typeof teamTable.$inferInsert;
export type TeamPlayer = typeof teamPlayerTable.$inferSelect;
export type NewTeamPlayer = typeof teamPlayerTable.$inferInsert;
export type NewTeamPlayerSkill = typeof teamPlayerSkillTable.$inferInsert;
export type Match = typeof matchTable.$inferSelect;
export type NewMatch = typeof matchTable.$inferInsert;
export type MatchPerformance = typeof matchPerformanceTable.$inferSelect;
export type NewMatchPerformance = typeof matchPerformanceTable.$inferInsert;
export type Approval = typeof approvalTable.$inferSelect;
export type AuditEntry = typeof auditEntryTable.$inferSelect;
