import { Injectable, NotFoundException } from '@nestjs/common';
import { PostTimelineEventRepository } from '../../../infrastructure/database/repositories';
import { PostTimelineEvent, PostEventType, PostStatus } from '../../../domain/entities';

@Injectable()
export class PostTimelineService {
  constructor(
    private readonly postTimelineEventRepository: PostTimelineEventRepository,
  ) {}

  /**
   * 게시물 생성 이벤트 기록
   */
  async recordPostCreated(
    postId: string,
    userId: string,
    title: string,
    workspaceId: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createCreatedEvent(postId, userId, title, workspaceId);
    if (metadata) {
      event.setMetadata(metadata);
    }
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * 게시물 수정 이벤트 기록
   */
  async recordPostUpdated(
    postId: string,
    userId: string,
    updatedFields: string[],
    description?: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createUpdateEvent(
      postId,
      userId,
      updatedFields,
      description || `Post updated: ${updatedFields.join(', ')}`
    );
    
    if (metadata) {
      event.setMetadata(metadata);
    }
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * 게시물 상태 변경 이벤트 기록
   */
  async recordStatusChange(
    postId: string,
    userId: string,
    oldStatus: PostStatus,
    newStatus: PostStatus,
    reason?: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createStatusChange(
      postId,
      userId,
      oldStatus,
      newStatus,
      reason || undefined
    );
    
    if (metadata) {
      event.setMetadata(metadata);
    }
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * 게시물 게시 이벤트 기록
   */
  async recordPostPublished(
    postId: string,
    userId: string,
    publishUrl?: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createPublishEvent(postId, userId, new Date(), undefined, publishUrl);
    
    if (metadata) {
      event.setMetadata(metadata);
    }
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * 게시물 삭제 이벤트 기록
   */
  async recordPostDeleted(
    postId: string,
    userId: string,
    title: string,
    reason?: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createDeletedEvent(postId, userId, title, reason || undefined);
    
    if (metadata) {
      event.setMetadata(metadata);
    }
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * AI 생성 이벤트 기록
   */
  async recordAIGenerated(
    postId: string,
    userId: string,
    title: string,
    aiModel: string,
    prompt?: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createAIGeneratedEvent(
      postId,
      userId,
      title,
      aiModel,
      { ...metadata, prompt }
    );
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * AI 편집 이벤트 기록
   */
  async recordAIEdited(
    postId: string,
    userId: string,
    title: string,
    editedFields: string[],
    aiModel: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createAIEditedEvent(
      postId,
      userId,
      title,
      editedFields,
      aiModel,
      metadata
    );
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * 동기화 시작 이벤트 기록
   */
  async recordSyncStarted(
    postId: string,
    userId: string,
    title: string,
    channelId: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createSyncStartedEvent(
      postId,
      userId,
      title,
      channelId,
      metadata
    );
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * 동기화 완료 이벤트 기록
   */
  async recordSyncCompleted(
    postId: string,
    userId: string,
    title: string,
    channelId: string,
    externalId: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createSyncCompletedEvent(
      postId,
      userId,
      title,
      channelId,
      externalId,
      metadata
    );
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * 동기화 실패 이벤트 기록
   */
  async recordSyncFailed(
    postId: string,
    userId: string,
    title: string,
    channelId: string,
    error: string,
    metadata?: Record<string, any>
  ): Promise<PostTimelineEvent> {
    const event = PostTimelineEvent.createSyncFailedEvent(
      postId,
      userId,
      title,
      channelId,
      error,
      metadata
    );
    
    const eventData = await this.postTimelineEventRepository.create(event);
    return this.mapDrizzleToPostTimelineEvent(eventData);
  }

  /**
   * 게시물 타임라인 이벤트 조회
   */
  async getPostTimeline(
    postId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<PostTimelineEvent[]> {
    const eventsData = await this.postTimelineEventRepository.findByPostId(postId);
    
    return eventsData.map(eventData => this.mapDrizzleToPostTimelineEvent(eventData));
  }

  /**
   * 사용자별 타임라인 이벤트 조회
   */
  async getUserTimeline(
    userId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<PostTimelineEvent[]> {
    const eventsData = await this.postTimelineEventRepository.findByUserId(userId);
    
    return eventsData.map(eventData => this.mapDrizzleToPostTimelineEvent(eventData));
  }

  /**
   * 이벤트 타입별 타임라인 조회
   */
  async getTimelineByEventType(
    eventType: PostEventType,
    limit: number = 50,
    offset: number = 0
  ): Promise<PostTimelineEvent[]> {
    const eventsData = await this.postTimelineEventRepository.findByType(eventType as any);
    
    return eventsData.map(eventData => this.mapDrizzleToPostTimelineEvent(eventData));
  }

  /**
   * 최근 타임라인 이벤트 조회
   */
  async getRecentTimeline(
    limit: number = 20,
    offset: number = 0
  ): Promise<PostTimelineEvent[]> {
    const eventsData = await this.postTimelineEventRepository.findRecent();
    
    return eventsData.map(eventData => this.mapDrizzleToPostTimelineEvent(eventData));
  }

  /**
   * 타임라인 이벤트 통계 조회
   */
  async getTimelineStatistics(postId: string): Promise<{
    totalEvents: number;
    eventTypeCounts: Record<PostEventType, number>;
    lastActivity: Date | null;
  }> {
    const eventsData = await this.postTimelineEventRepository.findByPostId(postId);
    
    const eventTypeCounts: Record<PostEventType, number> = {
      [PostEventType.CREATED]: 0,
      [PostEventType.UPDATED]: 0,
      [PostEventType.STATUS_CHANGED]: 0,
      [PostEventType.PUBLISHED]: 0,
      [PostEventType.DELETED]: 0,
      [PostEventType.FAILED]: 0,
      [PostEventType.AI_GENERATED]: 0,
      [PostEventType.AI_EDITED]: 0,
      [PostEventType.SYNC_STARTED]: 0,
      [PostEventType.SYNC_COMPLETED]: 0,
      [PostEventType.SYNC_FAILED]: 0,
    };

    let lastActivity: Date | null = null;

    eventsData.forEach(eventData => {
      const eventType = eventData.type as PostEventType;
      if (eventType in eventTypeCounts) {
        eventTypeCounts[eventType]++;
      }
      
      const eventDate = new Date(eventData.createdAt);
      if (!lastActivity || eventDate > lastActivity) {
        lastActivity = eventDate;
      }
    });

    return {
      totalEvents: eventsData.length,
      eventTypeCounts,
      lastActivity,
    };
  }

  private mapDrizzleToPostTimelineEvent(eventData: any): PostTimelineEvent {
    return new PostTimelineEvent(
      eventData.id,
      eventData.postId,
      eventData.userId,
      eventData.type,
      eventData.title,
      eventData.description,
      eventData.metadata,
      eventData.createdAt,
      eventData.updatedAt
    );
  }
}
