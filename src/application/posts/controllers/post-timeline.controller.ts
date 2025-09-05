import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../infrastructure/auth/auth.guard';
import { CurrentUser } from '../../../infrastructure/auth/current-user.decorator';
import { RequireWorkspaceView } from '../../../infrastructure/auth/decorators/workspace-permissions.decorator';
import { PostTimelineService } from '../services/post-timeline.service';
import { PostTimelineEventResponseDto } from '../dto/post-timeline-event-response.dto';
import { PostEventType } from '../../../domain/entities';

@ApiTags('게시물 타임라인')
@Controller('posts/timeline')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PostTimelineController {
  constructor(private readonly postTimelineService: PostTimelineService) {}

  @Get(':id')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '게시물 타임라인 이벤트 조회' })
  @ApiParam({
    name: 'id',
    description: '게시물 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'limit',
    description: '페이지 크기',
    required: false,
    example: 50,
  })
  @ApiQuery({
    name: 'offset',
    description: '오프셋',
    required: false,
    example: 0,
  })
  @ApiResponse({
    status: 200,
    description: '타임라인 이벤트가 성공적으로 조회되었습니다.',
    type: [PostTimelineEventResponseDto],
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  async getPostTimeline(
    @Param('id') postId: string,
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
    @CurrentUser('id') userId: string,
  ): Promise<PostTimelineEventResponseDto[]> {
    const events = await this.postTimelineService.getPostTimeline(
      postId,
      limit,
      offset
    );

    return events.map(event => ({
      id: event.id,
      postId: event.getPostId(),
      userId: event.getUserId(),
      eventType: event.getEventType(),
      title: event.getTitle(),
      description: event.getDescription(),
      metadata: event.getMetadata(),
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    }));
  }

  @Get('user/:userId')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '사용자별 타임라인 이벤트 조회' })
  @ApiParam({
    name: 'userId',
    description: '사용자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'limit',
    description: '페이지 크기',
    required: false,
    example: 50,
  })
  @ApiQuery({
    name: 'offset',
    description: '오프셋',
    required: false,
    example: 0,
  })
  @ApiResponse({
    status: 200,
    description: '사용자별 타임라인 이벤트가 성공적으로 조회되었습니다.',
    type: [PostTimelineEventResponseDto],
  })
  async getUserTimeline(
    @Param('userId') userId: string,
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
    @CurrentUser('id') currentUserId: string,
  ): Promise<PostTimelineEventResponseDto[]> {
    const events = await this.postTimelineService.getUserTimeline(
      userId,
      limit,
      offset
    );

    return events.map(event => ({
      id: event.id,
      postId: event.getPostId(),
      userId: event.getUserId(),
      eventType: event.getEventType(),
      title: event.getTitle(),
      description: event.getDescription(),
      metadata: event.getMetadata(),
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    }));
  }

  @Get('events/:eventType')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '이벤트 타입별 타임라인 조회' })
  @ApiParam({
    name: 'eventType',
    description: '이벤트 타입',
    enum: PostEventType,
    example: PostEventType.CREATED,
  })
  @ApiQuery({
    name: 'limit',
    description: '페이지 크기',
    required: false,
    example: 50,
  })
  @ApiQuery({
    name: 'offset',
    description: '오프셋',
    required: false,
    example: 0,
  })
  @ApiResponse({
    status: 200,
    description: '이벤트 타입별 타임라인이 성공적으로 조회되었습니다.',
    type: [PostTimelineEventResponseDto],
  })
  async getTimelineByEventType(
    @Param('eventType') eventType: PostEventType,
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
    @CurrentUser('id') userId: string,
  ): Promise<PostTimelineEventResponseDto[]> {
    const events = await this.postTimelineService.getTimelineByEventType(
      eventType,
      limit,
      offset
    );

    return events.map(event => ({
      id: event.id,
      postId: event.getPostId(),
      userId: event.getUserId(),
      eventType: event.getEventType(),
      title: event.getTitle(),
      description: event.getDescription(),
      metadata: event.getMetadata(),
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    }));
  }

  @Get('recent')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '최근 타임라인 이벤트 조회' })
  @ApiQuery({
    name: 'limit',
    description: '페이지 크기',
    required: false,
    example: 20,
  })
  @ApiQuery({
    name: 'offset',
    description: '오프셋',
    required: false,
    example: 0,
  })
  @ApiResponse({
    status: 200,
    description: '최근 타임라인 이벤트가 성공적으로 조회되었습니다.',
    type: [PostTimelineEventResponseDto],
  })
  async getRecentTimeline(
    @Query('limit') limit: number = 20,
    @Query('offset') offset: number = 0,
    @CurrentUser('id') userId: string,
  ): Promise<PostTimelineEventResponseDto[]> {
    const events = await this.postTimelineService.getRecentTimeline(
      limit,
      offset
    );

    return events.map(event => ({
      id: event.id,
      postId: event.getPostId(),
      userId: event.getUserId(),
      eventType: event.getEventType(),
      title: event.getTitle(),
      description: event.getDescription(),
      metadata: event.getMetadata(),
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    }));
  }

  @Get(':id/statistics')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '게시물 타임라인 통계 조회' })
  @ApiParam({
    name: 'id',
    description: '게시물 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: '타임라인 통계가 성공적으로 조회되었습니다.',
    schema: {
      type: 'object',
      properties: {
        totalEvents: {
          type: 'number',
          description: '총 이벤트 수',
          example: 15,
        },
        eventTypeCounts: {
          type: 'object',
          description: '이벤트 타입별 개수',
          example: {
            created: 1,
            updated: 5,
            status_change: 3,
            published: 1,
            ai_generated: 2,
            sync_completed: 1,
          },
        },
        lastActivity: {
          type: 'string',
          format: 'date-time',
          description: '마지막 활동 시간',
          example: '2024-01-01T12:00:00.000Z',
        },
      },
    },
  })
  async getTimelineStatistics(
    @Param('id') postId: string,
    @CurrentUser('id') userId: string,
  ): Promise<{
    totalEvents: number;
    eventTypeCounts: Record<PostEventType, number>;
    lastActivity: Date | null;
  }> {
    return await this.postTimelineService.getTimelineStatistics(postId);
  }
}
