import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PostRepository, PostTimelineEventRepository, WorkspaceMemberRepository } from '../../shared/database/repositories';
import { TransactionUtil } from '../../shared/database/utils/transaction.util';
import { Post, PostStatus, PostTimelineEvent, PostEventType, WorkspaceMember } from '../../shared/types';
import { CreatePostDto, UpdatePostDto, PostResponseDto, PostListQueryDto, UpdatePostStatusDto } from './dto';
import { PostStatsDto, RecentPostDto } from './dto/post-stats.dto';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { contentStatusEnum } from '../../shared/database/schema/content';

type ContentStatus = typeof contentStatusEnum.enumValues[number];

@Injectable()
export class PostsService {
  constructor(
    private readonly postRepository: PostRepository,
    private readonly postTimelineEventRepository: PostTimelineEventRepository,
    private readonly workspaceMemberRepository: WorkspaceMemberRepository,
    private readonly transactionUtil: TransactionUtil,
    private readonly workspacesService: WorkspacesService,
  ) {}

  async createPost(createPostDto: CreatePostDto, userId: string): Promise<PostResponseDto> {
    console.log('=== PostsService.createPost 시작 ===');
    console.log('createPostDto:', JSON.stringify(createPostDto, null, 2));
    console.log('userId:', userId);
    
    try {
      // 워크스페이스 멤버십 확인
      const workspaceId = createPostDto.workspaceId;
      console.log('워크스페이스 멤버십 확인 시작 - workspaceId:', workspaceId);
    
      const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
        workspaceId,
        userId
      );
      console.log('워크스페이스 멤버십 조회 결과:', membershipData);

      if (!membershipData || !membershipData.isActive) {
        console.log('워크스페이스 멤버십 없음 또는 비활성 상태');
        throw new ForbiddenException('워크스페이스에 대한 접근 권한이 없습니다.');
      }

    // 도메인 엔티티로 변환
    const membership = new WorkspaceMember(
      membershipData.id,
      membershipData.workspaceId,
      membershipData.userId,
      membershipData.role as any,
      membershipData.isActive,
      membershipData.joinedAt,
      membershipData.createdAt,
      membershipData.updatedAt
    );

    // 게시물 생성 권한 확인 (Editor 이상)
    if (!membership.canEditContent()) {
      throw new ForbiddenException('게시물을 생성할 권한이 없습니다.');
    }

    console.log('Starting createPost transaction...');
    return await this.transactionUtil.execute(async (tx) => {
      console.log('Inside transaction, creating Post entity...');
      
      // 게시물 생성
      const post = Post.create(
        createPostDto.title,
        createPostDto.content || null,
        workspaceId,
        userId,
        createPostDto.channelIds?.[0] || null, // 첫 번째 채널 ID 사용
        this.processKeywords(createPostDto.keywords),
        createPostDto.scheduledAt ? new Date(createPostDto.scheduledAt) : null,
        null, // metadata는 제거됨
        createPostDto.topic || null,
        createPostDto.excerpt || null,
        createPostDto.isPublic || false,
        createPostDto.allowComments ?? true,
        createPostDto.notifyFollowers || false,
        this.processTags(createPostDto.tags)
      );

      console.log('Post entity created, calling repository.create...');
      
      // Post 엔티티를 데이터베이스 저장용 데이터로 변환
      const postData = {
        id: post.id,
        title: createPostDto.title,
        content: createPostDto.content || null,
        workspaceId: workspaceId,
        authorId: userId,
        channelId: createPostDto.channelIds?.[0] || null,
        topic: createPostDto.topic || null,
        excerpt: createPostDto.excerpt || null,
        keywords: this.processKeywords(createPostDto.keywords),
        tags: this.processTags(createPostDto.tags),
        status: 'ideate' as const,
        isPublic: createPostDto.isPublic || false,
        isPublished: false,
        allowComments: createPostDto.allowComments ?? true,
        notifyFollowers: createPostDto.notifyFollowers || false,
        scheduledAt: createPostDto.scheduledAt ? new Date(createPostDto.scheduledAt) : null,
        publishedAt: null,
        externalId: null,
        externalUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      console.log('Post data to save:', JSON.stringify(postData, null, 2));
      const createdPost = await this.postRepository.create(postData);
      console.log('Post created in database:', createdPost.id);

      // 생성 이벤트 기록
      console.log('Creating timeline event...');
      const createdEvent = PostTimelineEvent.createCreatedEvent(
        createdPost.id,
        userId,
        createdPost.title,  // getTitle() 대신 직접 속성 접근
        createdPost.workspaceId  // getWorkspaceId() 대신 직접 속성 접근
      );

      await this.postTimelineEventRepository.create(createdEvent.toDrizzle());
      console.log('Timeline event created');

      console.log('Mapping to response DTO...');
      const responseDto = this.mapToResponseDto(createdPost);
      console.log('Response DTO created successfully');
      
      return responseDto;
    });
    
    } catch (error) {
      console.log('=== PostsService.createPost 에러 발생 ===');
      console.log('에러 타입:', typeof error);
      console.log('에러 생성자:', error?.constructor?.name);
      console.log('에러 메시지:', error?.message);
      console.log('에러 스택:', error?.stack);
      console.log('에러 전체:', error);
      console.log('=== PostsService.createPost 에러 종료 ===');
      throw error;
    }
  }

