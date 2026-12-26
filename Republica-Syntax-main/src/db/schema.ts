import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const contracts = pgTable('contracts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  docId: text('doc_id').notNull(),
  title: text('title').notNull(),
  counterparty: text('counterparty').notNull(),
  stage: text('stage').notNull(),
  jurisdiction: text('jurisdiction').notNull(),
  effectiveDate: text('effective_date').notNull(),
  reviewDeadline: text('review_deadline').notNull(),
  category: text('category').notNull(),
  content: text('content').notNull(),
  lastModified: text('last_modified').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const licenses = pgTable('licenses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  orderId: text('order_id').notNull().unique(),
  planId: text('plan_id').notNull(),
  planName: text('plan_name').notNull(),
  customerType: text('customer_type').notNull(), // 'consumer' | 'business'
  organizationName: text('organization_name').notNull(),
  billingCycle: text('billing_cycle').notNull(), // 'monthly' | 'annual'
  seats: integer('seats').notNull(),
  PromoCode: text('promo_code').notNull(),
  amountCents: integer('amount_cents').notNull(),
  licenseKey: text('license_key').notNull().unique(),
  platforms: text('platforms').notNull(), // 'Web, Apple iOS/macOS, Google Android'
  status: text('status').notNull(), // 'Active'
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  contracts: many(contracts),
  licenses: many(licenses),
}));

export const contractsRelations = relations(contracts, ({ one }) => ({
  owner: one(users, {
    fields: [contracts.userId],
    references: [users.id],
  }),
}));

export const licensesRelations = relations(licenses, ({ one }) => ({
  owner: one(users, {
    fields: [licenses.userId],
    references: [users.id],
  }),
}));
