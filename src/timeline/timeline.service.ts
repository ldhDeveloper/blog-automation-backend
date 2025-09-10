import { Injectable, Logger } from '@nestjs/common';
import { PostTimelineEventRepository } from '../infrastructure/database/repositories/post-timeline-event.repository';
import { PostTimelineEvent, PostEventType } from '../domain/entities';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Observable, Subject } from 'rxjs';

export interface TimelineEvent {
  id: string;
  postId: string;
  userId: string;
  eventType: PostEventType;
  title: string;
  description: string | null;
  metadata: Record<string, any> | null;
  createdAt: Date;
}

export interface SSEConnection {
  id: string;
  postId: string;
  response: any;
  lastEventId: string | null;
  isAlive: boolean;
}

@Injectable()
export class TimelineService {
  private readonly logger = new Logger(TimelineService.name);
  private readonly connections = new Map<string, SSEConnection>();
  private readonly eventSubject = new Subject<TimelineEvent>();

  constructor(
    private readonly timelineEventRepository: PostTimelineEventRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {
    // 이벤트 리스너 등록
    this.setupEventListeners();
  }

  /**
   * 포스트의 타임라인 이벤트 조회
   */
  async getTimelineEvents(postId: string, limit: number = 50): Promise<TimelineEvent[]> {
    try {
      const events = await this.timelineEventRepository.findByPostId(postId);
      
      return events
        .slice(0, limit)
        .map(event => this.mapToTimelineEvent(event));
    } catch (error) {
      this.logger.error(`Failed to get timeline events for post ${postId}:`, error);
      throw error;
    }
  }

  /**
   * SSE 스트림 생성
   */
  createSSEStream(postId: string, lastEventId?: string): Observable<TimelineEvent> {
    this.logger.log(`Creating SSE stream for post ${postId}`);
    
    return new Observable<TimelineEvent>(observer => {
      // 기존 이벤트 조회
      this.getTimelineEvents(postId, 100).then(events => {
        // Last-Event-ID가 있으면 해당 시점 이후의 이벤트만 전송
        if (lastEventId) {
          const lastEventIndex = events.findIndex(event => event.id === lastEventId);
          if (lastEventIndex !== -1) {
            events = events.slice(0, lastEventIndex);
          }
        }

        // 기존 이벤트 전송
        events.forEach(event => observer.next(event));
      });

      // 새로운 이벤트 구독
      const subscription = this.eventSubject.subscribe(event => {
        if (event.postId === postId) {
          observer.next(event);
        }
      });

      // 연결 해제 시 정리
      return () => {
        subscription.unsubscribe();
        this.logger.log(`SSE stream closed for post ${postId}`);
      };
    });
  }

  /**
   * SSE 연결 등록
   */
  registerSSEConnection(connectionId: string, postId: string, response: any, lastEventId?: string): void {
    const connection: SSEConnection = {
      id: connectionId,
      postId,
      response,
      lastEventId: lastEventId || null,
      isAlive: true,
    };

    this.connections.set(connectionId, connection);
    this.logger.log(`SSE connection registered: ${connectionId} for post ${postId}`);

    // 연결 해제 감지
    response.on('close', () => {
      this.unregisterSSEConnection(connectionId);
    });
  }

  /**
   * SSE 연결 해제
   */
  unregisterSSEConnection(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.isAlive = false;
      this.connections.delete(connectionId);
      this.logger.log(`SSE connection unregistered: ${connectionId}`);
    }
  }

  /**
   * 이벤트 발행
   */
  async publishEvent(event: PostTimelineEvent): Promise<void> {
    try {
      // 데이터베이스에 이벤트 저장
      await this.timelineEventRepository.create({
        postId: event.getPostId(),
        userId: event.getUserId(),
        type: event.getEventType(),
        title: event.getTitle() || '',
        description: event.getDescription(),
        metadata: event.getMetadata(),
      });

      // SSE 연결에 이벤트 전송
      this.broadcastEvent(event);

      this.logger.log(`Event published: ${event.getEventType()} for post ${event.getPostId()}`);
    } catch (error) {
      this.logger.error(`Failed to publish event:`, error);
      throw error;
    }
  }

