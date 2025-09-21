import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { BaseRepository } from './base.repository';
import { workspaceMembers, WorkspaceMember, NewWorkspaceMember } from '../schema';
import { WorkspaceRole } from '../../../domain/entities/workspace.entity';
import { eq, and, count } from 'drizzle-orm';

@Injectable()
export class WorkspaceMemberRepository extends BaseRepository {
  constructor(drizzle: DrizzleService) {
    super(drizzle);
  }

  protected table = workspaceMembers;
  protected idColumn = workspaceMembers.id;

  /**
   * 워크스페이스와 사용자로 멤버십 조회
   */
  async findByWorkspaceAndUser(workspaceId: string, userId: string): Promise<WorkspaceMember | null> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(workspaceMembers)
        .where(
          and(
            eq(workspaceMembers.workspaceId, workspaceId),
            eq(workspaceMembers.userId, userId)
          )
        )
        .limit(1),
      `findByWorkspaceAndUser(${workspaceId}, ${userId})`
    );
    
    return result[0] || null;
  }

  /**
   * 워크스페이스의 모든 멤버 조회
   */
  async findByWorkspace(workspaceId: string): Promise<WorkspaceMember[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(workspaceMembers)
        .where(eq(workspaceMembers.workspaceId, workspaceId))
        .orderBy(workspaceMembers.joinedAt),
      `findByWorkspace(${workspaceId})`
    );
  }

  /**
   * 사용자의 모든 멤버십 조회
   */
  async findByUser(userId: string): Promise<WorkspaceMember[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(workspaceMembers)
        .where(eq(workspaceMembers.userId, userId))
        .orderBy(workspaceMembers.joinedAt),
      `findByUser(${userId})`
    );
  }

  /**
   * 역할별 멤버 조회
   */
  async findByRole(workspaceId: string, role: WorkspaceRole): Promise<WorkspaceMember[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(workspaceMembers)
        .where(
          and(
            eq(workspaceMembers.workspaceId, workspaceId),
            eq(workspaceMembers.role, role)
          )
        )
        .orderBy(workspaceMembers.joinedAt),
      `findByRole(${workspaceId}, ${role})`
    );
  }

  /**
   * 워크스페이스 멤버 수 조회
   */
  async countByWorkspace(workspaceId: string): Promise<number> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({ count: count() })
        .from(workspaceMembers)
        .where(
          and(
            eq(workspaceMembers.workspaceId, workspaceId),
            eq(workspaceMembers.isActive, true)
          )
        ),
      `countByWorkspace(${workspaceId})`
    );
    
    return result[0]?.count || 0;
  }

  /**
   * 사용자의 워크스페이스 멤버 수 조회
   */
  async countByUser(userId: string): Promise<number> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select({ count: count() })
        .from(workspaceMembers)
        .where(
          and(
            eq(workspaceMembers.userId, userId),
            eq(workspaceMembers.isActive, true)
          )
        ),
      `countByUser(${userId})`
    );
    
    return result[0]?.count || 0;
  }

  /**
   * 멤버 비활성화
   */
  async deactivate(id: string): Promise<WorkspaceMember | null> {
    return await this.updateById(id, { isActive: false });
  }

  /**
   * 멤버 활성화
   */
  async activate(id: string): Promise<WorkspaceMember | null> {
    return await this.updateById(id, { isActive: true });
  }

  /**
   * 역할 업데이트
   */
  async updateRole(id: string, role: WorkspaceRole): Promise<WorkspaceMember | null> {
    return await this.updateById(id, { role });
  }

  /**
   * 워크스페이스의 소유자 조회
   */
  async findOwnersByWorkspace(workspaceId: string): Promise<WorkspaceMember[]> {
    return await this.findByRole(workspaceId, WorkspaceRole.OWNER);
  }

  /**
   * 워크스페이스에 소유자가 있는지 확인
   */
  async hasOwner(workspaceId: string): Promise<boolean> {
    const owners = await this.findOwnersByWorkspace(workspaceId);
    return owners.length > 0;
  }
}
