import { pgTable, uuid, varchar, timestamp, boolean, text, pgEnum } from 'drizzle-orm/pg-core';

// 사용자 역할 enum 정의
export const userRoleEnum = pgEnum('user_role', ['admin', 'member', 'guest', 'owner']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  avatar: varchar('avatar', { length: 500 }), // 프로필 이미지 URL
  bio: text('bio'), // 자기소개
  role: userRoleEnum('role').default('owner').notNull(), // 사용자 역할
  workspaceId: uuid('workspace_id'), // 워크스페이스 ID
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