  /**
   * 이벤트 리스너 설정
   */
  private setupEventListeners(): void {
    // 포스트 상태 변경 이벤트
    this.eventEmitter.on('post.status.changed', async (data: any) => {
      const event = PostTimelineEvent.createStatusChange(
        data.postId,
        data.userId,
        data.fromStatus,
        data.toStatus,
        data.description
      );
      await this.publishEvent(event);
    });

    // 포스트 발행 이벤트
    this.eventEmitter.on('post.published', async (data: any) => {
      const event = PostTimelineEvent.createPublishEvent(
        data.postId,
        data.userId,
        data.publishedAt,
        data.channelId,
        data.externalId
      );
      await this.publishEvent(event);
    });

    // 포스트 실패 이벤트
    this.eventEmitter.on('post.failed', async (data: any) => {
      const event = PostTimelineEvent.createFailureEvent(
        data.postId,
        data.userId,
        data.reason,
        data.error
      );
      await this.publishEvent(event);
    });

    // AI 생성 이벤트
    this.eventEmitter.on('post.ai.generated', async (data: any) => {
      const event = PostTimelineEvent.createAIGeneratedEvent(
        data.postId,
        data.userId,
        data.title,
        data.aiModel,
        data.metadata
      );
      await this.publishEvent(event);
    });

    // 동기화 이벤트
    this.eventEmitter.on('post.sync.started', async (data: any) => {
      const event = PostTimelineEvent.createSyncStartedEvent(
        data.postId,
        data.userId,
        data.title,
        data.channelId,
        data.metadata
      );
      await this.publishEvent(event);
    });

    this.eventEmitter.on('post.sync.completed', async (data: any) => {
      const event = PostTimelineEvent.createSyncCompletedEvent(
        data.postId,
        data.userId,
        data.title,
        data.channelId,
        data.externalId,
        data.metadata
      );
      await this.publishEvent(event);
    });

    this.eventEmitter.on('post.sync.failed', async (data: any) => {
      const event = PostTimelineEvent.createSyncFailedEvent(
        data.postId,
        data.userId,
        data.title,
        data.channelId,
        data.error,
        data.metadata
      );
      await this.publishEvent(event);
    });
  }

  /**
   * 이벤트 브로드캐스트
   */
  private broadcastEvent(event: PostTimelineEvent): void {
    const timelineEvent = this.mapToTimelineEvent(event);
    
    // 해당 포스트의 모든 연결에 이벤트 전송
    for (const [connectionId, connection] of this.connections) {
      if (connection.postId === event.getPostId() && connection.isAlive) {
        try {
          this.sendSSEEvent(connection, timelineEvent);
        } catch (error) {
          this.logger.error(`Failed to send SSE event to connection ${connectionId}:`, error);
          this.unregisterSSEConnection(connectionId);
        }
      }
    }

    // Subject에 이벤트 발행
    this.eventSubject.next(timelineEvent);
  }

  /**
   * SSE 이벤트 전송
   */
  private sendSSEEvent(connection: SSEConnection, event: TimelineEvent): void {
    const data = JSON.stringify(event);
    const sseData = `id: ${event.id}\ndata: ${data}\n\n`;
    
    connection.response.write(sseData);
  }

  /**
   * 엔티티를 TimelineEvent로 변환
   */
  private mapToTimelineEvent(event: any): TimelineEvent {
    return {
      id: event.id,
      postId: event.postId,
      userId: event.userId,
      eventType: event.type,
      title: event.title,
      description: event.description,
      metadata: event.metadata,
      createdAt: event.createdAt,
    };
  }

  /**
   * 하트비트 전송 (30초 간격)
   */
  startHeartbeat(): void {
    setInterval(() => {
      for (const [connectionId, connection] of this.connections) {
        if (connection.isAlive) {
          try {
            connection.response.write(': heartbeat\n\n');
          } catch (error) {
            this.logger.error(`Failed to send heartbeat to connection ${connectionId}:`, error);
            this.unregisterSSEConnection(connectionId);
          }
        }
      }
    }, 30000); // 30초
  }

  /**
   * 연결 상태 조회
   */
  getConnectionStats(): { total: number; byPost: Record<string, number> } {
    const byPost: Record<string, number> = {};
    
    for (const connection of this.connections.values()) {
      if (connection.isAlive) {
        byPost[connection.postId] = (byPost[connection.postId] || 0) + 1;
      }
    }

    return {
      total: this.connections.size,
      byPost,
    };
  }
}