import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionService } from '../../application/auth/permission.service';
import { UserRole } from '../../domain/auth/auth.types';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly permissionService: PermissionService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<{
      resource: string;
      action: string;
    }>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermission) {
      return true;
    }

    const { user, params, body } = context.switchToHttp().getRequest();
    
    if (!user) {
      throw new ForbiddenException('사용자 정보를 찾을 수 없습니다.');
    }

    const userRole = user.role as UserRole;
    const { resource, action } = requiredPermission;

    // 컨텍스트 정보 구성 (소유자 확인 등)
    const contextInfo = this.buildContext(user, params, body);

    const hasPermission = this.permissionService.hasPermission(
      userRole,
      resource,
      action,
      contextInfo,
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `${resource}에 대한 ${action} 권한이 없습니다.`,
      );
    }

    return true;
  }

  private buildContext(user: any, params: any, body: any): Record<string, any> {
    const context: Record<string, any> = {};

    // 소유자 확인을 위한 컨텍스트
    if (params.userId && user.sub === params.userId) {
      context.owner = true;
    }

    if (body && body.userId && user.sub === body.userId) {
      context.owner = true;
    }

    // 워크스페이스 컨텍스트
    if (user.workspaceId) {
      context.workspaceId = user.workspaceId;
    }

    return context;
  }
}
