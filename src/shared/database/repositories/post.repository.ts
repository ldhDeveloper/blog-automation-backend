import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { BaseRepository } from './base.repository';
import { posts, Post, NewPost, contentStatusEnum } from '../schema';

type ContentStatus = typeof contentStatusEnum.enumValues[number];
import { eq, and, or, desc, asc, sql, like, gte, lte, isNull, isNotNull, count } from 'drizzle-orm';

@Injectable()
export class PostRepository extends BaseRepository {
  constructor(drizzle: DrizzleService) {
    super(drizzle);
  }

  protected get table() {
    return posts;
  }

  /**
   * 워크스페이스의 포스트 조회
   */
  async findByWorkspaceId(workspaceId: string, limit?: number, offset?: number): Promise<Post[]> {
    const baseQuery = this.drizzle.db
      .select()
      .from(posts)
      .where(eq(posts.workspaceId, workspaceId))
      .orderBy(desc(posts.createdAt));
    
    let finalQuery = baseQuery;
    
    if (limit !== undefined) {
      finalQuery = finalQuery.limit(limit) as any;
    }
    
    if (offset !== undefined) {
      finalQuery = finalQuery.offset(offset) as any;
    }
    
    return await this.drizzle.executeQuery(
      () => finalQuery,
      `findByWorkspaceId(${workspaceId}, ${limit}, ${offset})`
    );
  }

