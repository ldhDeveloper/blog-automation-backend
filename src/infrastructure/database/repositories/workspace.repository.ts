import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { BaseRepository } from './base.repository';
import { workspaces, workspaceMembers, Workspace, NewWorkspace } from '../schema';
import { eq, and } from 'drizzle-orm';

@Injectable()
export class WorkspaceRepository extends BaseRepository {
  constructor(drizzle: DrizzleService) {
    super(drizzle);
  }

  protected get table() {
    return workspaces;
  }

  /**
   * 슬러그로 워크스페이스 조회
   */
  async findBySlug(slug: string): Promise<Workspace | null> {
    const result = await this.drizzle.db
      .select()
      .from(workspaces)
      .where(eq(workspaces.slug, slug))
      .limit(1);
    
    return result[0] || null;
  }

  /**
   * 활성 워크스페이스만 조회
   */
  async findActive(): Promise<Workspace[]> {
    return await this.drizzle.db
      .select()
      .from(workspaces)
      .where(eq(workspaces.isActive, true))
      .orderBy(workspaces.createdAt);
  }

  /**
   * 사용자가 멤버인 워크스페이스 조회
   */
  async findByUserId(userId: string): Promise<Workspace[]> {
    const result = await this.drizzle.db
      .select({
        id: workspaces.id,
        name: workspaces.name,
        description: workspaces.description,
        slug: workspaces.slug,
        isActive: workspaces.isActive,
        createdAt: workspaces.createdAt,
        updatedAt: workspaces.updatedAt,
      })
      .from(workspaces)
      .innerJoin(workspaceMembers, eq(workspaces.id, workspaceMembers.workspaceId))
      .where(
        and(
          eq(workspaceMembers.userId, userId),
          eq(workspaceMembers.isActive, true)
        )
      )
      .orderBy(workspaces.createdAt);
    
    return result as Workspace[];
  }

  /**
   * 워크스페이스 비활성화
   */
  async deactivate(id: string): Promise<Workspace | null> {
    return await this.updateById(id, { isActive: false });
  }

  /**
   * 워크스페이스 활성화
   */
  async activate(id: string): Promise<Workspace | null> {
    return await this.updateById(id, { isActive: true });
  }

  /**
   * 슬러그 중복 확인
   */
  async isSlugAvailable(slug: string, excludeId?: string): Promise<boolean> {
    const conditions: any = { slug };
    if (excludeId) {
      conditions.id = { not: excludeId };
    }
    
    return !(await this.exists(conditions));
  }
}
