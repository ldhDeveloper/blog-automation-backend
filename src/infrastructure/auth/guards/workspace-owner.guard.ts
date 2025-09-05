import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { WorkspaceMemberRepository } from '../../../infrastructure/database/repositories';
import { WorkspaceRole } from '../../../domain/entities/workspace.entity';

@Injectable()
export class WorkspaceOwnerGuard implements CanActivate {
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

    // 소유자 권한 확인
    if (member.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException('소유자만 이 작업을 수행할 수 있습니다.');
    }

    // 요청에 멤버 정보 추가
    request.workspaceMember = member;
    return true;
  }
}
