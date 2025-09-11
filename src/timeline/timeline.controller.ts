import { 
  Controller, 
  Get, 
  Param, 
  Res, 
  Query, 
  UseGuards, 
  Req,
  Logger,
  HttpStatus,
  HttpException
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { TimelineService, TimelineEvent } from './timeline.service';
import { SupabaseJwtGuard } from '../infrastructure/auth/supabase-jwt.guard';
import { CurrentUser } from '../infrastructure/decorators/current-user.decorator';
import { TimelineEventDto, TimelineEventsResponseDto, SSEConnectionStatsDto } from './dto/timeline-event.dto';
import { Observable } from 'rxjs';

@ApiTags('timeline')
@ApiBearerAuth()
@UseGuards(SupabaseJwtGuard)
@Controller('posts/:postId/timeline')
export class TimelineController {
  private readonly logger = new Logger(TimelineController.name);

  constructor(private readonly timelineService: TimelineService) {}

  @Get()
  @ApiOperation({ summary: '포스트의 타임라인 이벤트 목록 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '타임라인 이벤트 목록을 성공적으로 조회했습니다.',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          postId: { type: 'string' },
          userId: { type: 'string' },
          eventType: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string', nullable: true },
          metadata: { type: 'object', nullable: true },
          createdAt: { type: 'string', format: 'date-time' }
        }
      }
    }
  })
  @ApiQuery({ 
    name: 'limit', 
    required: false, 
    type: Number, 
    description: '조회할 이벤트 수 (기본값: 50)' 
  })
  async getTimelineEvents(
    @Param('postId') postId: string,
    @Query('limit') limit?: number,
    @CurrentUser('id') userId?: string
  ): Promise<TimelineEventsResponseDto> {
    try {
      this.logger.log(`Getting timeline events for post ${postId} by user ${userId}`);
      
      const events = await this.timelineService.getTimelineEvents(
        postId, 
        limit ? Math.min(limit, 100) : 50
      );

      this.logger.log(`Found ${events.length} timeline events for post ${postId}`);
      
      return {
        events: events.map(event => ({
          id: event.id,
          postId: event.postId,
          userId: event.userId,
          eventType: event.eventType,
          title: event.title,
          description: event.description,
          metadata: event.metadata,
          createdAt: event.createdAt,
        })),
        total: events.length,
        postId,
      };
    } catch (error) {
      this.logger.error(`Failed to get timeline events for post ${postId}:`, error);
      throw new HttpException(
        '타임라인 이벤트를 조회하는 중 오류가 발생했습니다.',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('stream')
  @ApiOperation({ summary: '포스트의 타임라인 이벤트 실시간 스트리밍 (SSE)' })
  @ApiResponse({ 
    status: 200, 
    description: 'Server-Sent Events 스트림이 성공적으로 시작되었습니다.',
    headers: {
      'Content-Type': { description: 'text/event-stream' },
      'Cache-Control': { description: 'no-cache' },
      'Connection': { description: 'keep-alive' }
    }
  })
  @ApiQuery({ 
    name: 'lastEventId', 
    required: false, 
    type: String, 
    description: '마지막으로 받은 이벤트 ID (재연결 시 사용)' 
  })
  async streamTimelineEvents(
    @Param('postId') postId: string,
    @Res() res: Response,
    @Req() req: Request,
    @Query('lastEventId') lastEventId?: string,
    @CurrentUser('id') userId?: string
  ): Promise<void> {
    try {
      this.logger.log(`Starting SSE stream for post ${postId} by user ${userId}`);

      // SSE 헤더 설정
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');

      // 연결 ID 생성
      const connectionId = `${postId}-${userId}-${Date.now()}`;

      // SSE 연결 등록
      this.timelineService.registerSSEConnection(connectionId, postId, res, lastEventId);

      // 클라이언트 연결 해제 감지
      req.on('close', () => {
        this.logger.log(`SSE connection closed for post ${postId}`);
        this.timelineService.unregisterSSEConnection(connectionId);
      });

      req.on('error', (error) => {
        this.logger.error(`SSE connection error for post ${postId}:`, error);
        this.timelineService.unregisterSSEConnection(connectionId);
      });

      // 초기 연결 확인 메시지 전송
      res.write(`: SSE connection established for post ${postId}\n\n`);

      // 하트비트 시작 (한 번만)
      if (this.timelineService.getConnectionStats().total === 1) {
        this.timelineService.startHeartbeat();
      }

    } catch (error) {
      this.logger.error(`Failed to start SSE stream for post ${postId}:`, error);
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        message: 'SSE 스트림을 시작하는 중 오류가 발생했습니다.',
        error: error.message
      });
    }
  }

  @Get('stats')
  @ApiOperation({ summary: 'SSE 연결 상태 조회' })
  @ApiResponse({ 
    status: 200, 
    description: 'SSE 연결 상태를 성공적으로 조회했습니다.',
    schema: {
      type: 'object',
      properties: {
        total: { type: 'number' },
        byPost: { 
          type: 'object',
          additionalProperties: { type: 'number' }
        }
      }
    }
  })
  getConnectionStats(): SSEConnectionStatsDto {
    return this.timelineService.getConnectionStats();
  }
}