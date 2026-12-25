import { relations } from 'drizzle-orm';
import { integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Authenticated users linked by Firebase Auth UID
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Unified practice & work workspace snapshot per user (Matters, Contacts, Tasks, Docket, Editor Docs, Grow Leads)
export const workspaceSnapshots = pgTable('workspace_snapshots', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  activeJurisdictionId: text('active_jurisdiction_id'),
  workspaceData: jsonb('workspace_data').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Saved court filings and Document Studio pleadings per user
export const courtFilings = pgTable('court_filings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  jurisdictionId: text('jurisdiction_id'),
  countyName: text('county_name'),
  causeNumber: text('cause_number'),
  documentType: text('document_type').notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  workspaceSnapshot: one(workspaceSnapshots, {
    fields: [users.id],
    references: [workspaceSnapshots.userId],
  }),
  courtFilings: many(courtFilings),
}));

export const workspaceSnapshotsRelations = relations(workspaceSnapshots, ({ one }) => ({
  owner: one(users, {
    fields: [workspaceSnapshots.userId],
    references: [users.id],
  }),
}));

export const courtFilingsRelations = relations(courtFilings, ({ one }) => ({
  author: one(users, {
    fields: [courtFilings.userId],
    references: [users.id],
  }),
}));
