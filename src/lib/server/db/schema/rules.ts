import { relations, sql } from 'drizzle-orm';
import { boolean, check, integer, pgSchema, primaryKey, smallint, unique, uuid, varchar } from 'drizzle-orm/pg-core';

export const rulesSchema = pgSchema('rules');

export const SKILL_TYPE = [
    'agility',
    'strength',
    'general',
    'mutation',
    'passing',
    'devious',
    'traits',
] as const;

export const rosterTable = rulesSchema.table(
    'roster',
    {
        uid: uuid().defaultRandom().primaryKey(),
        code: varchar({ length: 60 }).notNull().unique(),
        reroll_cost: integer().notNull(),
        apothecary: boolean().notNull().default(false),
    },
);

export const SKILL_PARAMETER = ['threshold', 'keyword'] as const;

export const skillTable = rulesSchema.table(
    'skill',
    {
        uid: uuid().defaultRandom().primaryKey(),
        code: varchar({ length: 60 }).notNull().unique(),
        type: varchar({ enum: SKILL_TYPE }).notNull(),
        parameter: varchar({ enum: SKILL_PARAMETER }),
        mandatory: boolean().notNull().default(false),
    },
);

export const keywordTable = rulesSchema.table(
    'keyword',
    {
        uid: uuid().defaultRandom().primaryKey(),
        code: varchar({ length: 60 }).notNull().unique(),
    },
);

export const playerTable = rulesSchema.table(
    'player',
    {
        uid: uuid().defaultRandom().primaryKey(),
        code: varchar({ length: 60 }).notNull(),
        roster: uuid().notNull().references(() => rosterTable.uid, { onDelete: 'cascade' }),
        quantity: integer().notNull(),
        cost: integer().notNull(),
        move: smallint().notNull(),
        strength: smallint().notNull(),
        agility: smallint().notNull(),
        passing: smallint().notNull(),
        armour: smallint().notNull(),
        primary: varchar({ length: 60 }),
        secondary: varchar({ length: 60 }),
    },
    table => [
        check('max_quantity', sql`${table.quantity} <= 16`),
        check('min_move', sql`${table.move} >= 1`),
        check('max_move', sql`${table.move} <= 9`),
        check('min_strength', sql`${table.strength} >= 1`),
        check('max_strength', sql`${table.strength} <= 8`),
        check('min_agility', sql`${table.agility} >= 1`),
        check('max_agility', sql`${table.agility} <= 6`),
        check('min_passing', sql`${table.passing} >= 0`),
        check('max_passing', sql`${table.passing} <= 6`),
        check('min_armour', sql`${table.armour} >= 3`),
        check('max_armour', sql`${table.armour} <= 11`),
        unique('player_roster_code').on(table.roster, table.code),
    ],
);

export const playerToSkillTable = rulesSchema.table(
    'playerToSkill',
    {
        player: uuid().notNull().references(() => playerTable.uid, { onDelete: 'cascade' }),
        skill: uuid().notNull().references(() => skillTable.uid, { onDelete: 'cascade' }),
        threshold: smallint(),
        keyword: uuid().references(() => keywordTable.uid, { onDelete: 'set null' }),
    },
    table => [
        primaryKey({ columns: [table.player, table.skill] }),
        check('player_skill_threshold_in_range', sql`${table.threshold} IS NULL OR (${table.threshold} >= 1 AND ${table.threshold} <= 6)`),
    ],
);

export const playerToKeywordTable = rulesSchema.table(
    'playerToKeyword',
    {
        player: uuid().notNull().references(() => playerTable.uid, { onDelete: 'cascade' }),
        keyword: uuid().notNull().references(() => keywordTable.uid, { onDelete: 'cascade' }),
    },
    table => [primaryKey({ columns: [table.player, table.keyword] })],
);

export const rosterRelations = relations(rosterTable, ({ many }) => ({
    players: many(playerTable),
}));

export const playerRelations = relations(playerTable, ({ one, many }) => ({
    rosterRule: one(rosterTable, {
        fields: [playerTable.roster],
        references: [rosterTable.uid],
    }),
    playerToSkill: many(playerToSkillTable),
    playerToKeyword: many(playerToKeywordTable),
}));

export const skillRelations = relations(skillTable, ({ many }) => ({
    playerToSkill: many(playerToSkillTable),
}));

export const keywordRelations = relations(keywordTable, ({ many }) => ({
    playerToKeyword: many(playerToKeywordTable),
}));

export const playerToSkillRelation = relations(playerToSkillTable, ({ one }) => ({
    player: one(playerTable, {
        fields: [playerToSkillTable.player],
        references: [playerTable.uid],
    }),
    skillRule: one(skillTable, {
        fields: [playerToSkillTable.skill],
        references: [skillTable.uid],
    }),
}));

export const playerToKeywordRelation = relations(playerToKeywordTable, ({ one }) => ({
    player: one(playerTable, {
        fields: [playerToKeywordTable.player],
        references: [playerTable.uid],
    }),
    keywordRule: one(keywordTable, {
        fields: [playerToKeywordTable.keyword],
        references: [keywordTable.uid],
    }),
}));

export type RosterRule = typeof rosterTable.$inferSelect;
export type NewRosterRule = typeof rosterTable.$inferInsert;
export type SkillRule = typeof skillTable.$inferSelect;
export type NewSkillRule = typeof skillTable.$inferInsert;
export type KeywordRule = typeof keywordTable.$inferSelect;
export type PlayerRule = typeof playerTable.$inferSelect;
export type NewPlayerRule = typeof playerTable.$inferInsert;
export type NewPlayerToSkill = typeof playerToSkillTable.$inferInsert;
export type SkillType = (typeof SKILL_TYPE)[number];
