import { Injectable } from '@nestjs/common';
import { UserRole } from '../../shared/types/auth.types';

export interface Permission {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
}

@Injectable()
export class PermissionService {
  private readonly rolePermissions: Record<UserRole, Permission[]> = {
    [UserRole.OWNER]: [
      { resource: 'workspace', action: 'read' },
      { resource: 'workspace', action: 'update' },
      { resource: 'workspace', action: 'delete' },
      { resource: 'workspace', action: 'manage_members' },
      { resource: 'channel', action: 'create' },
      { resource: 'channel', action: 'read' },
      { resource: 'channel', action: 'update' },
      { resource: 'channel', action: 'delete' },
      { resource: 'post', action: 'create' },
      { resource: 'post', action: 'read' },
      { resource: 'post', action: 'update' },
      { resource: 'post', action: 'delete' },
      { resource: 'post', action: 'publish' },
      { resource: 'task', action: 'create' },
      { resource: 'task', action: 'read' },
      { resource: 'task', action: 'update' },
      { resource: 'task', action: 'delete' },
    ],
    [UserRole.ADMIN]: [
      { resource: 'workspace', action: 'read' },
      { resource: 'workspace', action: 'update' },
      { resource: 'channel', action: 'create' },
      { resource: 'channel', action: 'read' },
      { resource: 'channel', action: 'update' },
      { resource: 'channel', action: 'delete' },
      { resource: 'post', action: 'create' },
      { resource: 'post', action: 'read' },
      { resource: 'post', action: 'update' },
      { resource: 'post', action: 'delete' },
      { resource: 'post', action: 'publish' },
      { resource: 'task', action: 'create' },
      { resource: 'task', action: 'read' },
      { resource: 'task', action: 'update' },
      { resource: 'task', action: 'delete' },
    ],
    [UserRole.MEMBER]: [
      { resource: 'workspace', action: 'read' },
      { resource: 'channel', action: 'read' },
      { resource: 'post', action: 'create' },
      { resource: 'post', action: 'read' },
      { resource: 'post', action: 'update', conditions: { owner: true } },
      { resource: 'post', action: 'delete', conditions: { owner: true } },
      { resource: 'task', action: 'read' },
    ],
  };

  hasPermission(
    userRole: UserRole,
    resource: string,
    action: string,
    context?: Record<string, any>,
  ): boolean {
    const permissions = this.rolePermissions[userRole] || [];
    
    const permission = permissions.find(
      (p) => p.resource === resource && p.action === action,
    );

    if (!permission) {
      return false;
    }

    // 조건부 권한 확인
    if (permission.conditions) {
      return this.checkConditions(permission.conditions, context);
    }

    return true;
  }

  private checkConditions(
    conditions: Record<string, any>,
    context?: Record<string, any>,
  ): boolean {
    if (!context) {
      return false;
    }

    for (const [key, value] of Object.entries(conditions)) {
      if (context[key] !== value) {
        return false;
      }
    }

    return true;
  }

  getPermissionsForRole(role: UserRole): Permission[] {
    return this.rolePermissions[role] || [];
  }

  canAccessWorkspace(
    userRole: UserRole,
    userWorkspaceId: string,
    targetWorkspaceId: string,
  ): boolean {
    // 소유자와 관리자는 모든 워크스페이스에 접근 가능
    if (userRole === UserRole.OWNER || userRole === UserRole.ADMIN) {
      return true;
    }

    // 멤버는 자신의 워크스페이스에만 접근 가능
    return userWorkspaceId === targetWorkspaceId;
  }
}
