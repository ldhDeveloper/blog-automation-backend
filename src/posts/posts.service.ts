import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PostRepository, PostTimelineEventRepository, WorkspaceMemberRepository } from '../infrastructure/database/repositories';
import { TransactionUtil } from '../infrastructure/database/utils/transaction.util';
import { Post, PostStatus, PostTimelineEvent, PostEventType, WorkspaceMember } from '../domain/entities';
import { CreatePostDto, UpdatePostDto, PostResponseDto, PostListQueryDto, UpdatePostStatusDto } from '../application/posts/dto';

@Injectable()
export class PostsService {
  constructor(
    private readonly postRepository: PostRepository,
    private readonly postTimelineEventRepository: PostTimelineEventRepository,
    private readonly workspaceMemberRepository: WorkspaceMemberRepository,
    private readonly transactionUtil: TransactionUtil,
  ) {}

  async createPost(createPostDto: CreatePostDto, userId: string): Promise<PostResponseDto> {
    // 워크스페이스 멤버십 확인
    const membershipData = await this.workspaceMemberRepository.findByWorkspaceAndUser(
      createPostDto.workspaceId,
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

    // 게시물 생성 권한 확인 (Editor 이상)
    if (!membership.canEditContent()) {
      throw new ForbiddenException('게시물을 생성할 권한이 없습니다.');
    }

    return await this.transactionUtil.execute(async (tx) => {
      // 게시물 생성
      const post = Post.create(
        createPostDto.title,
        createPostDto.content || null,
        createPostDto.workspaceId,
        userId,
        createPostDto.channelId || null,
        createPostDto.keywords || [],
        createPostDto.scheduledAt ? new Date(createPostDto.scheduledAt) : null,
        createPostDto.metadata || null
      );

      const createdPost = await this.postRepository.create(post);

      // 생성 이벤트 기록
      const createdEvent = PostTimelineEvent.createCreatedEvent(
        createdPost.id,
        userId,
        createdPost.getTitle(),
        createdPost.getWorkspaceId()
      );

      await this.postTimelineEventRepository.create(createdEvent);

      return this.mapToResponseDto(createdPost);
    });
  }

  async findAllPosts(query: PostListQueryDto, userId: string): Promise<{
    posts: PostResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { page = 1, limit = 20, workspaceId, ...filters } = query;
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

    const [postsData, total] = await Promise.all([
      this.postRepository.findWithFilters(filters, offset, limit),
      this.postRepository.countWithFilters(filters),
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
      if (updatePostDto.keywords && JSON.stringify(updatePostDto.keywords) !== JSON.stringify(existingPost.getKeywords())) {
        updatedPost = updatedPost.updateKeywords(updatePostDto.keywords);
        updatedFields.push('keywords');
      }

      // 채널 업데이트
      if (updatePostDto.channelId !== undefined && updatePostDto.channelId !== existingPost.getChannelId()) {
        updatedPost = updatedPost.updateChannel(updatePostDto.channelId);
        updatedFields.push('channelId');
      }

      // 예약 시간 업데이트
      if (updatePostDto.scheduledAt !== undefined) {
        const scheduledAt = updatePostDto.scheduledAt ? new Date(updatePostDto.scheduledAt) : null;
        if (scheduledAt?.getTime() !== existingPost.getScheduledAt()?.getTime()) {
          updatedPost = updatedPost.updateScheduledAt(scheduledAt);
          updatedFields.push('scheduledAt');
        }
      }

      // 메타데이터 업데이트
      if (updatePostDto.metadata !== undefined && JSON.stringify(updatePostDto.metadata) !== JSON.stringify(existingPost.getMetadata())) {
        updatedPost = updatedPost.updateMetadata(updatePostDto.metadata);
        updatedFields.push('metadata');
      }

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

  async deletePost(id: string, userId: string): Promise<void> {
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

    // 삭제 권한 확인 (작성자이거나 Editor 이상)
    if (existingPost.getUserId() !== userId && !membership.canEditContent()) {
      throw new ForbiddenException('게시물을 삭제할 권한이 없습니다.');
    }

    // 삭제 가능한 상태인지 확인
    if (!existingPost.canBeDeleted()) {
      throw new BadRequestException('현재 상태에서는 게시물을 삭제할 수 없습니다.');
    }

    await this.transactionUtil.execute(async (tx) => {
      // 삭제 이벤트 기록
      const deleteEvent = PostTimelineEvent.createDeletedEvent(
        existingPost.id,
        existingPost.getTitle(),
        'User requested deletion'
      );

      await this.postTimelineEventRepository.create(deleteEvent);

      // 게시물 삭제
      await this.postRepository.delete(id);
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
      postData.userId,
      postData.channelId,
      postData.status as PostStatus,
      postData.keywords || [],
      postData.externalId,
      postData.scheduledAt,
      postData.publishedAt,
      postData.metadata,
      postData.createdAt,
      postData.updatedAt
    );
  }

  private mapToResponseDto(post: Post): PostResponseDto {
    return {
      id: post.id,
      title: post.getTitle(),
      content: post.getContent(),
      workspaceId: post.getWorkspaceId(),
      userId: post.getUserId(),
      channelId: post.getChannelId(),
      status: post.getStatus(),
      keywords: post.getKeywords(),
      externalId: post.getExternalId(),
      scheduledAt: post.getScheduledAt(),
      publishedAt: post.getPublishedAt(),
      metadata: post.getMetadata(),
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }
}
