import { pgTable, uuid, varchar, text, jsonb, timestamp, boolean, pgEnum, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { workspaces } from './workspaces';

export const channelPlatformEnum = pgEnum('channel_platform', [
  'wordpress',
  'medium',
  'hashnode',
  'dev_to',
]);

export const channelStatusEnum = pgEnum('channel_status', [
  'active',
  'inactive',
  'error',
  'pending',
]);

export const channels = pgTable('channels', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  platform: channelPlatformEnum('platform').notNull(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  credentials: jsonb('credentials').notNull(),
  status: channelStatusEnum('status').default('pending').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  lastConnectedAt: timestamp('last_connected_at'),
  lastError: text('last_error'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  workspaceIdIdx: index('channels_workspace_id_idx').on(table.workspaceId),
  platformIdx: index('channels_platform_idx').on(table.platform),
  statusIdx: index('channels_status_idx').on(table.status),
  isActiveIdx: index('channels_is_active_idx').on(table.isActive),
}));

export const channelsRelations = relations(channels, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [channels.workspaceId],
    references: [workspaces.id],
  }),
}));

export type Channel = typeof channels.$inferSelect;
export type NewChannel = typeof channels.$inferInsert;
