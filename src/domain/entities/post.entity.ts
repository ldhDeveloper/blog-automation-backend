import { BaseEntity } from './base.entity';

export enum PostStatus {
  IDEATE = 'ideate',
  DRAFT = 'draft',
  IMAGE = 'image',
  SEO = 'seo',
  PUBLISH = 'publish',
  PUBLISHED = 'published',
  FAILED = 'failed',
}

export enum PostEventType {
  CREATED = 'created',
  STATUS_CHANGED = 'status_changed',
  UPDATED = 'updated',
  PUBLISHED = 'published',
  FAILED = 'failed',
  DELETED = 'deleted',
  AI_GENERATED = 'ai_generated',
  AI_EDITED = 'ai_edited',
  SYNC_STARTED = 'sync_started',
  SYNC_COMPLETED = 'sync_completed',
  SYNC_FAILED = 'sync_failed',
}

export class Post extends BaseEntity {
  constructor(
    id: string,
    private readonly title: string,
    private readonly content: string | null,
    private readonly workspaceId: string,
    private readonly userId: string,
    private readonly channelId: string | null,
    private readonly status: PostStatus,
    private readonly keywords: string[],
    private readonly externalId: string | null,
    private readonly scheduledAt: Date | null,
    private readonly publishedAt: Date | null,
    private readonly metadata: Record<string, any> | null,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  // Getters
  getTitle(): string {
    return this.title;
  }

  getContent(): string | null {
    return this.content;
  }

  getWorkspaceId(): string {
    return this.workspaceId;
  }

  getUserId(): string {
    return this.userId;
  }

  getChannelId(): string | null {
    return this.channelId;
  }

  getStatus(): PostStatus {
    return this.status;
  }

  getKeywords(): string[] {
    return [...this.keywords];
  }

  getExternalId(): string | null {
    return this.externalId;
  }

  getScheduledAt(): Date | null {
    return this.scheduledAt;
  }

  getPublishedAt(): Date | null {
    return this.publishedAt;
  }

  getMetadata(): Record<string, any> | null {
    return this.metadata ? { ...this.metadata } : null;
  }

  // Business logic methods
  canTransitionTo(newStatus: PostStatus): boolean {
    const validTransitions: Record<PostStatus, PostStatus[]> = {
      [PostStatus.IDEATE]: [PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.DRAFT]: [PostStatus.IMAGE, PostStatus.SEO, PostStatus.FAILED],
      [PostStatus.IMAGE]: [PostStatus.SEO, PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.SEO]: [PostStatus.PUBLISH, PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.PUBLISH]: [PostStatus.PUBLISHED, PostStatus.FAILED],
      [PostStatus.PUBLISHED]: [PostStatus.FAILED],
      [PostStatus.FAILED]: [PostStatus.DRAFT, PostStatus.IDEATE],
    };

    return validTransitions[this.status]?.includes(newStatus) ?? false;
  }

  isPublished(): boolean {
    return this.status === PostStatus.PUBLISHED;
  }

  isScheduled(): boolean {
    return this.scheduledAt !== null && this.scheduledAt > new Date();
  }

  isFailed(): boolean {
    return this.status === PostStatus.FAILED;
  }

  canBeEdited(): boolean {
    return [
      PostStatus.IDEATE,
      PostStatus.DRAFT,
      PostStatus.IMAGE,
      PostStatus.SEO,
      PostStatus.FAILED,
    ].includes(this.status);
  }

  canBeDeleted(): boolean {
    return this.status !== PostStatus.PUBLISHED;
  }

  // Update methods (return new instances for immutability)
  updateTitle(newTitle: string): Post {
    return new Post(
      this.id,
      newTitle,
      this.content,
      this.workspaceId,
      this.userId,
      this.channelId,
      this.status,
      this.keywords,
      this.externalId,
      this.scheduledAt,
      this.publishedAt,
      this.metadata,
      this.createdAt,
      new Date()
    );
  }

  updateContent(newContent: string): Post {
    return new Post(
      this.id,
      this.title,
      newContent,
      this.workspaceId,
      this.userId,
      this.channelId,
      this.status,
      this.keywords,
      this.externalId,
      this.scheduledAt,
      this.publishedAt,
      this.metadata,
      this.createdAt,
      new Date()
    );
  }

  updateKeywords(newKeywords: string[]): Post {
    return new Post(
      this.id,
      this.title,
      this.content,
      this.workspaceId,
      this.userId,
      this.channelId,
      this.status,
      [...newKeywords],
      this.externalId,
      this.scheduledAt,
      this.publishedAt,
      this.metadata,
      this.createdAt,
      new Date()
    );
  }

  updateStatus(newStatus: PostStatus): Post {
    if (!this.canTransitionTo(newStatus)) {
      throw new Error(
        `Invalid status transition from ${this.status} to ${newStatus}`
      );
    }

    const publishedAt = newStatus === PostStatus.PUBLISHED ? new Date() : this.publishedAt;

    return new Post(
      this.id,
      this.title,
      this.content,
      this.workspaceId,
      this.userId,
      this.channelId,
      newStatus,
      this.keywords,
      this.externalId,
      this.scheduledAt,
      publishedAt,
      this.metadata,
      this.createdAt,
      new Date()
    );
  }

  updateScheduledAt(scheduledAt: Date | null): Post {
    return new Post(
      this.id,
      this.title,
      this.content,
      this.workspaceId,
      this.userId,
      this.channelId,
      this.status,
      this.keywords,
      this.externalId,
      scheduledAt,
      this.publishedAt,
      this.metadata,
      this.createdAt,
      new Date()
    );
  }

  updateMetadata(metadata: Record<string, any> | null): Post {
    return new Post(
      this.id,
      this.title,
      this.content,
      this.workspaceId,
      this.userId,
      this.channelId,
      this.status,
      this.keywords,
      this.externalId,
      this.scheduledAt,
      this.publishedAt,
      metadata ? { ...metadata } : null,
      this.createdAt,
      new Date()
    );
  }

  updateChannel(channelId: string | null): Post {
    return new Post(
      this.id,
      this.title,
      this.content,
      this.workspaceId,
      this.userId,
      channelId,
      this.status,
      this.keywords,
      this.externalId,
      this.scheduledAt,
      this.publishedAt,
      this.metadata,
      this.createdAt,
      new Date()
    );
  }

  updateExternalId(externalId: string | null): Post {
    return new Post(
      this.id,
      this.title,
      this.content,
      this.workspaceId,
      this.userId,
      this.channelId,
      this.status,
      this.keywords,
      externalId,
      this.scheduledAt,
      this.publishedAt,
      this.metadata,
      this.createdAt,
      new Date()
    );
  }

  // Static factory method
  static create(
    title: string,
    content: string | null,
    workspaceId: string,
    userId: string,
    channelId: string | null = null,
    keywords: string[] = [],
    scheduledAt: Date | null = null,
    metadata: Record<string, any> | null = null
  ): Post {
    const id = crypto.randomUUID();
    const now = new Date();

    return new Post(
      id,
      title,
      content,
      workspaceId,
      userId,
      channelId,
      PostStatus.IDEATE,
      keywords,
      null, // externalId
      scheduledAt,
      null, // publishedAt
      metadata,
      now,
      now
    );
  }

  // Equals method
  equals(other: Post): boolean {
    if (!(other instanceof Post)) {
      return false;
    }

    return (
      this.id === other.id &&
      this.title === other.title &&
      this.content === other.content &&
      this.workspaceId === other.workspaceId &&
      this.userId === other.userId &&
      this.channelId === other.channelId &&
      this.status === other.status &&
      JSON.stringify(this.keywords) === JSON.stringify(other.keywords) &&
      this.externalId === other.externalId &&
      this.scheduledAt?.getTime() === other.scheduledAt?.getTime() &&
      this.publishedAt?.getTime() === other.publishedAt?.getTime() &&
      JSON.stringify(this.metadata) === JSON.stringify(other.metadata)
    );
  }
}