  async findAllPosts(query: PostListQueryDto, userId: string): Promise<{
    posts: PostResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { page = 1, limit = 20, workspaceId, sort = 'createdAt:desc', search, ...filters } = query;
    const offset = (page - 1) * limit;

    // 워크스페이스 멤버십 확인
    if (workspaceId) {
      const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
        workspaceId,
        userId
      );

      if (!membershipData || !membershipData.isActive) {
        throw new ForbiddenException('워크스페이스에 대한 접근 권한이 없습니다.');
      }
    }

    // sort 파라미터 파싱
    const [sortBy, sortOrder] = sort.split(':');
    const sortOptions = {
      sortBy: sortBy as 'createdAt' | 'updatedAt' | 'title' | 'publishedAt',
      sortOrder: (sortOrder || 'desc') as 'asc' | 'desc'
    };

    // 검색 필터 추가
    const enhancedFilters = {
      ...filters,
      ...(search && { search }),
      ...sortOptions
    };

    const [postsData, total] = await Promise.all([
      this.postRepository.findWithFilters(enhancedFilters, offset, limit),
      this.postRepository.countWithFilters(enhancedFilters),
    ]);

    // Drizzle ORM 결과를 도메인 엔티티로 변환
    const posts = postsData.map(postData => this.mapDrizzleToPost(postData));

