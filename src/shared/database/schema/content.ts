import { pgTable, uuid, varchar, text, timestamp, pgEnum, boolean } from 'drizzle-orm/pg-core';
import { users } from './users';
import { channels } from './channels';
import { workspaces } from './workspaces';

export const contentStatusEnum = pgEnum('content_status', [
  'ideate', 
  'draft', 
  'image', 
  'seo', 
  'publish', 
  'published', 
  'failed', 
  'generating', 
  'ready'
]);

export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  channelId: uuid('channel_id').references(() => channels.id, { onDelete: 'set null' }),
  authorId: uuid('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  topic: varchar('topic', { length: 100 }), // 주제
  slug: varchar('slug', { length: 255 }),
  excerpt: text('excerpt'),
  content: text('content'),
  keywords: text('keywords').array(), // 키워드 배열
  tags: text('tags').array(), // 태그 배열
  status: contentStatusEnum('status').default('ideate').notNull(),
  isPublic: boolean('is_public').default(false), // 공개 여부
  isPublished: boolean('is_published').default(false),
  allowComments: boolean('allow_comments').default(true), // 댓글 허용 여부
  notifyFollowers: boolean('notify_followers').default(false), // 팔로워 알림 여부
  publishedAt: timestamp('published_at'),
  scheduledAt: timestamp('scheduled_at'), // 예약 발행 시간
  externalId: varchar('external_id', { length: 255 }), // 외부 플랫폼의 포스트 ID
  externalUrl: varchar('external_url', { length: 500 }), // 외부 플랫폼의 포스트 URL
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 기존 content 테이블과의 호환성을 위해 별칭 생성
export const content = posts;
export type Content = typeof posts.$inferSelect;
export type NewContent = typeof posts.$inferInsert;
export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
