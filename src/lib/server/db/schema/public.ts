import { relations } from 'drizzle-orm';
import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const userTable = pgTable('user', {
    uid: uuid().defaultRandom().primaryKey(),
    email: varchar({ length: 256 }).notNull().unique(),
    username: varchar({ length: 60 }).notNull(),
    passphrase: varchar().notNull(),
    created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const sessionTable = pgTable('session', {
    uid: varchar({ length: 64 }).primaryKey(),
    expire: timestamp({ withTimezone: true }).notNull(),
    user: uuid().notNull().references(() => userTable.uid, { onDelete: 'cascade' }),
    created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const userRelations = relations(userTable, ({ many }) => ({
    sessions: many(sessionTable),
}));

export const sessionRelations = relations(sessionTable, ({ one }) => ({
    account: one(userTable, {
        fields: [sessionTable.user],
        references: [userTable.uid],
    }),
}));

export type User = typeof userTable.$inferSelect;
export type NewUser = typeof userTable.$inferInsert;
export type Session = typeof sessionTable.$inferSelect;
export type NewSession = typeof sessionTable.$inferInsert;
