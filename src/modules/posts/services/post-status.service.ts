import { Injectable, BadRequestException } from '@nestjs/common';
import { Post, PostStatus } from '../../../shared/types';
import { PostRepository } from '../../../shared/database/repositories';

@Injectable()
export class PostStatusService {
  constructor(private readonly postRepository: PostRepository) {}

  /**
   * 게시물 상태 전이 검증
   */
  validateStatusTransition(
    currentStatus: PostStatus,
    newStatus: PostStatus,
    postId?: string
  ): { valid: boolean; reason?: string } {
    // 동일한 상태로의 전이는 허용하지 않음
    if (currentStatus === newStatus) {
      return {
        valid: false,
        reason: '현재 상태와 동일한 상태로는 전이할 수 없습니다.'
      };
    }

    // 유효한 전이인지 확인
    const validTransitions: Record<PostStatus, PostStatus[]> = {
      [PostStatus.IDEATE]: [PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.DRAFT]: [PostStatus.IMAGE, PostStatus.SEO, PostStatus.FAILED],
      [PostStatus.IMAGE]: [PostStatus.SEO, PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.SEO]: [PostStatus.PUBLISH, PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.PUBLISH]: [PostStatus.PUBLISHED, PostStatus.FAILED],
      [PostStatus.PUBLISHED]: [PostStatus.FAILED],
      [PostStatus.FAILED]: [PostStatus.DRAFT, PostStatus.IDEATE],
      [PostStatus.GENERATING]: [PostStatus.READY, PostStatus.FAILED],
      [PostStatus.READY]: [PostStatus.PUBLISH, PostStatus.FAILED],
    };

    const allowedTransitions = validTransitions[currentStatus];
    if (!allowedTransitions || !allowedTransitions.includes(newStatus)) {
      return {
        valid: false,
        reason: `${currentStatus}에서 ${newStatus}로의 전이는 허용되지 않습니다.`
      };
    }

    return { valid: true };
  }

  /**
   * 게시물 상태 전이 실행
   */
  async executeStatusTransition(
    postId: string,
    newStatus: PostStatus,
    reason?: string
  ): Promise<Post> {
    const postData = await this.postRepository.findById(postId);
    if (!postData) {
      throw new BadRequestException('게시물을 찾을 수 없습니다.');
    }

    const post = this.mapDrizzleToPost(postData);
    const currentStatus = post.getStatus();

    // 상태 전이 검증
    const validation = this.validateStatusTransition(currentStatus, newStatus, postId);
    if (!validation.valid) {
      throw new BadRequestException(validation.reason);
    }

    // 상태 전이 실행
    const updatedPost = post.updateStatus(newStatus);
    const postDataToUpdate = this.mapPostToDrizzle(updatedPost);
    
    const savedPostData = await this.postRepository.update(postId, postDataToUpdate);
    return this.mapDrizzleToPost(savedPostData);
  }

  /**
   * 게시물 상태별 통계 조회
   */
  async getStatusStatistics(workspaceId: string): Promise<Record<PostStatus, number>> {
    const stats = await this.postRepository.getStatsByWorkspace(workspaceId);
    
    const statusCounts: Record<PostStatus, number> = {
      [PostStatus.IDEATE]: 0,
      [PostStatus.DRAFT]: 0,
      [PostStatus.IMAGE]: 0,
      [PostStatus.SEO]: 0,
      [PostStatus.PUBLISH]: 0,
      [PostStatus.PUBLISHED]: 0,
      [PostStatus.FAILED]: 0,
      [PostStatus.GENERATING]: 0,
      [PostStatus.READY]: 0,
    };

    // 통계 데이터 매핑 (실제 구현에서는 statusCounts를 반환하도록 수정 필요)
    // 현재는 기본값으로 설정
    statusCounts[PostStatus.DRAFT] = stats?.draft || 0;
    statusCounts[PostStatus.PUBLISHED] = stats?.published || 0;

    return statusCounts;
  }

