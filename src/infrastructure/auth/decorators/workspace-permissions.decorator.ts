import { SetMetadata } from '@nestjs/common';
import { WorkspacePermission } from '../guards/workspace-permission.guard';

export const WORKSPACE_PERMISSIONS_KEY = 'workspace_permissions';

export const RequireWorkspacePermission = (permission: WorkspacePermission) =>
  SetMetadata(WORKSPACE_PERMISSIONS_KEY, permission);

// 편의를 위한 미리 정의된 권한들
export const RequireWorkspaceManage = (resource: 'workspace' | 'members' | 'content') =>
  RequireWorkspacePermission({ action: 'manage', resource });

export const RequireWorkspaceEdit = (resource: 'workspace' | 'members' | 'content') =>
  RequireWorkspacePermission({ action: 'edit', resource });

export const RequireWorkspaceView = (resource: 'workspace' | 'members' | 'content') =>
  RequireWorkspacePermission({ action: 'view', resource });

// 특정 작업을 위한 편의 데코레이터들
export const RequireWorkspaceOwner = () => SetMetadata('workspace_owner', true);
export const RequireWorkspaceAdmin = () => SetMetadata('workspace_admin', true);
export const RequireWorkspaceMember = () => SetMetadata('workspace_member', true);