    return {
      posts: posts.map(post => this.mapToResponseDto(post)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findPostById(id: string, userId: string): Promise<PostResponseDto> {
    const postData = await this.postRepository.findById(id);

    if (!postData) {
      throw new NotFoundException('게시물을 찾을 수 없습니다.');
    }

    // Drizzle ORM 결과를 도메인 엔티티로 변환
    const post = this.mapDrizzleToPost(postData);

    // 워크스페이스 멤버십 확인
    const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
      post.getWorkspaceId(),
      userId
    );

    if (!membershipData || !membershipData.isActive) {
      throw new ForbiddenException('워크스페이스에 대한 접근 권한이 없습니다.');
    }

    return this.mapToResponseDto(post);
  }

  async updatePost(id: string, updatePostDto: UpdatePostDto, userId: string): Promise<PostResponseDto> {
    const existingPostData = await this.postRepository.findById(id);

    if (!existingPostData) {
      throw new NotFoundException('게시물을 찾을 수 없습니다.');
    }

    // Drizzle ORM 결과를 도메인 엔티티로 변환
    const existingPost = this.mapDrizzleToPost(existingPostData);

    // 워크스페이스 멤버십 확인
    const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
      existingPost.getWorkspaceId(),
      userId
    );

    if (!membershipData || !membershipData.isActive) {
      throw new ForbiddenException('워크스페이스에 대한 접근 권한이 없습니다.');
    }

    // 도메인 엔티티로 변환
    const membership = new WorkspaceMember(
      membershipData.id,
      membershipData.workspaceId,
      membershipData.userId,
      membershipData.role as any,
      membershipData.isActive,
      membershipData.joinedAt,
      membershipData.createdAt,
      membershipData.updatedAt
    );

    // 수정 권한 확인 (작성자이거나 Editor 이상)
    if (existingPost.getUserId() !== userId && !membership.canEditContent()) {
      throw new ForbiddenException('게시물을 수정할 권한이 없습니다.');
    }

    // 수정 가능한 상태인지 확인
    if (!existingPost.canBeEdited()) {
      throw new BadRequestException('현재 상태에서는 게시물을 수정할 수 없습니다.');
    }

    return await this.transactionUtil.execute(async (tx) => {
      let updatedPost = existingPost;
      const updatedFields: string[] = [];

      // 제목 업데이트
      if (updatePostDto.title && updatePostDto.title !== existingPost.getTitle()) {
        updatedPost = updatedPost.updateTitle(updatePostDto.title);
        updatedFields.push('title');
      }

      // 내용 업데이트
      if (updatePostDto.content !== undefined && updatePostDto.content !== existingPost.getContent()) {
        updatedPost = updatedPost.updateContent(updatePostDto.content);
        updatedFields.push('content');
      }

      // 키워드 업데이트
      if (updatePostDto.keywords !== undefined) {
        const keywordsArray = this.processKeywords(updatePostDto.keywords);
        if (JSON.stringify(keywordsArray) !== JSON.stringify(existingPost.getKeywords())) {
          updatedPost = updatedPost.updateKeywords(keywordsArray);
          updatedFields.push('keywords');
        }
      }

      // 채널 업데이트 (channelIds 배열의 첫 번째 요소 사용)
      if (updatePostDto.channelIds && updatePostDto.channelIds.length > 0) {
        const newChannelId = updatePostDto.channelIds[0];
        if (newChannelId !== existingPost.getChannelId()) {
          updatedPost = updatedPost.updateChannel(newChannelId);
          updatedFields.push('channelId');
        }
      }

      // 예약 시간 업데이트
      if (updatePostDto.scheduledAt !== undefined) {
        const scheduledAt = updatePostDto.scheduledAt ? new Date(updatePostDto.scheduledAt) : null;
        if (scheduledAt?.getTime() !== existingPost.getScheduledAt()?.getTime()) {
          updatedPost = updatedPost.updateScheduledAt(scheduledAt);
          updatedFields.push('scheduledAt');
        }
      }

      // 메타데이터 업데이트 (metadata 필드가 제거되었으므로 주석 처리)
      // if (updatePostDto.metadata !== undefined && JSON.stringify(updatePostDto.metadata) !== JSON.stringify(existingPost.getMetadata())) {
      //   updatedPost = updatedPost.updateMetadata(updatePostDto.metadata);
      //   updatedFields.push('metadata');
      // }

      // 상태 업데이트
      if (updatePostDto.status && updatePostDto.status !== existingPost.getStatus()) {
        updatedPost = updatedPost.updateStatus(updatePostDto.status);
        updatedFields.push('status');
      }

      // 변경사항이 있는 경우에만 업데이트
      if (updatedFields.length > 0) {
        // 도메인 엔티티를 Drizzle ORM 형식으로 변환하여 저장
        const postData = {
          id: updatedPost.id,
          title: updatedPost.getTitle(),
          content: updatedPost.getContent(),
          workspaceId: updatedPost.getWorkspaceId(),
          userId: updatedPost.getUserId(),
          channelId: updatedPost.getChannelId(),
          status: updatedPost.getStatus(),
          keywords: updatedPost.getKeywords(),
          externalId: updatedPost.getExternalId(),
          scheduledAt: updatedPost.getScheduledAt(),
          publishedAt: updatedPost.getPublishedAt(),
          metadata: updatedPost.getMetadata(),
          updatedAt: updatedPost.updatedAt,
        };

        const savedPostData = await this.postRepository.update(id, postData);
        const savedPost = this.mapDrizzleToPost(savedPostData);

        // 업데이트 이벤트 기록
        const updateEvent = PostTimelineEvent.createUpdateEvent(
          savedPost.id,
          savedPost.getUserId(),
          updatedFields,
          `Post updated: ${updatedFields.join(', ')}`
        );

        await this.postTimelineEventRepository.create(updateEvent);

        return this.mapToResponseDto(savedPost);
      }

      return this.mapToResponseDto(existingPost);
    });
  }

