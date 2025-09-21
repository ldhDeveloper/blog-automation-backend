import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { BaseRepository } from './base.repository';
import { postTimelineEvents, PostTimelineEvent, NewPostTimelineEvent, eventTypeEnum } from '../schema';
import { eq, and, desc } from 'drizzle-orm';

type EventType = typeof eventTypeEnum.enumValues[number];

@Injectable()
export class PostTimelineEventRepository extends BaseRepository {
  constructor(drizzle: DrizzleService) {
    super(drizzle);
  }

  protected get table() {
    return postTimelineEvents;
  }

  /**
   * 포스트의 타임라인 이벤트 조회
   */
  async findByPostId(postId: string): Promise<PostTimelineEvent[]> {
    return await this.drizzle.db
      .select()
      .from(postTimelineEvents)
      .where(eq(postTimelineEvents.postId, postId))
      .orderBy(desc(postTimelineEvents.createdAt));
  }

  /**
   * 사용자의 타임라인 이벤트 조회
   */
  async findByUserId(userId: string): Promise<PostTimelineEvent[]> {
    return await this.drizzle.db
      .select()
      .from(postTimelineEvents)
      .where(eq(postTimelineEvents.userId, userId))
      .orderBy(desc(postTimelineEvents.createdAt));
  }

  /**
   * 이벤트 타입별 조회
   */
  async findByType(type: EventType): Promise<PostTimelineEvent[]> {
    return await this.drizzle.db
      .select()
      .from(postTimelineEvents)
      .where(eq(postTimelineEvents.type, type))
      .orderBy(desc(postTimelineEvents.createdAt));
  }

  /**
   * 포스트와 이벤트 타입으로 조회
   */
  async findByPostAndType(postId: string, type: EventType): Promise<PostTimelineEvent[]> {
    return await this.drizzle.db
      .select()
      .from(postTimelineEvents)
      .where(
        and(
          eq(postTimelineEvents.postId, postId),
          eq(postTimelineEvents.type, type)
        )
      )
      .orderBy(desc(postTimelineEvents.createdAt));
  }

  /**
   * 최근 이벤트 조회
   */
  async findRecent(limit: number = 10): Promise<PostTimelineEvent[]> {
    return await this.drizzle.db
      .select()
      .from(postTimelineEvents)
      .orderBy(desc(postTimelineEvents.createdAt))
      .limit(limit);
  }

  /**
   * 포스트의 최근 이벤트 조회
   */
  async findRecentByPostId(postId: string, limit: number = 5): Promise<PostTimelineEvent[]> {
    return await this.drizzle.db
      .select()
      .from(postTimelineEvents)
      .where(eq(postTimelineEvents.postId, postId))
      .orderBy(desc(postTimelineEvents.createdAt))
      .limit(limit);
  }

  /**
   * 이벤트 생성 (헬퍼 메서드)
   */
  async createEvent(
    postId: string,
    type: EventType,
    title: string,
    description?: string,
    userId?: string,
    metadata?: any
  ): Promise<PostTimelineEvent> {
    return await this.create({
      postId,
      userId,
      type,
      title,
      description,
      metadata,
    });
  }

  /**
   * 포스트 생성 이벤트
   */
  async createPostCreatedEvent(
    postId: string,
    userId: string,
    title: string
  ): Promise<PostTimelineEvent> {
    return await this.createEvent(
      postId,
      'created',
      '포스트가 생성되었습니다',
      `"${title}" 포스트가 생성되었습니다`,
      userId
    );
  }

  /**
   * 포스트 업데이트 이벤트
   */
  async createPostUpdatedEvent(
    postId: string,
    userId: string,
    title: string
  ): Promise<PostTimelineEvent> {
    return await this.createEvent(
      postId,
      'updated',
      '포스트가 업데이트되었습니다',
      `"${title}" 포스트가 업데이트되었습니다`,
      userId
    );
  }

  /**
   * 포스트 발행 이벤트
   */
  async createPostPublishedEvent(
    postId: string,
    userId: string,
    title: string,
    externalUrl?: string
  ): Promise<PostTimelineEvent> {
    return await this.createEvent(
      postId,
      'published',
      '포스트가 발행되었습니다',
      `"${title}" 포스트가 발행되었습니다`,
      userId,
      { externalUrl }
    );
  }

  /**
   * AI 생성 이벤트
   */
  async createAIGeneratedEvent(
    postId: string,
    title: string,
    metadata?: any
  ): Promise<PostTimelineEvent> {
    return await this.createEvent(
      postId,
      'ai_generated',
      'AI가 콘텐츠를 생성했습니다',
      `"${title}" 포스트의 콘텐츠가 AI에 의해 생성되었습니다`,
      undefined,
      metadata
    );
  }

  /**
   * 동기화 이벤트
   */
  async createSyncEvent(
    postId: string,
    type: 'sync_started' | 'sync_completed' | 'sync_failed',
    title: string,
    description: string,
    metadata?: any
  ): Promise<PostTimelineEvent> {
    return await this.createEvent(
      postId,
      type,
      title,
      description,
      undefined,
      metadata
    );
  }
}
