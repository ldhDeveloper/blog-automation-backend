import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { WorkspaceMemberRepository } from '../../../infrastructure/database/repositories';
import { WorkspaceRole } from '../../../domain/entities/workspace.entity';

export interface WorkspacePermission {
  action: 'manage' | 'edit' | 'view';
  resource: 'workspace' | 'members' | 'content';
}

export const WORKSPACE_PERMISSIONS_KEY = 'workspace_permissions';

export const RequireWorkspacePermission = (permission: WorkspacePermission) => {
  return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(WORKSPACE_PERMISSIONS_KEY, permission, descriptor.value);
    return descriptor;
  };
};

@Injectable()
export class WorkspacePermissionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private workspaceMemberRepository: WorkspaceMemberRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.get<WorkspacePermission>(
      WORKSPACE_PERMISSIONS_KEY,
      context.getHandler(),
    );

    if (!permission) {
      return true; // 권한 요구사항이 없으면 통과
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const workspaceId = request.params.workspaceId || request.params.id;

    if (!user || !workspaceId) {
      throw new ForbiddenException('사용자 정보 또는 워크스페이스 ID가 없습니다.');
    }

    // 워크스페이스 멤버십 확인
    const member = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, user.id);
    if (!member) {
      throw new ForbiddenException('워크스페이스에 접근할 권한이 없습니다.');
    }

    // 권한 검증
    const hasPermission = this.checkPermission(member.role as WorkspaceRole, permission);
    if (!hasPermission) {
      throw new ForbiddenException('해당 작업을 수행할 권한이 없습니다.');
    }

    // 요청에 멤버 정보 추가
    request.workspaceMember = member;
    return true;
  }

  private checkPermission(role: WorkspaceRole, permission: WorkspacePermission): boolean {
    switch (permission.action) {
      case 'manage':
        return this.canManage(role, permission.resource);
      case 'edit':
        return this.canEdit(role, permission.resource);
      case 'view':
        return this.canView(role, permission.resource);
      default:
        return false;
    }
  }

  private canManage(role: WorkspaceRole, resource: string): boolean {
    if (role === WorkspaceRole.OWNER) {
      return true; // 소유자는 모든 것을 관리할 수 있음
    }
    
    if (role === WorkspaceRole.ADMIN) {
      return resource === 'members' || resource === 'content'; // 관리자는 멤버와 콘텐츠 관리 가능
    }
    
    return false; // 에디터와 뷰어는 관리 권한 없음
  }

  private canEdit(role: WorkspaceRole, resource: string): boolean {
    if (role === WorkspaceRole.OWNER || role === WorkspaceRole.ADMIN) {
      return true; // 소유자와 관리자는 모든 것을 편집할 수 있음
    }
    
    if (role === WorkspaceRole.MEMBER) {
      return resource === 'content'; // 에디터는 콘텐츠만 편집 가능
    }
    
    return false; // 뷰어는 편집 권한 없음
  }

  private canView(role: WorkspaceRole, resource: string): boolean {
    // 모든 활성 멤버는 조회 권한을 가짐
    return true;
  }
}