  async updatePostStatus(id: string, updateStatusDto: UpdatePostStatusDto, userId: string): Promise<PostResponseDto> {
    const existingPostData = await this.postRepository.findById(id);

    if (!existingPostData) {
      throw new NotFoundException('게시물을 찾을 수 없습니다.');
    }

    // Drizzle ORM 결과를 도메인 엔티티로 변환
    const existingPost = this.mapDrizzleToPost(existingPostData);

    // 워크스페이스 멤버십 확인
    const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
      existingPost.getWorkspaceId(),
      userId
    );

    if (!membershipData || !membershipData.isActive) {
      throw new ForbiddenException('워크스페이스에 대한 접근 권한이 없습니다.');
    }

    // 도메인 엔티티로 변환
    const membership = new WorkspaceMember(
      membershipData.id,
      membershipData.workspaceId,
      membershipData.userId,
      membershipData.role as any,
      membershipData.isActive,
      membershipData.joinedAt,
      membershipData.createdAt,
      membershipData.updatedAt
    );

    // 상태 변경 권한 확인 (작성자이거나 Editor 이상)
    if (existingPost.getUserId() !== userId && !membership.canEditContent()) {
      throw new ForbiddenException('게시물 상태를 변경할 권한이 없습니다.');
    }

    return await this.transactionUtil.execute(async (tx) => {
      const oldStatus = existingPost.getStatus();
      const newStatus = updateStatusDto.status;

      // 상태 전이 검증
      if (!existingPost.canTransitionTo(newStatus)) {
        throw new BadRequestException(
          `유효하지 않은 상태 전이입니다: ${oldStatus} → ${newStatus}`
        );
      }

      const updatedPost = existingPost.updateStatus(newStatus);
      
      // 도메인 엔티티를 Drizzle ORM 형식으로 변환하여 저장
      const postData = {
        id: updatedPost.id,
        title: updatedPost.getTitle(),
        content: updatedPost.getContent(),
        workspaceId: updatedPost.getWorkspaceId(),
        userId: updatedPost.getUserId(),
        channelId: updatedPost.getChannelId(),
        status: updatedPost.getStatus(),
        keywords: updatedPost.getKeywords(),
        externalId: updatedPost.getExternalId(),
        scheduledAt: updatedPost.getScheduledAt(),
        publishedAt: updatedPost.getPublishedAt(),
        metadata: updatedPost.getMetadata(),
        updatedAt: updatedPost.updatedAt,
      };

      const savedPostData = await this.postRepository.update(id, postData);
      const savedPost = this.mapDrizzleToPost(savedPostData);

      // 상태 변경 이벤트 기록
      const statusChangeEvent = PostTimelineEvent.createStatusChange(
        savedPost.id,
        userId,
        oldStatus,
        newStatus,
        updateStatusDto.reason || undefined
      );

      await this.postTimelineEventRepository.create(statusChangeEvent);

      return this.mapToResponseDto(savedPost);
    });
  }


  async getPostTimeline(postId: string, userId: string): Promise<any[]> {
    const postData = await this.postRepository.findById(postId);

    if (!postData) {
      throw new NotFoundException('게시물을 찾을 수 없습니다.');
    }

    // Drizzle ORM 결과를 도메인 엔티티로 변환
    const post = this.mapDrizzleToPost(postData);

    // 워크스페이스 멤버십 확인
    const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
      post.getWorkspaceId(),
      userId
    );

    if (!membershipData || !membershipData.isActive) {
      throw new ForbiddenException('워크스페이스에 대한 접근 권한이 없습니다.');
    }

    const eventsData = await this.postTimelineEventRepository.findByPostId(postId);

    return eventsData.map(eventData => ({
      id: eventData.id,
      postId: eventData.postId,
      eventType: eventData.type,
      description: eventData.description,
      metadata: eventData.metadata,
      createdAt: eventData.createdAt,
      updatedAt: eventData.createdAt,
    }));
  }

  private mapDrizzleToPost(postData: any): Post {
    return new Post(
      postData.id,
      postData.title,
      postData.content,
      postData.workspaceId,
      postData.authorId, // userId 대신 authorId 사용
      postData.channelId,
      postData.status as PostStatus,
      postData.keywords || [],
      postData.externalId,
      postData.scheduledAt,
      postData.publishedAt,
      postData.metadata,
      postData.topic || null,
      postData.excerpt || null,
      postData.isPublic || false,
      postData.allowComments ?? true,
      postData.notifyFollowers || false,
      postData.tags || [],
      postData.createdAt,
      postData.updatedAt
    );
  }

  private mapToResponseDto(post: Post): PostResponseDto {
    return {
      id: post.id,
      title: post.getTitle(),
      content: post.getContent(),
      topic: post.getTopic(),
      keywords: post.getKeywords(),
      excerpt: post.getExcerpt(),
      isPublic: post.getIsPublic(),
      allowComments: post.getAllowComments(),
      notifyFollowers: post.getNotifyFollowers(),
      scheduledAt: post.getScheduledAt(),
      channelId: post.getChannelId(),
      channelName: undefined as string | undefined, // TODO: 채널 이름 조회 로직 추가 필요
      workspaceId: post.getWorkspaceId(),
      authorId: post.getUserId(),
      status: post.getStatus(),
      publishedAt: post.getPublishedAt(),
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      metadata: {
        wordCount: post.getContent()?.split(' ').length || 0,
        readingTime: Math.ceil((post.getContent()?.split(' ').length || 0) / 200), // 분당 200단어 기준
        tags: post.getTags(),
        seoTitle: post.getTitle(), // 기본값으로 제목 사용
        seoDescription: post.getExcerpt() || undefined,
      },
      timeline: undefined, // TODO: 타임라인 조회 로직 추가 필요
    };
  }

  /**
   * 현재 사용자의 기본 워크스페이스 조회
   */
  async getCurrentWorkspace(userId: string) {
    return this.workspacesService.getCurrentWorkspace(userId);
  }

  /**
   * 키워드 데이터를 안전하게 처리하는 헬퍼 메서드
   */
  private processKeywords(keywords: any): string[] {
    if (!keywords) return [];
    
    // 빈 객체인 경우
    if (typeof keywords === 'object' && Object.keys(keywords).length === 0) {
      return [];
    }
    
    // 문자열인 경우 쉼표로 분리
    if (typeof keywords === 'string') {
      return keywords.split(',').map(k => k.trim()).filter(k => k.length > 0);
    }
    
    // 배열인 경우
    if (Array.isArray(keywords)) {
      return keywords.filter(k => typeof k === 'string' && k.trim().length > 0);
    }
    
    return [];
  }

  /**
   * 태그 데이터를 안전하게 처리하는 헬퍼 메서드
   */
  private processTags(tags: any): string[] {
    if (!tags) return [];
    
    // 빈 객체인 경우
    if (typeof tags === 'object' && Object.keys(tags).length === 0) {
      return [];
    }
    
    // 문자열인 경우 쉼표로 분리
    if (typeof tags === 'string') {
      return tags.split(',').map(t => t.trim()).filter(t => t.length > 0);
    }
    
    // 배열인 경우
    if (Array.isArray(tags)) {
      return tags.filter(t => typeof t === 'string' && t.trim().length > 0);
    }
    
    return [];
  }

  /**
   * 게시물 통계 정보를 조회합니다
   */
  async getPostStats(workspaceId: string): Promise<PostStatsDto> {
    const now = new Date();
    const startOfWeek = this.getStartOfWeek(now);
    const startOfMonth = this.getStartOfMonth(now);
    const startOfLastWeek = this.getStartOfWeek(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000));
    const startOfLastMonth = this.getStartOfMonth(new Date(now.getFullYear(), now.getMonth() - 1, 1));

    // 전체 통계
    const total = await this.postRepository.countByWorkspace(workspaceId);

    const published = await this.postRepository.countByWorkspaceAndStatus(workspaceId, 'published' as ContentStatus);
    const draft = await this.postRepository.countByWorkspaceAndStatus(workspaceId, 'ideate' as ContentStatus);
    const generating = await this.postRepository.countByWorkspaceAndStatus(workspaceId, 'generating' as ContentStatus);
    const failed = await this.postRepository.countByWorkspaceAndStatus(workspaceId, 'failed' as ContentStatus);
    const ready = await this.postRepository.countByWorkspaceAndStatus(workspaceId, 'ready' as ContentStatus);

    // 주간 통계
    const thisWeek = await this.postRepository.countByWorkspaceAndDateRange(workspaceId, startOfWeek, now);
    const lastWeek = await this.postRepository.countByWorkspaceAndDateRange(workspaceId, startOfLastWeek, startOfWeek);

    // 월간 통계
    const thisMonth = await this.postRepository.countByWorkspaceAndDateRange(workspaceId, startOfMonth, now);
    const lastMonth = await this.postRepository.countByWorkspaceAndDateRange(workspaceId, startOfLastMonth, startOfMonth);

    // 성장률 계산
    const weeklyGrowth = lastWeek > 0 ? ((thisWeek - lastWeek) / lastWeek) * 100 : 0;
    const monthlyGrowth = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0;

    // 최근 포스트 (최근 5개)
    const recentPosts = await this.postRepository.findRecentByWorkspace(workspaceId, 5);

    const recentPostsDto: RecentPostDto[] = recentPosts.map(post => ({
      id: post.id,
      title: post.title,
      status: post.status,
      channelId: post.channelId || '',
      createdAt: post.createdAt
    }));

    return {
      total,
      published,
      draft,
      generating,
      failed,
      ready,
      thisWeek,
      thisMonth,
      lastWeek,
      lastMonth,
      weeklyGrowth: Math.round(weeklyGrowth * 100) / 100,
      monthlyGrowth: Math.round(monthlyGrowth * 100) / 100,
      recentPosts: recentPostsDto
    };
  }

  private getStartOfWeek(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // 월요일 시작
    return new Date(d.setDate(diff));
  }

  private getStartOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  /**
   * 게시물 삭제
   */
  async deletePost(id: string, userId: string): Promise<void> {
    const postData = await this.postRepository.findById(id);

    if (!postData) {
      throw new NotFoundException('게시물을 찾을 수 없습니다.');
    }

    const post = this.mapDrizzleToPost(postData);

    // 워크스페이스 멤버십 확인
    const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
      post.getWorkspaceId(),
      userId
    );

    if (!membershipData || !membershipData.isActive) {
      throw new ForbiddenException('워크스페이스에 대한 접근 권한이 없습니다.');
    }

    // 게시물 삭제
    await this.postRepository.delete(id);
  }

  /**
   * 게시물 재시도 (실패한 게시물을 다시 생성 상태로 변경)
   */
  async retryPost(id: string, userId: string): Promise<{ id: string; status: string; message: string }> {
    const postData = await this.postRepository.findById(id);

    if (!postData) {
      throw new NotFoundException('게시물을 찾을 수 없습니다.');
    }

    const post = this.mapDrizzleToPost(postData);

    // 워크스페이스 멤버십 확인
    const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
      post.getWorkspaceId(),
      userId
    );

    if (!membershipData || !membershipData.isActive) {
      throw new ForbiddenException('워크스페이스에 대한 접근 권한이 없습니다.');
    }

    // 실패한 게시물만 재시도 가능
    if (post.getStatus() !== PostStatus.FAILED) {
      throw new BadRequestException('실패한 게시물만 재시도할 수 있습니다.');
    }

    // 상태를 generating으로 변경
    const updatedPostData = {
      ...postData,
      status: 'generating' as ContentStatus,
      updatedAt: new Date(),
    };

    await this.postRepository.update(id, updatedPostData);

    // 재시도 이벤트 기록
    const retryEvent = PostTimelineEvent.createStatusChange(
      id,
      PostStatus.FAILED,
      PostStatus.GENERATING,
      '포스트 생성이 다시 시작되었습니다'
    );

    await this.postTimelineEventRepository.create(retryEvent);

    return {
      id,
      status: 'generating',
      message: '포스트 생성이 다시 시작되었습니다'
    };
  }
}