  /**
   * 게시물 상태별 필터링
   */
  async getPostsByStatus(
    workspaceId: string,
    status?: PostStatus,
    limit: number = 20,
    offset: number = 0
  ): Promise<Post[]> {
    let postsData;
    
    if (status) {
      // 특정 상태의 게시물 조회
      const contentStatus = status as any;
      postsData = await this.postRepository.findByStatus(contentStatus);
    } else {
      // 전체 게시물 조회 (워크스페이스별)
      postsData = await this.postRepository.findByWorkspaceId(workspaceId, limit, offset);
    }
    
    return postsData.map(postData => this.mapDrizzleToPost(postData));
  }

  /**
   * 게시물 상태 전이 히스토리 조회
   */
  async getStatusTransitionHistory(postId: string): Promise<any[]> {
    // PostTimelineEventRepository를 통해 상태 변경 이벤트 조회
    // 이는 별도의 서비스에서 구현될 예정
    return [];
  }

  /**
   * 게시물 상태 전이 가능한 다음 상태들 조회
   */
  getAvailableTransitions(currentStatus: PostStatus): PostStatus[] {
    const validTransitions: Record<PostStatus, PostStatus[]> = {
      [PostStatus.IDEATE]: [PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.DRAFT]: [PostStatus.IMAGE, PostStatus.SEO, PostStatus.FAILED],
      [PostStatus.IMAGE]: [PostStatus.SEO, PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.SEO]: [PostStatus.PUBLISH, PostStatus.DRAFT, PostStatus.FAILED],
      [PostStatus.PUBLISH]: [PostStatus.PUBLISHED, PostStatus.FAILED],
      [PostStatus.PUBLISHED]: [PostStatus.FAILED],
      [PostStatus.FAILED]: [PostStatus.DRAFT, PostStatus.IDEATE],
      [PostStatus.GENERATING]: [PostStatus.READY, PostStatus.FAILED],
      [PostStatus.READY]: [PostStatus.PUBLISH, PostStatus.FAILED],
    };

    return validTransitions[currentStatus] || [];
  }

  /**
   * 게시물 상태 전이 규칙 검증
   */
  validateStatusTransitionRules(
    currentStatus: PostStatus,
    newStatus: PostStatus,
    post: Post
  ): { valid: boolean; reason?: string } {
    // 기본 전이 검증
    const basicValidation = this.validateStatusTransition(currentStatus, newStatus);
    if (!basicValidation.valid) {
      return basicValidation;
    }

    // 특별한 규칙 검증
    switch (newStatus) {
      case PostStatus.PUBLISHED:
        // 게시 상태로 전이할 때는 제목과 내용이 있어야 함
        if (!post.getTitle() || !post.getContent()) {
          return {
            valid: false,
            reason: '게시하려면 제목과 내용이 필요합니다.'
          };
        }
        break;

      case PostStatus.SEO:
        // SEO 상태로 전이할 때는 제목이 있어야 함
        if (!post.getTitle()) {
          return {
            valid: false,
            reason: 'SEO 작업을 위해 제목이 필요합니다.'
          };
        }
        break;

      case PostStatus.IMAGE:
        // 이미지 상태로 전이할 때는 내용이 있어야 함
        if (!post.getContent()) {
          return {
            valid: false,
            reason: '이미지 작업을 위해 내용이 필요합니다.'
          };
        }
        break;

      case PostStatus.PUBLISH:
        // 발행 준비 상태로 전이할 때는 SEO 작업이 완료되어야 함
        if (currentStatus !== PostStatus.SEO) {
          return {
            valid: false,
            reason: '발행 준비를 위해 SEO 작업이 완료되어야 합니다.'
          };
        }
        break;
    }

    return { valid: true };
  }

  private mapDrizzleToPost(postData: any): Post {
    return new Post(
      postData.id,
      postData.title,
      postData.content,
      postData.workspaceId,
      postData.userId,
      postData.channelId,
      postData.status,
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

  private mapPostToDrizzle(post: Post): any {
    return {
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
      topic: post.getTopic(),
      excerpt: post.getExcerpt(),
      isPublic: post.getIsPublic(),
      allowComments: post.getAllowComments(),
      notifyFollowers: post.getNotifyFollowers(),
      tags: post.getTags(),
      updatedAt: new Date(),
    };
  }
}
