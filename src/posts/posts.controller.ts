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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PostsService } from './posts.service';
import { CreatePostDto, UpdatePostDto, PostResponseDto, PostListQueryDto, UpdatePostStatusDto } from '../application/posts/dto';
import { JwtAuthGuard } from '../infrastructure/auth/auth.guard';
import { CurrentUser } from '../infrastructure/auth/current-user.decorator';
import { RequireWorkspaceView, RequireWorkspaceEdit } from '../infrastructure/auth/decorators/workspace-permissions.decorator';

@ApiTags('posts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @ApiOperation({ summary: '게시물 생성' })
  @ApiResponse({
    status: 201,
    description: '게시물이 성공적으로 생성되었습니다.',
    type: PostResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: '워크스페이스 접근 권한이 없습니다.',
  })
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createPostDto: CreatePostDto,
    @CurrentUser('id') userId: string,
  ): Promise<PostResponseDto> {
    return this.postsService.createPost(createPostDto, userId);
  }

  @Get()
  @ApiOperation({ summary: '게시물 목록 조회' })
  @ApiResponse({
    status: 200,
    description: '게시물 목록이 성공적으로 조회되었습니다.',
    schema: {
      type: 'object',
      properties: {
        posts: {
          type: 'array',
          items: { $ref: '#/components/schemas/PostResponseDto' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
        totalPages: { type: 'number' },
      },
    },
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

  @Get(':id')
  @ApiOperation({ summary: '게시물 상세 조회' })
  @ApiResponse({
    status: 200,
    description: '게시물이 성공적으로 조회되었습니다.',
    type: PostResponseDto,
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

  @Patch(':id')
  @ApiOperation({ summary: '게시물 수정' })
  @ApiResponse({
    status: 200,
    description: '게시물이 성공적으로 수정되었습니다.',
    type: PostResponseDto,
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
    type: PostResponseDto,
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
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          postId: { type: 'string' },
          eventType: { type: 'string' },
          description: { type: 'string' },
          metadata: { type: 'object' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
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
}
