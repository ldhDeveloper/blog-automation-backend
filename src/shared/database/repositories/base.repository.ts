import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { PgTable } from 'drizzle-orm/pg-core';
import { eq, and, or, desc, asc, count, sql } from 'drizzle-orm';

export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable()
export abstract class BaseRepository {
  constructor(protected readonly drizzle: DrizzleService) {}

  protected abstract get table(): PgTable;

  /**
   * 테이블 이름을 안전하게 가져오는 헬퍼 메서드
   */
  protected get tableName(): string {
    try {
      return this.table?._.name || 'unknown_table';
    } catch (error) {
      return 'unknown_table';
    }
  }

  /**
   * 모든 레코드 조회
   */
  async findAll<T = any>(): Promise<T[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db.select().from(this.table),
      `findAll(${this.tableName})`
    ) as T[];
  }

  /**
   * ID로 단일 레코드 조회
   */
  async findById<T = any>(id: string): Promise<T | null> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(this.table)
        .where(eq((this.table as any).id, id))
        .limit(1),
      `findById(${this.tableName}, ${id})`
    );
    
    return (result[0] as T) || null;
  }

  /**
   * 조건에 맞는 레코드 조회
   */
  async findWhere<T = any>(conditions: Record<string, any>): Promise<T[]> {
    const whereConditions = Object.entries(conditions).map(([key, value]) => 
      eq((this.table as any)[key], value)
    );

    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(this.table)
        .where(and(...whereConditions)),
      `findWhere(${this.tableName}, ${JSON.stringify(conditions)})`
    ) as T[];
  }

  /**
   * 레코드 생성
   */
  async create<T = any>(data: any): Promise<T> {
    try {
      console.log('create data:', data);
      const result = await this.drizzle.executeQuery(
        () => this.drizzle.db
          .insert(this.table)
          .values(data)
          .returning(),
        `create(${this.tableName})`
      );
      
      return result[0] as T;
    } catch (error) {
      console.error(`create(${this.tableName}) error:`, error);
      throw error;
    }
  }

  /**
   * ID로 레코드 업데이트
   */
  async updateById<T = any>(id: string, data: any): Promise<T | null> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .update(this.table)
        .set({ ...data, updatedAt: new Date() })
        .where(eq((this.table as any).id, id))
        .returning(),
      `updateById(${this.tableName}, ${id})`
    );
    
    return (result[0] as T) || null;
  }

  /**
   * ID로 레코드 삭제
   */
  async deleteById(id: string): Promise<boolean> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .delete(this.table)
        .where(eq((this.table as any).id, id))
        .returning(),
      `deleteById(${this.tableName}, ${id})`
    );
    
    return result.length > 0;
  }

  /**
   * 페이지네이션을 사용한 레코드 조회
   */
  async findPaginated<T = any>(
    options: PaginationOptions,
    conditions?: Record<string, any>
  ): Promise<PaginatedResult<T>> {
    const { page, limit } = options;
    const offset = (page - 1) * limit;

    const whereConditions = conditions 
      ? Object.entries(conditions).map(([key, value]) => 
          eq((this.table as any)[key], value)
        )
      : [];

    const [data, totalResult] = await Promise.all([
      this.drizzle.executeQuery(
        () => this.drizzle.db
          .select()
          .from(this.table)
          .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
          .limit(limit)
          .offset(offset)
          .orderBy(desc((this.table as any).createdAt)),
        `findPaginated(${this.tableName}, page:${page}, limit:${limit})`
      ),
      
      this.drizzle.executeQuery(
        () => this.drizzle.db
          .select({ count: count() })
          .from(this.table)
          .where(whereConditions.length > 0 ? and(...whereConditions) : undefined),
        `findPaginatedCount(${this.tableName})`
      )
    ]);

    const total = totalResult[0].count;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as T[],
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  /**
   * 레코드 존재 여부 확인
   */
  async exists(conditions: Record<string, any>): Promise<boolean> {
    const whereConditions = Object.entries(conditions).map(([key, value]) => 
      eq((this.table as any)[key], value)
    );

    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({ count: count() })
        .from(this.table)
        .where(and(...whereConditions))
        .limit(1),
      `exists(${this.tableName}, ${JSON.stringify(conditions)})`
    );

    return result[0].count > 0;
  }

  /**
   * 레코드 개수 조회
   */
  async count(conditions?: Record<string, any>): Promise<number> {
    const whereConditions = conditions 
      ? Object.entries(conditions).map(([key, value]) => 
          eq((this.table as any)[key], value)
        )
      : [];

    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({ count: count() })
        .from(this.table)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined),
      `count(${this.tableName}, ${conditions ? JSON.stringify(conditions) : 'all'})`
    );

    return result[0].count;
  }

  /**
   * 엔티티로 레코드 업데이트
   */
  async update<T = any>(id: string, entity: any): Promise<T> {
    const updateData = {
      ...entity,
      updatedAt: new Date(),
    };
    
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .update(this.table)
        .set(updateData)
        .where(eq((this.table as any).id, id))
        .returning(),
      `update(${this.tableName}, ${id})`
    );
    
    return result[0] as T;
  }

  /**
   * ID로 레코드 삭제 (deleteById와 동일)
   */
  async delete(id: string): Promise<boolean> {
    return this.deleteById(id);
  }
}