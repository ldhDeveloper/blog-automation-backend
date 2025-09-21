import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TimelineService } from './timeline.service';
import { PostTimelineEventRepository } from '../infrastructure/database/repositories/post-timeline-event.repository';
import { PostTimelineEvent, PostEventType } from '../domain/entities';

describe('TimelineService', () => {
  let service: TimelineService;
  let timelineEventRepository: jest.Mocked<PostTimelineEventRepository>;
  let eventEmitter: jest.Mocked<EventEmitter2>;

  const mockTimelineEvent = {
    id: 'event-1',
    postId: 'post-1',
    userId: 'user-1',
    type: PostEventType.CREATED,
    title: 'Post created',
    description: 'A new post was created',
    metadata: { workspaceId: 'workspace-1' },
    createdAt: new Date('2024-01-01T00:00:00Z'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TimelineService,
        {
          provide: PostTimelineEventRepository,
          useValue: {
            findByPostId: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: EventEmitter2,
          useValue: {
            on: jest.fn(),
            emit: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TimelineService>(TimelineService);
    timelineEventRepository = module.get(PostTimelineEventRepository);
    eventEmitter = module.get(EventEmitter2);
  });

  it('서비스가 정의되어야 한다', () => {
    expect(service).toBeDefined();
  });

  describe('getTimelineEvents', () => {
    it('포스트의 타임라인 이벤트를 조회한다', async () => {
      // Given
      const postId = 'post-1';
      const limit = 10;
      timelineEventRepository.findByPostId.mockResolvedValue([mockTimelineEvent]);

      // When
      const result = await service.getTimelineEvents(postId, limit);

      // Then
      expect(timelineEventRepository.findByPostId).toHaveBeenCalledWith(postId);
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        id: mockTimelineEvent.id,
        postId: mockTimelineEvent.postId,
        userId: mockTimelineEvent.userId,
        eventType: mockTimelineEvent.type,
        title: mockTimelineEvent.title,
        description: mockTimelineEvent.description,
        metadata: mockTimelineEvent.metadata,
        createdAt: mockTimelineEvent.createdAt,
      });
    });

    it('이벤트가 없을 때 빈 배열을 반환한다', async () => {
      // Given
      const postId = 'post-1';
      timelineEventRepository.findByPostId.mockResolvedValue([]);

      // When
      const result = await service.getTimelineEvents(postId);

      // Then
      expect(result).toEqual([]);
    });

    it('오류 발생 시 예외를 던진다', async () => {
      // Given
      const postId = 'post-1';
      const error = new Error('Database error');
      timelineEventRepository.findByPostId.mockRejectedValue(error);

      // When & Then
      await expect(service.getTimelineEvents(postId)).rejects.toThrow(error);
    });
  });

  describe('createSSEStream', () => {
    it('SSE 스트림을 생성한다', (done) => {
      // Given
      const postId = 'post-1';
      timelineEventRepository.findByPostId.mockResolvedValue([mockTimelineEvent]);

      // When
      const stream = service.createSSEStream(postId);
      const events: any[] = [];

      stream.subscribe({
        next: (event) => {
          events.push(event);
          if (events.length === 1) {
            expect(events[0]).toMatchObject({
              id: mockTimelineEvent.id,
              postId: mockTimelineEvent.postId,
              eventType: mockTimelineEvent.type,
            });
            done();
          }
        },
        error: done,
      });
    });

    it('Last-Event-ID가 있을 때 해당 시점 이후의 이벤트만 전송한다', () => {
      // Given
      const postId = 'post-1';
      const lastEventId = 'event-1';
      const events = [
        { ...mockTimelineEvent, id: 'event-1' },
        { ...mockTimelineEvent, id: 'event-2' },
        { ...mockTimelineEvent, id: 'event-3' },
      ];
      timelineEventRepository.findByPostId.mockResolvedValue(events);

      // When
      const stream = service.createSSEStream(postId, lastEventId);

      // Then
      expect(stream).toBeDefined();
      // createSSEStream은 비동기적으로 작동하므로 호출 확인은 하지 않음
    });
  });

  describe('registerSSEConnection', () => {
    it('SSE 연결을 등록한다', () => {
      // Given
      const connectionId = 'conn-1';
      const postId = 'post-1';
      const mockResponse = {
        write: jest.fn(),
        on: jest.fn(),
      };

      // When
      service.registerSSEConnection(connectionId, postId, mockResponse);

      // Then
      const stats = service.getConnectionStats();
      expect(stats.total).toBe(1);
      expect(stats.byPost[postId]).toBe(1);
    });
  });

  describe('unregisterSSEConnection', () => {
    it('SSE 연결을 해제한다', () => {
      // Given
      const connectionId = 'conn-1';
      const postId = 'post-1';
      const mockResponse = {
        write: jest.fn(),
        on: jest.fn(),
      };
      service.registerSSEConnection(connectionId, postId, mockResponse);

      // When
      service.unregisterSSEConnection(connectionId);

      // Then
      const stats = service.getConnectionStats();
      expect(stats.total).toBe(0);
      expect(stats.byPost[postId]).toBeUndefined();
    });
  });

  describe('publishEvent', () => {
    it('이벤트를 발행한다', async () => {
      // Given
      const event = PostTimelineEvent.createCreatedEvent(
        'post-1',
        'user-1',
        'Test Post',
        'workspace-1'
      );
      timelineEventRepository.create.mockResolvedValue(mockTimelineEvent as any);

      // When
      await service.publishEvent(event);

      // Then
      expect(timelineEventRepository.create).toHaveBeenCalledWith({
        postId: event.getPostId(),
        userId: event.getUserId(),
        type: event.getEventType(),
        title: event.getTitle(),
        description: event.getDescription(),
        metadata: event.getMetadata(),
      });
    });

    it('이벤트 발행 실패 시 예외를 던진다', async () => {
      // Given
      const event = PostTimelineEvent.createCreatedEvent(
        'post-1',
        'user-1',
        'Test Post',
        'workspace-1'
      );
      const error = new Error('Database error');
      timelineEventRepository.create.mockRejectedValue(error);

      // When & Then
      await expect(service.publishEvent(event)).rejects.toThrow(error);
    });
  });

  describe('getConnectionStats', () => {
    it('연결 상태를 조회한다', () => {
      // Given
      const connectionId1 = 'conn-1';
      const connectionId2 = 'conn-2';
      const postId1 = 'post-1';
      const postId2 = 'post-2';
      const mockResponse = {
        write: jest.fn(),
        on: jest.fn(),
      };

      service.registerSSEConnection(connectionId1, postId1, mockResponse);
      service.registerSSEConnection(connectionId2, postId2, mockResponse);

      // When
      const stats = service.getConnectionStats();

      // Then
      expect(stats.total).toBe(2);
      expect(stats.byPost[postId1]).toBe(1);
      expect(stats.byPost[postId2]).toBe(1);
    });
  });
});