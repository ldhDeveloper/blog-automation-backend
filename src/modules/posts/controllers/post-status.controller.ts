import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ValidationPipe,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/guards/auth.guard';
import { CurrentUser } from '../../../shared/guards/current-user.decorator';
import { RequireWorkspaceView, RequireWorkspaceEdit } from '../../../shared/decorators/workspace-permissions.decorator';
import { PostStatusService } from '../services/post-status.service';
import {
  StatusTransitionDto,
  StatusTransitionResponseDto,
  StatusStatisticsDto,
  AvailableTransitionsDto,
} from '../dto/status-transition.dto';
import { PostResponseDto } from '../dto/post-response.dto';
import { PostStatus } from '../../../shared/types';

@ApiTags('게시물 상태 관리')
@Controller('posts/status')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PostStatusController {
  constructor(private readonly postStatusService: PostStatusService) {}

  @Post(':id/transition')
  @RequireWorkspaceEdit('content')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '게시물 상태 전이 실행' })
  @ApiParam({
    name: 'id',
    description: '게시물 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: '상태 전이가 성공적으로 실행되었습니다.',
    type: StatusTransitionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: '유효하지 않은 상태 전이입니다.',
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  async transitionStatus(
    @Param('id') id: string,
    @Body() transitionDto: StatusTransitionDto,
    @CurrentUser('id') userId: string,
  ): Promise<StatusTransitionResponseDto> {
    const post = await this.postStatusService.executeStatusTransition(
      id,
      transitionDto.status,
      transitionDto.reason,
    );

    return {
      id: post.id,
      previousStatus: post.getStatus(), // 실제로는 이전 상태를 추적해야 함
      newStatus: post.getStatus(),
      reason: transitionDto.reason,
      metadata: transitionDto.metadata,
      transitionedAt: new Date(),
    };
  }

  @Get('statistics')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '게시물 상태별 통계 조회' })
  @ApiQuery({
    name: 'workspaceId',
    description: '워크스페이스 ID',
    required: true,
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: '상태별 통계가 성공적으로 조회되었습니다.',
    type: StatusStatisticsDto,
  })
  async getStatusStatistics(
    @Query('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
  ): Promise<StatusStatisticsDto> {
    const statusCounts = await this.postStatusService.getStatusStatistics(workspaceId);
    const total = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);

    return {
      statusCounts,
      total,
      workspaceId,
    };
  }

  @Get('transitions/available')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '현재 상태에서 전이 가능한 상태 목록 조회' })
  @ApiQuery({
    name: 'currentStatus',
    description: '현재 상태',
    enum: PostStatus,
    required: true,
    example: PostStatus.DRAFT,
  })
  @ApiResponse({
    status: 200,
    description: '전이 가능한 상태 목록이 성공적으로 조회되었습니다.',
    type: AvailableTransitionsDto,
  })
  async getAvailableTransitions(
    @Query('currentStatus') currentStatus: PostStatus,
    @CurrentUser('id') userId: string,
  ): Promise<AvailableTransitionsDto> {
    const availableTransitions = this.postStatusService.getAvailableTransitions(currentStatus);
    
    const transitionRules: Record<string, string> = {
      [PostStatus.IMAGE]: '이미지 작업을 위해 내용이 필요합니다.',
      [PostStatus.SEO]: 'SEO 작업을 위해 제목이 필요합니다.',
      [PostStatus.PUBLISH]: '발행 준비를 위해 SEO 작업이 완료되어야 합니다.',
      [PostStatus.PUBLISHED]: '게시하려면 제목과 내용이 필요합니다.',
      [PostStatus.FAILED]: '작업 실패 시 사용됩니다.',
      [PostStatus.DRAFT]: '초안으로 되돌아갑니다.',
      [PostStatus.IDEATE]: '아이디어 단계로 되돌아갑니다.',
    };

    return {
      currentStatus,
      availableTransitions,
      transitionRules: availableTransitions.reduce((rules, status) => {
        if (transitionRules[status]) {
          rules[status] = transitionRules[status];
        }
        return rules;
      }, {} as Record<string, string>),
    };
  }
  @Get('by-status')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '상태별 게시물 목록 조회' })
  @ApiQuery({
    name: 'workspaceId',
    description: '워크스페이스 ID',
    required: true,
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'status',
    description: '조회할 상태 (없으면 전체 조회)',
    required: false,
    example: 'draft',
  })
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
    description: '상태별 게시물 목록이 성공적으로 조회되었습니다.',
    type: [PostResponseDto],
  })
  async getPostsByStatus(
    @Query('workspaceId') workspaceId: string,
    @Query('status') status?: string,
    @Query('limit') limit: number = 20,
    @Query('offset') offset: number = 0,
  ): Promise<PostResponseDto[]> {
    // status가 제공된 경우 유효성 검사
    let postStatus: PostStatus | undefined;
    if (status) {
      const validStatuses = Object.values(PostStatus);
      if (validStatuses.includes(status as PostStatus)) {
        postStatus = status as PostStatus;
      } else {
        // 유효하지 않은 status인 경우 전체 조회
        postStatus = undefined;
      }
    }

    const posts = await this.postStatusService.getPostsByStatus(
      workspaceId,
      postStatus,
      limit,
      offset,
    );

    return posts.map(post => ({
      id: post.id,
      title: post.getTitle(),
      content: post.getContent(),
      workspaceId: post.getWorkspaceId(),
      authorId: post.getUserId(), // userId를 authorId로 매핑
      channelId: post.getChannelId(),
      status: post.getStatus(),
      keywords: post.getKeywords(),
      externalId: post.getExternalId(),
      scheduledAt: post.getScheduledAt(),
      publishedAt: post.getPublishedAt(),
      metadata: post.getMetadata() ? {
        wordCount: post.getContent()?.split(' ').length || 0,
        readingTime: Math.ceil((post.getContent()?.split(' ').length || 0) / 200),
        tags: post.getTags?.() || [],
        seoTitle: post.getTitle(),
        seoDescription: post.getExcerpt?.() || undefined,
      } : undefined,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      // PostResponseDto에 필요한 추가 필드들
      topic: post.getTopic?.() || null,
      excerpt: post.getExcerpt?.() || null,
      isPublic: post.getIsPublic?.() || false,
      allowComments: post.getAllowComments?.() || true,
      notifyFollowers: post.getNotifyFollowers?.() || false,
      tags: post.getTags?.() || [],
    }));
  }

  @Get(':id/transitions/history')
  @RequireWorkspaceView('content')
  @ApiOperation({ summary: '게시물 상태 전이 히스토리 조회' })
  @ApiParam({
    name: 'id',
    description: '게시물 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: '상태 전이 히스토리가 성공적으로 조회되었습니다.',
  })
  async getStatusTransitionHistory(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<any[]> {
    return await this.postStatusService.getStatusTransitionHistory(id);
  }
}
