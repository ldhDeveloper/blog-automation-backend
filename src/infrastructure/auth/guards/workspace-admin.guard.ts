import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { WorkspaceMemberRepository } from '../../../infrastructure/database/repositories';
import { WorkspaceRole } from '../../../domain/entities/workspace.entity';

@Injectable()
export class WorkspaceAdminGuard implements CanActivate {
  constructor(
    private workspaceMemberRepository: WorkspaceMemberRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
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

    // 관리자 권한 확인 (소유자 또는 관리자)
    if (member.role !== WorkspaceRole.OWNER && member.role !== WorkspaceRole.ADMIN) {
      throw new ForbiddenException('관리자 권한이 필요합니다.');
    }

    // 요청에 멤버 정보 추가
    request.workspaceMember = member;
    return true;
  }
}
