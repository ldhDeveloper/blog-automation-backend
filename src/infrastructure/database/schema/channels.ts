import { pgTable, uuid, varchar, text, timestamp, pgEnum, boolean, jsonb } from 'drizzle-orm/pg-core';
import { workspaces } from './workspaces';

export const platformEnum = pgEnum('platform', ['wordpress']);

export const channels = pgTable('channels', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  platform: platformEnum('platform').default('wordpress').notNull(),
  config: jsonb('config'), // 플랫폼별 설정 정보 (API 키, 엔드포인트 등)
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Channel = typeof channels.$inferSelect;
export type NewChannel = typeof channels.$inferInsert;
