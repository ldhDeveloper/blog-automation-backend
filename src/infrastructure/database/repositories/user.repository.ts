import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { BaseRepository } from './base.repository';
import { users, User, NewUser } from '../schema';
import { eq, and, or } from 'drizzle-orm';

@Injectable()
export class UserRepository extends BaseRepository {
  constructor(drizzle: DrizzleService) {
    super(drizzle);
  }

  protected get table() {
    return users;
  }

  /**
   * 이메일로 사용자 조회
   */
  async findByEmail(email: string): Promise<User | null> {
    const result = await this.drizzle.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    
    return result[0] || null;
  }

  /**
   * 활성 사용자만 조회
   */
  async findActive(): Promise<User[]> {
    return await this.drizzle.db
      .select()
      .from(users)
      .where(eq(users.isActive, true))
      .orderBy(users.createdAt);
  }

  /**
   * 이름이나 이메일로 사용자 검색
   */
  async search(query: string): Promise<User[]> {
    return await this.drizzle.db
      .select()
      .from(users)
      .where(
        or(
          eq(users.name, query),
          eq(users.email, query)
        )
      )
      .orderBy(users.createdAt);
  }

  /**
   * 이메일 중복 확인
   */
  async isEmailAvailable(email: string, excludeId?: string): Promise<boolean> {
    const conditions: any = { email };
    if (excludeId) {
      conditions.id = { not: excludeId };
    }
    
    return !(await this.exists(conditions));
  }

  /**
   * 사용자 비활성화
   */
  async deactivate(id: string): Promise<User | null> {
    return await this.updateById(id, { isActive: false });
  }

  /**
   * 사용자 활성화
   */
  async activate(id: string): Promise<User | null> {
    return await this.updateById(id, { isActive: true });
  }

  /**
   * 프로필 업데이트
   */
  async updateProfile(
    id: string, 
    data: { name?: string; avatar?: string; bio?: string }
  ): Promise<User | null> {
    return await this.updateById(id, data);
  }
}
