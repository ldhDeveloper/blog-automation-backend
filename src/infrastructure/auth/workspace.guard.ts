import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionService } from '../../application/auth/permission.service';
import { UserRole } from '../../domain/auth/auth.types';
import { WORKSPACE_KEY } from '../decorators/workspace.decorator';

@Injectable()
export class WorkspaceGuard implements CanActivate {
  constructor(
    private readonly permissionService: PermissionService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredWorkspace = this.reflector.getAllAndOverride<string>(WORKSPACE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredWorkspace) {
      return true;
    }

    const { user, params, body } = context.switchToHttp().getRequest();
    
    if (!user) {
      throw new ForbiddenException('사용자 정보를 찾을 수 없습니다.');
    }

    const userRole = user.role as UserRole;
    const userWorkspaceId = user.workspaceId;
    
    // 요청에서 워크스페이스 ID 추출
    const targetWorkspaceId = this.extractWorkspaceId(params, body, requiredWorkspace);
    
    if (!targetWorkspaceId) {
      throw new ForbiddenException('워크스페이스 ID를 찾을 수 없습니다.');
    }

    // 워크스페이스 접근 권한 확인
    const canAccess = this.permissionService.canAccessWorkspace(
      userRole,
      userWorkspaceId,
      targetWorkspaceId,
    );

    if (!canAccess) {
      throw new ForbiddenException('해당 워크스페이스에 접근 권한이 없습니다.');
    }

    return true;
  }

  private extractWorkspaceId(params: any, body: any, requiredWorkspace: string): string | null {
    // URL 파라미터에서 워크스페이스 ID 추출
    if (params[requiredWorkspace]) {
      return params[requiredWorkspace];
    }

    // 요청 본문에서 워크스페이스 ID 추출
    if (body && body[requiredWorkspace]) {
      return body[requiredWorkspace];
    }

    // 쿼리 파라미터에서 워크스페이스 ID 추출
    if (params.workspaceId) {
      return params.workspaceId;
    }

    return null;
  }
}
