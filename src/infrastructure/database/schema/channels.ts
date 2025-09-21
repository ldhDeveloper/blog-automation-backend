import { pgTable, uuid, varchar, text, timestamp, pgEnum, boolean, jsonb } from 'drizzle-orm/pg-core';
import { workspaces } from './workspaces';

export const platformEnum = pgEnum('platform', [
  'wordpress',
  'youtube', 
  'tiktok',
  'instagram',
  'twitter',
  'facebook',
  'linkedin',
  'medium',
  'devto',
  'hashnode'
]);
export const statusEnum = pgEnum('status', ['active', 'inactive', 'error', 'connecting', 'pending']);

export const channels = pgTable('channels', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  platform: platformEnum('platform').default('wordpress').notNull(),
  config: jsonb('config'), // 플랫폼별 설정 정보 (API 키, 엔드포인트 등)
  credentials: jsonb('credentials'), // 암호화된 자격 증명 정보
  isActive: boolean('is_active').default(true).notNull(),
  status: statusEnum('status').default('active').notNull(),
  lastConnectedAt: timestamp('last_connected_at'),
  lastError: text('last_error'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Channel = typeof channels.$inferSelect;
export type NewChannel = typeof channels.$inferInsert;
