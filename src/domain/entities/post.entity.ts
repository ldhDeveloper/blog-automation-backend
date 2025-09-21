import { BaseEntity } from './base.entity';

export enum PostStatus {
  IDEATE = 'ideate',
  DRAFT = 'draft',
  IMAGE = 'image',
  SEO = 'seo',
  PUBLISH = 'publish',
  PUBLISHED = 'published',
  FAILED = 'failed',
  GENERATING = 'generating',
  READY = 'ready',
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
    private readonly topic: string | null = null,
    private readonly excerpt: string | null = null,
    private readonly isPublic: boolean = false,
    private readonly allowComments: boolean = true,
    private readonly notifyFollowers: boolean = false,
    private readonly tags: string[] = [],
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

  getTopic(): string | null {
    return this.topic;
  }

  getExcerpt(): string | null {
    return this.excerpt;
  }

  getIsPublic(): boolean {
    return this.isPublic;
  }

  getAllowComments(): boolean {
    return this.allowComments;
  }

  getNotifyFollowers(): boolean {
    return this.notifyFollowers;
  }

  getTags(): string[] {
    return [...this.tags];
  }

  // Business logic methods
  canTransitionTo(newStatus: PostStatus): boolean {
    const validTransitions: Record<PostStatus, PostStatus[]> = {
      [PostStatus.IDEATE]: [PostStatus.DRAFT, PostStatus.GENERATING, PostStatus.FAILED],
      [PostStatus.DRAFT]: [PostStatus.IMAGE, PostStatus.SEO, PostStatus.GENERATING, PostStatus.FAILED],
      [PostStatus.IMAGE]: [PostStatus.SEO, PostStatus.DRAFT, PostStatus.GENERATING, PostStatus.FAILED],
      [PostStatus.SEO]: [PostStatus.PUBLISH, PostStatus.DRAFT, PostStatus.GENERATING, PostStatus.FAILED],
      [PostStatus.PUBLISH]: [PostStatus.PUBLISHED, PostStatus.FAILED],
      [PostStatus.PUBLISHED]: [PostStatus.FAILED],
      [PostStatus.FAILED]: [PostStatus.DRAFT, PostStatus.IDEATE],
      [PostStatus.GENERATING]: [PostStatus.READY, PostStatus.FAILED],
      [PostStatus.READY]: [PostStatus.PUBLISH, PostStatus.DRAFT, PostStatus.FAILED],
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
      PostStatus.READY,
    ].includes(this.status);
  }

  canBeDeleted(): boolean {
    return this.status !== PostStatus.PUBLISHED;
  }

  // Update methods (return new instances for immutability)
  private createUpdatedPost(updates: Partial<{
    title: string;
    content: string | null;
    status: PostStatus;
    keywords: string[];
    externalId: string | null;
    scheduledAt: Date | null;
    publishedAt: Date | null;
    metadata: Record<string, any> | null;
    topic: string | null;
    excerpt: string | null;
    isPublic: boolean;
    allowComments: boolean;
    notifyFollowers: boolean;
    tags: string[];
    channelId: string | null;
  }>): Post {
    return new Post(
      this.id,
      updates.title ?? this.title,
      updates.content ?? this.content,
      this.workspaceId,
      this.userId,
      updates.channelId ?? this.channelId,
      updates.status ?? this.status,
      updates.keywords ?? this.keywords,
      updates.externalId ?? this.externalId,
      updates.scheduledAt ?? this.scheduledAt,
      updates.publishedAt ?? this.publishedAt,
      updates.metadata ?? this.metadata,
      updates.topic ?? this.topic,
      updates.excerpt ?? this.excerpt,
      updates.isPublic ?? this.isPublic,
      updates.allowComments ?? this.allowComments,
      updates.notifyFollowers ?? this.notifyFollowers,
      updates.tags ?? this.tags,
      this.createdAt,
      new Date()
    );
  }

  updateTitle(newTitle: string): Post {
    return this.createUpdatedPost({ title: newTitle });
  }

  updateContent(newContent: string): Post {
    return this.createUpdatedPost({ content: newContent });
  }

  updateKeywords(newKeywords: string[]): Post {
    return this.createUpdatedPost({ keywords: [...newKeywords] });
  }

  updateStatus(newStatus: PostStatus): Post {
    if (!this.canTransitionTo(newStatus)) {
      throw new Error(
        `Invalid status transition from ${this.status} to ${newStatus}`
      );
    }

    const publishedAt = newStatus === PostStatus.PUBLISHED ? new Date() : this.publishedAt;

    return this.createUpdatedPost({ 
      status: newStatus,
      publishedAt 
    });
  }

  updateScheduledAt(scheduledAt: Date | null): Post {
    return this.createUpdatedPost({ scheduledAt });
  }

  updateMetadata(metadata: Record<string, any> | null): Post {
    return this.createUpdatedPost({ 
      metadata: metadata ? { ...metadata } : null 
    });
  }

  updateChannel(channelId: string | null): Post {
    return this.createUpdatedPost({ channelId });
  }

  updateExternalId(externalId: string | null): Post {
    return this.createUpdatedPost({ externalId });
  }

  updateTopic(topic: string | null): Post {
    return this.createUpdatedPost({ topic });
  }

  updateExcerpt(excerpt: string | null): Post {
    return this.createUpdatedPost({ excerpt });
  }

  updateIsPublic(isPublic: boolean): Post {
    return this.createUpdatedPost({ isPublic });
  }

  updateAllowComments(allowComments: boolean): Post {
    return this.createUpdatedPost({ allowComments });
  }

  updateNotifyFollowers(notifyFollowers: boolean): Post {
    return this.createUpdatedPost({ notifyFollowers });
  }

  updateTags(tags: string[]): Post {
    return this.createUpdatedPost({ tags: [...tags] });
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
    metadata: Record<string, any> | null = null,
    topic: string | null = null,
    excerpt: string | null = null,
    isPublic: boolean = false,
    allowComments: boolean = true,
    notifyFollowers: boolean = false,
    tags: string[] = []
  ): Post {
    const id = require('crypto').randomUUID();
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
      topic,
      excerpt,
      isPublic,
      allowComments,
      notifyFollowers,
      tags,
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
      JSON.stringify(this.metadata) === JSON.stringify(other.metadata) &&
      this.topic === other.topic &&
      this.excerpt === other.excerpt &&
      this.isPublic === other.isPublic &&
      this.allowComments === other.allowComments &&
      this.notifyFollowers === other.notifyFollowers &&
      JSON.stringify(this.tags) === JSON.stringify(other.tags)
    );
  }
}