import { pgTable, uuid, varchar, text, timestamp, pgEnum, jsonb } from 'drizzle-orm/pg-core';
import { users } from './users';
import { posts } from './content';

export const eventTypeEnum = pgEnum('event_type', [
  'ideate',
  'draft',
  'image',
  'seo',
  'publish',
  'created',
  'updated',
  'published',
  'unpublished',
  'scheduled',
  'failed',
  'ai_generated',
  'ai_edited',
  'sync_started',
  'sync_completed',
  'sync_failed'
]);

export const postTimelineEvents = pgTable('post_timeline_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }), // 시스템 이벤트의 경우 null
  type: eventTypeEnum('type').notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  metadata: jsonb('metadata'), // 이벤트별 추가 데이터
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type PostTimelineEvent = typeof postTimelineEvents.$inferSelect;
export type NewPostTimelineEvent = typeof postTimelineEvents.$inferInsert;
