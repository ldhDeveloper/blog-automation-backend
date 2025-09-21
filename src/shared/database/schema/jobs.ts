import { pgTable, uuid, varchar, text, timestamp, pgEnum, boolean, jsonb, integer } from 'drizzle-orm/pg-core';
import { users } from './users';
import { posts } from './content';

export const jobStatusEnum = pgEnum('job_status', [
  'pending',
  'running', 
  'completed',
  'failed',
  'cancelled'
]);

export const jobTypeEnum = pgEnum('job_type', [
  'content_generation',
  'content_publish',
  'content_sync',
  'ai_analysis',
  'scheduled_publish',
  'image_generation',
  'seo_optimization',
  'social_media_post',
  'email_campaign',
  'data_export',
  'backup_creation',
  'analytics_report',
  'content_translation',
  'video_processing',
  'audio_processing'
]);

export const jobs = pgTable('jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull(), // 워크스페이스 참조
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  postId: uuid('post_id').references(() => posts.id, { onDelete: 'cascade' }),
  type: jobTypeEnum('type').notNull(),
  status: jobStatusEnum('status').default('pending').notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  payload: jsonb('payload'), // 작업별 데이터
  result: jsonb('result'), // 작업 결과
  error: text('error'), // 오류 메시지
  progress: integer('progress').default(0), // 진행률 (0-100)
  priority: integer('priority').default(0), // 우선순위
  scheduledAt: timestamp('scheduled_at'), // 예약 실행 시간
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
