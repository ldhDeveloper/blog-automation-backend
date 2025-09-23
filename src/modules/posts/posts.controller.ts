import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PostsService } from './posts.service';
import { CreatePostDto, UpdatePostDto, PostResponseDto, PostListQueryDto, UpdatePostStatusDto } from './dto';
import { PostStatsDto } from './dto/post-stats.dto';
import { SupabaseJwtGuard } from '../../shared/guards/supabase-jwt.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { RequireWorkspaceView, RequireWorkspaceEdit } from '../../shared/decorators/workspace-permissions.decorator';
import { ApiResponseDto } from '../../shared/dto/api-response.dto';
import { DebugBodyPipe } from '../../shared/pipes/debug-body.pipe';

@ApiTags('posts')
@ApiBearerAuth()
@UseGuards(SupabaseJwtGuard)
@Controller('posts')
export class PostsController {
  private readonly logger = new Logger(PostsController.name);

  constructor(private readonly postsService: PostsService) {}

  @Post()
  @ApiOperation({ summary: '게시물 생성' })
  @ApiResponse({
    status: 201,
    description: '게시물이 성공적으로 생성되었습니다.',
    type: ApiResponseDto<PostResponseDto>,
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body(DebugBodyPipe) createPostDto: CreatePostDto,
    @CurrentUser('id') userId: string,
    @Req() req: any,
  ): Promise<PostResponseDto> {
    this.logger.log('=== POST /posts 요청 정보 ===');
    this.logger.log(`요청 URL: ${req.url}`);
    this.logger.log(`요청 메서드: ${req.method}`);
    this.logger.log(`Content-Type: ${req.headers['content-type']}`);
    this.logger.log(`Authorization: ${req.headers.authorization ? '있음' : '없음'}`);
    this.logger.log(`Raw Body: ${JSON.stringify(req.body, null, 2)}`);
    this.logger.log(`Raw Body 타입: ${typeof req.body}`);
    this.logger.log(`Raw Body 키들: ${Object.keys(req.body || {})}`);
    this.logger.log(`createPostDto: ${JSON.stringify(createPostDto, null, 2)}`);
    this.logger.log(`createPostDto 타입: ${typeof createPostDto}`);
    this.logger.log(`createPostDto 키들: ${Object.keys(createPostDto)}`);
    this.logger.log(`workspaceId: ${createPostDto.workspaceId}`);
    this.logger.log(`workspaceId 타입: ${typeof createPostDto.workspaceId}`);
    this.logger.log(`userId: ${userId}`);
    this.logger.log(`userId 타입: ${typeof userId}`);
    this.logger.log('================================');
    
    // workspaceId가 없으면 현재 사용자의 기본 워크스페이스 사용
    if (!createPostDto.workspaceId) {
      this.logger.log('workspaceId가 없습니다. 현재 사용자의 기본 워크스페이스를 조회합니다.');
      try {
        const currentWorkspace = await this.postsService.getCurrentWorkspace(userId);
        createPostDto.workspaceId = currentWorkspace.id;
        this.logger.log(`기본 워크스페이스 설정: ${createPostDto.workspaceId}`);
      } catch (error) {
        this.logger.error('기본 워크스페이스 조회 실패:', error);
        throw new BadRequestException('워크스페이스를 찾을 수 없습니다. workspaceId를 제공하거나 워크스페이스를 생성해주세요.');
      }
    }
    
    return this.postsService.createPost(createPostDto, userId);
  }

  @Get()
  @ApiOperation({ summary: '게시물 목록 조회' })
  @ApiResponse({
    status: 200,
    description: '게시물 목록이 성공적으로 조회되었습니다.',
    type: ApiResponseDto<{
      posts: PostResponseDto[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>,
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @RequireWorkspaceView('content')
  async findAll(
    @Query() query: PostListQueryDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService.findAllPosts(query, userId);
  }

  @Get('stats')
  @ApiOperation({ summary: '게시물 통계 조회' })
  @ApiResponse({
    status: 200,
    description: '게시물 통계가 성공적으로 조회되었습니다.',
    type: ApiResponseDto<PostStatsDto>,
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @RequireWorkspaceView('content')
  async getPostStats(
    @CurrentUser('id') userId: string,
  ): Promise<PostStatsDto> {
    const workspace = await this.postsService.getCurrentWorkspace(userId);
    return this.postsService.getPostStats(workspace.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '게시물 수정' })
  @ApiResponse({
    status: 200,
    description: '게시물이 성공적으로 수정되었습니다.',
    type: ApiResponseDto<PostResponseDto>,
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @ApiResponse({
    status: 400,
    description: '현재 상태에서는 게시물을 수정할 수 없습니다.',
  })
  @RequireWorkspaceEdit('content')
  async update(
    @Param('id') id: string,
    @Body() updatePostDto: UpdatePostDto,
    @CurrentUser('id') userId: string,
  ): Promise<PostResponseDto> {
    return this.postsService.updatePost(id, updatePostDto, userId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: '게시물 상태 변경' })
  @ApiResponse({
    status: 200,
    description: '게시물 상태가 성공적으로 변경되었습니다.',
    type: ApiResponseDto<PostResponseDto>,
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @ApiResponse({
    status: 400,
    description: '유효하지 않은 상태 전이입니다.',
  })
  @RequireWorkspaceEdit('content')
  async updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdatePostStatusDto,
    @CurrentUser('id') userId: string,
  ): Promise<PostResponseDto> {
    return this.postsService.updatePostStatus(id, updateStatusDto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: '게시물 삭제' })
  @ApiResponse({
    status: 200,
    description: '게시물이 성공적으로 삭제되었습니다.',
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @ApiResponse({
    status: 400,
    description: '현재 상태에서는 게시물을 삭제할 수 없습니다.',
  })
  @RequireWorkspaceEdit('content')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<void> {
    return this.postsService.deletePost(id, userId);
  }

  @Get(':id/timeline')
  @ApiOperation({ summary: '게시물 타임라인 조회' })
  @ApiResponse({
    status: 200,
    description: '게시물 타임라인이 성공적으로 조회되었습니다.',
    type: ApiResponseDto<Array<{
      id: string;
      postId: string;
      eventType: string;
      description: string;
      metadata: any;
      createdAt: string;
      updatedAt: string;
    }>>,
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @RequireWorkspaceView('content')
  async getTimeline(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService.getPostTimeline(id, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: '게시물 삭제' })
  @ApiResponse({
    status: 200,
    description: '게시물이 성공적으로 삭제되었습니다.',
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @RequireWorkspaceEdit('content')
  async deletePost(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<{ success: boolean; message: string }> {
    await this.postsService.deletePost(id, userId);
    return {
      success: true,
      message: '포스트가 성공적으로 삭제되었습니다'
    };
  }

  @Post(':id/retry')
  @ApiOperation({ summary: '게시물 재시도' })
  @ApiResponse({
    status: 200,
    description: '게시물 생성이 다시 시작되었습니다.',
    type: ApiResponseDto<{ id: string; status: string; message: string }>,
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @RequireWorkspaceEdit('content')
  async retryPost(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<{ id: string; status: string; message: string }> {
    return this.postsService.retryPost(id, userId);
  }

  // 동적 라우트는 구체적인 라우트들보다 뒤에 위치해야 함
  @Get(':id')
  @ApiOperation({ summary: '게시물 상세 조회' })
  @ApiResponse({
    status: 200,
    description: '게시물이 성공적으로 조회되었습니다.',
    type: ApiResponseDto<PostResponseDto>,
  })
  @ApiResponse({
    status: 404,
    description: '게시물을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @RequireWorkspaceView('content')
  async findOne(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<PostResponseDto> {
    return this.postsService.findPostById(id, userId);
  }
}