  /**
   * 작성자의 포스트 조회
   */
  async findByAuthorId(authorId: string): Promise<Post[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(eq(posts.authorId, authorId))
        .orderBy(desc(posts.createdAt)),
      `findByAuthorId(${authorId})`
    );
  }

  /**
   * 상태별 포스트 조회
   */
  async findByStatus(status: ContentStatus): Promise<Post[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(eq(posts.status, status))
        .orderBy(desc(posts.createdAt)),
      `findByStatus(${status})`
    );
  }

  /**
   * 워크스페이스와 상태로 포스트 조회
   */
  async findByWorkspaceAndStatus(
    workspaceId: string, 
    status: ContentStatus
  ): Promise<Post[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(
          and(
            eq(posts.workspaceId, workspaceId),
            eq(posts.status, status)
          )
        )
        .orderBy(desc(posts.createdAt)),
      `findByWorkspaceAndStatus(${workspaceId}, ${status})`
    );
  }

  /**
   * 발행된 포스트 조회
   */
  async findPublished(): Promise<Post[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(eq(posts.isPublished, true))
        .orderBy(desc(posts.publishedAt)),
      'findPublished()'
    );
  }

  /**
   * 예약 발행 포스트 조회
   */
  async findScheduled(): Promise<Post[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(
          and(
            eq(posts.status, 'ready'),
            sql`${posts.scheduledAt} IS NOT NULL`,
            sql`${posts.scheduledAt} <= NOW()`
          )
        )
        .orderBy(asc(posts.scheduledAt)),
      'findScheduled()'
    );
  }

  /**
   * 슬러그로 포스트 조회
   */
  async findBySlug(slug: string, workspaceId?: string): Promise<Post | null> {
    const conditions = [eq(posts.slug, slug)];
    if (workspaceId) {
      conditions.push(eq(posts.workspaceId, workspaceId));
    }

    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(and(...conditions))
        .limit(1),
      `findBySlug(${slug}, ${workspaceId || 'all'})`
    );
    
    return result[0] || null;
  }

  /**
   * 외부 ID로 포스트 조회
   */
  async findByExternalId(externalId: string): Promise<Post | null> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(eq(posts.externalId, externalId))
        .limit(1),
      `findByExternalId(${externalId})`
    );
    
    return result[0] || null;
  }

  /**
   * 포스트 발행
   */
  async publish(id: string, externalId?: string, externalUrl?: string): Promise<Post | null> {
    return await this.updateById(id, {
      status: 'published',
      isPublished: true,
      publishedAt: new Date(),
      externalId,
      externalUrl,
    });
  }

  /**
   * 포스트 예약 발행
   */
  async schedule(id: string, scheduledAt: Date): Promise<Post | null> {
    return await this.updateById(id, {
      status: 'ready',
      scheduledAt,
    });
  }

  /**
   * 포스트 상태 업데이트
   */
  async updateStatus(id: string, status: ContentStatus): Promise<Post | null> {
    return await this.updateById(id, { status });
  }

  /**
   * 키워드로 포스트 검색
   */
  async searchByKeywords(keywords: string[]): Promise<Post[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(
          sql`${posts.keywords} && ${keywords}`
        )
        .orderBy(desc(posts.createdAt)),
      `searchByKeywords(${keywords.join(',')})`
    );
  }

  /**
   * 제목이나 내용으로 포스트 검색
   */
  async searchByText(query: string): Promise<Post[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(
          or(
            sql`${posts.title} ILIKE ${'%' + query + '%'}`,
            sql`${posts.content} ILIKE ${'%' + query + '%'}`
          )
        )
        .orderBy(desc(posts.createdAt)),
      `searchByText(${query})`
    );
  }

  /**
   * 워크스페이스별 포스트 통계
   */
  async getStatsByWorkspace(workspaceId: string): Promise<{
    total: number;
    published: number;
    draft: number;
    scheduled: number;
  }> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({
          status: posts.status,
          count: sql<number>`count(*)`.as('count'),
        })
        .from(posts)
        .where(eq(posts.workspaceId, workspaceId))
        .groupBy(posts.status),
      `getStatsByWorkspace(${workspaceId})`
    );

    const stats = {
      total: 0,
      published: 0,
      draft: 0,
      scheduled: 0,
    };

    result.forEach(row => {
      stats.total += row.count;
      if (row.status === 'published') stats.published = row.count;
      if (row.status === 'draft') stats.draft = row.count;
      if (row.status === 'ready') stats.scheduled = row.count;
    });

    return stats;
  }

  /**
   * 필터링된 포스트 조회
   */
  async findWithFilters(filters: any, offset: number, limit: number): Promise<Post[]> {
    const conditions: any[] = [];

    if (filters.workspaceId) {
      conditions.push(eq(posts.workspaceId, filters.workspaceId));
    }

    if (filters.channelId) {
      conditions.push(eq(posts.channelId, filters.channelId));
    }

    if (filters.status) {
      conditions.push(eq(posts.status, filters.status));
    }

    if (filters.keyword) {
      // 제목에서 검색
      const titleCondition = like(posts.title, `%${filters.keyword}%`);
      // 키워드 배열에서 검색 (PostgreSQL 배열 연산자 사용)
      const keywordCondition = sql`${posts.keywords} && ARRAY[${filters.keyword}]`;
      // 제목 또는 키워드 배열에서 검색
      conditions.push(or(titleCondition, keywordCondition));
    }

    if (filters.title) {
      conditions.push(like(posts.title, `%${filters.title}%`));
    }

    if (filters.search) {
      // 제목 또는 내용에서 검색
      const titleCondition = like(posts.title, `%${filters.search}%`);
      const contentCondition = like(posts.content, `%${filters.search}%`);
      conditions.push(or(titleCondition, contentCondition));
    }

    if (filters.startDate) {
      conditions.push(gte(posts.createdAt, new Date(filters.startDate)));
    }

    if (filters.endDate) {
      conditions.push(lte(posts.createdAt, new Date(filters.endDate)));
    }

    if (filters.scheduledOnly) {
      conditions.push(isNotNull(posts.scheduledAt));
    }

    if (filters.publishedOnly) {
      conditions.push(eq(posts.status, 'published'));
    }

    let whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = filters.sortOrder === 'asc' ? asc : desc;

    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(posts)
        .where(whereClause)
        .orderBy(sortOrder(posts[sortBy]))
        .limit(limit)
        .offset(offset),
      `findWithFilters(${JSON.stringify(filters)}, ${offset}, ${limit})`
    );
  }

  /**
   * 필터링된 포스트 개수 조회
   */
  async countWithFilters(filters: any): Promise<number> {
    const conditions: any[] = [];

    if (filters.workspaceId) {
      conditions.push(eq(posts.workspaceId, filters.workspaceId));
    }

    if (filters.channelId) {
      conditions.push(eq(posts.channelId, filters.channelId));
    }

    if (filters.status) {
      conditions.push(eq(posts.status, filters.status));
    }

    if (filters.keyword) {
      // 제목에서 검색
      const titleCondition = like(posts.title, `%${filters.keyword}%`);
      // 키워드 배열에서 검색 (PostgreSQL 배열 연산자 사용)
      const keywordCondition = sql`${posts.keywords} && ARRAY[${filters.keyword}]`;
      // 제목 또는 키워드 배열에서 검색
      conditions.push(or(titleCondition, keywordCondition));
    }

    if (filters.title) {
      conditions.push(like(posts.title, `%${filters.title}%`));
    }

    if (filters.search) {
      // 제목 또는 내용에서 검색
      const titleCondition = like(posts.title, `%${filters.search}%`);
      const contentCondition = like(posts.content, `%${filters.search}%`);
      conditions.push(or(titleCondition, contentCondition));
    }

    if (filters.startDate) {
      conditions.push(gte(posts.createdAt, new Date(filters.startDate)));
    }

    if (filters.endDate) {
      conditions.push(lte(posts.createdAt, new Date(filters.endDate)));
    }

    if (filters.scheduledOnly) {
      conditions.push(isNotNull(posts.scheduledAt));
    }

    if (filters.publishedOnly) {
      conditions.push(eq(posts.status, 'published'));
    }

    let whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({ count: count() })
        .from(posts)
        .where(whereClause),
      `countWithFilters(${JSON.stringify(filters)})`
    );

    return result[0].count;
  }

  /**
   * 워크스페이스별 게시물 수 조회
   */
  async countByWorkspace(workspaceId: string): Promise<number> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({ count: count() })
        .from(posts)
        .where(eq(posts.workspaceId, workspaceId)),
      `countByWorkspace(${workspaceId})`
    );

    return result[0].count;
  }

  /**
   * 워크스페이스와 상태별 게시물 수 조회
   */
  async countByWorkspaceAndStatus(workspaceId: string, status: ContentStatus): Promise<number> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({ count: count() })
        .from(posts)
        .where(and(
          eq(posts.workspaceId, workspaceId),
          eq(posts.status, status)
        )),
      `countByWorkspaceAndStatus(${workspaceId}, ${status})`
    );

    return result[0].count;
  }

  /**
   * 워크스페이스와 날짜 범위별 게시물 수 조회
   */
  async countByWorkspaceAndDateRange(workspaceId: string, startDate: Date, endDate: Date): Promise<number> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({ count: count() })
        .from(posts)
        .where(and(
          eq(posts.workspaceId, workspaceId),
          gte(posts.createdAt, startDate),
          lte(posts.createdAt, endDate)
        )),
      `countByWorkspaceAndDateRange(${workspaceId}, ${startDate.toISOString()}, ${endDate.toISOString()})`
    );

    return result[0].count;
  }

  /**
   * 워크스페이스의 최근 게시물 조회
   */
  async findRecentByWorkspace(workspaceId: string, limit: number = 5): Promise<any[]> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({
          id: posts.id,
          title: posts.title,
          status: posts.status,
          channelId: posts.channelId,
          createdAt: posts.createdAt,
        })
        .from(posts)
        .where(eq(posts.workspaceId, workspaceId))
        .orderBy(desc(posts.createdAt))
        .limit(limit),
      `findRecentByWorkspace(${workspaceId}, ${limit})`
    );

    return result;
  }
}
