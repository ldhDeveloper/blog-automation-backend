import { BaseEntity } from './base.entity';
import { PostEventType } from './post.entity';

export class PostTimelineEvent extends BaseEntity {
  constructor(
    id: string,
    private readonly postId: string,
    private readonly userId: string,
    private readonly eventType: PostEventType,
    private readonly title: string | null,
    private readonly description: string | null,
    private readonly metadata: Record<string, any> | null,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  // Getters
  getPostId(): string {
    return this.postId;
  }

  getUserId(): string {
    return this.userId;
  }

  getEventType(): PostEventType {
    return this.eventType;
  }

  getTitle(): string | null {
    return this.title;
  }

  getDescription(): string | null {
    return this.description;
  }

  getMetadata(): Record<string, any> | null {
    return this.metadata ? { ...this.metadata } : null;
  }

  setMetadata(metadata: Record<string, any>): void {
    (this as any).metadata = metadata;
  }

  // Business logic methods
  isStatusChangeEvent(): boolean {
    return this.eventType === PostEventType.STATUS_CHANGED;
  }

  isPublishEvent(): boolean {
    return this.eventType === PostEventType.PUBLISHED;
  }

  isFailureEvent(): boolean {
    return this.eventType === PostEventType.FAILED;
  }

  // Static factory methods
  static createStatusChange(
    postId: string,
    userId: string,
    fromStatus: string,
    toStatus: string,
    description?: string
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.STATUS_CHANGED,
      `Status changed from ${fromStatus} to ${toStatus}`,
      description || `Status changed from ${fromStatus} to ${toStatus}`,
      {
        fromStatus,
        toStatus,
      },
      now,
      now
    );
  }

  static createPublishEvent(
    postId: string,
    userId: string,
    publishedAt: Date,
    channelId?: string,
    externalId?: string
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.PUBLISHED,
      `Post published at ${publishedAt.toISOString()}`,
      `Post published at ${publishedAt.toISOString()}`,
      {
        publishedAt: publishedAt.toISOString(),
        channelId,
        externalId,
      },
      now,
      now
    );
  }

  static createFailureEvent(
    postId: string,
    userId: string,
    reason: string,
    error?: string
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.FAILED,
      `Post failed: ${reason}`,
      `Post failed: ${reason}`,
      {
        reason,
        error,
      },
      now,
      now
    );
  }

  static createUpdateEvent(
    postId: string,
    userId: string,
    updatedFields: string[],
    description?: string
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.UPDATED,
      `Post updated: ${updatedFields.join(', ')}`,
      description || `Post updated: ${updatedFields.join(', ')}`,
      {
        updatedFields,
      },
      now,
      now
    );
  }

  static createCreatedEvent(
    postId: string,
    userId: string,
    title: string,
    workspaceId: string
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.CREATED,
      `Post created: ${title}`,
      `Post created: ${title}`,
      {
        title,
        workspaceId,
      },
      now,
      now
    );
  }

  static createDeletedEvent(
    postId: string,
    userId: string,
    title: string,
    reason?: string
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.DELETED,
      `Post deleted: ${title}${reason ? ` (${reason})` : ''}`,
      `Post deleted: ${title}${reason ? ` (${reason})` : ''}`,
      {
        title,
        reason,
      },
      now,
      now
    );
  }

  static createAIGeneratedEvent(
    postId: string,
    userId: string,
    title: string,
    aiModel: string,
    metadata?: Record<string, any>
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.AI_GENERATED,
      `AI generated content: ${title}`,
      `AI generated content: ${title}`,
      {
        title,
        aiModel,
        ...metadata,
      },
      now,
      now
    );
  }

  static createAIEditedEvent(
    postId: string,
    userId: string,
    title: string,
    editedFields: string[],
    aiModel: string,
    metadata?: Record<string, any>
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.AI_EDITED,
      `AI edited content: ${title}`,
      `AI edited content: ${title}`,
      {
        title,
        editedFields,
        aiModel,
        ...metadata,
      },
      now,
      now
    );
  }

  static createSyncStartedEvent(
    postId: string,
    userId: string,
    title: string,
    channelId: string,
    metadata?: Record<string, any>
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.SYNC_STARTED,
      `Sync started: ${title}`,
      `Sync started: ${title}`,
      {
        title,
        channelId,
        ...metadata,
      },
      now,
      now
    );
  }

  static createSyncCompletedEvent(
    postId: string,
    userId: string,
    title: string,
    channelId: string,
    externalId: string,
    metadata?: Record<string, any>
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.SYNC_COMPLETED,
      `Sync completed: ${title}`,
      `Sync completed: ${title}`,
      {
        title,
        channelId,
        externalId,
        ...metadata,
      },
      now,
      now
    );
  }

  static createSyncFailedEvent(
    postId: string,
    userId: string,
    title: string,
    channelId: string,
    error: string,
    metadata?: Record<string, any>
  ): PostTimelineEvent {
    const id = require('crypto').randomUUID();
    const now = new Date();

    return new PostTimelineEvent(
      id,
      postId,
      userId,
      PostEventType.SYNC_FAILED,
      `Sync failed: ${title}`,
      `Sync failed: ${title}`,
      {
        title: title || null,
        channelId,
        error,
        ...metadata,
      },
      now,
      now
    );
  }

  // Equals method
  equals(other: PostTimelineEvent): boolean {
    if (!(other instanceof PostTimelineEvent)) {
      return false;
    }

    return (
      this.id === other.id &&
      this.postId === other.postId &&
      this.eventType === other.eventType &&
      this.description === other.description &&
      JSON.stringify(this.metadata) === JSON.stringify(other.metadata)
    );
  }

  // Drizzle 변환 메서드
  toDrizzle(): Record<string, any> {
    return {
      id: this.id,
      postId: this.postId,
      userId: this.userId,
      type: this.eventType, // PostEventType enum 값을 그대로 사용
      title: this.title,
      description: this.description,
      metadata: this.metadata,
      createdAt: this.createdAt,
    };
  }
}
