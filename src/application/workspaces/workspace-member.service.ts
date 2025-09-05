import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { WorkspaceMemberRepository, UserRepository } from '../../infrastructure/database/repositories';
import { WorkspaceMember, WorkspaceRole } from '../../domain/entities';
import { AddMemberDto, UpdateMemberRoleDto, WorkspaceMemberResponseDto } from './dto';
import { TransactionUtil } from '../../infrastructure/database/utils/transaction.util';

@Injectable()
export class WorkspaceMemberService {
  constructor(
    private readonly workspaceMemberRepository: WorkspaceMemberRepository,
    private readonly userRepository: UserRepository,
    private readonly transactionUtil: TransactionUtil,
  ) {}

  /**
   * 워크스페이스에 멤버 추가
   */
  async addMember(
    workspaceId: string, 
    addMemberDto: AddMemberDto, 
    currentUserId: string
  ): Promise<WorkspaceMemberResponseDto> {
    // 현재 사용자의 권한 확인
    const currentMember = await this.getMemberWithPermissionCheck(workspaceId, currentUserId, 'canManageMembers');

    // 사용자 존재 확인
    const user = await this.userRepository.findById(addMemberDto.userId);
    if (!user) {
      throw new NotFoundException('사용자를 찾을 수 없습니다.');
    }

    // 이미 멤버인지 확인
    const existingMember = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, addMemberDto.userId);
    if (existingMember) {
      throw new ConflictException('이미 워크스페이스 멤버입니다.');
    }

    // 소유자 역할은 한 명만 가능
    if (addMemberDto.role === WorkspaceRole.OWNER) {
      const hasOwner = await this.workspaceMemberRepository.hasOwner(workspaceId);
      if (hasOwner) {
        throw new ConflictException('워크스페이스에는 소유자가 한 명만 있을 수 있습니다.');
      }
    }

    return await this.transactionUtil.execute(async (tx) => {
      const member = WorkspaceMember.create(workspaceId, addMemberDto.userId, addMemberDto.role);
      const createdMember = await this.workspaceMemberRepository.create(member);

      return this.mapToWorkspaceMemberResponseDto(createdMember, user);
    });
  }

  /**
   * 멤버 역할 변경
   */
  async updateMemberRole(
    workspaceId: string,
    memberUserId: string,
    updateMemberRoleDto: UpdateMemberRoleDto,
    currentUserId: string
  ): Promise<WorkspaceMemberResponseDto> {
    // 현재 사용자의 권한 확인
    const currentMember = await this.getMemberWithPermissionCheck(workspaceId, currentUserId, 'canManageMembers');

    // 대상 멤버 확인
    const targetMemberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, memberUserId);
    if (!targetMemberData) {
      throw new NotFoundException('멤버를 찾을 수 없습니다.');
    }

    const targetMember = new WorkspaceMember(
      targetMemberData.id,
      targetMemberData.workspaceId,
      targetMemberData.userId,
      targetMemberData.role as WorkspaceRole,
      targetMemberData.isActive,
      targetMemberData.joinedAt,
      targetMemberData.createdAt,
      targetMemberData.updatedAt
    );

    // 소유자 역할 변경 방지
    if (targetMember.isOwner()) {
      throw new ForbiddenException('소유자의 역할을 변경할 수 없습니다.');
    }

    // 소유자로 변경 시 기존 소유자 확인
    if (updateMemberRoleDto.role === WorkspaceRole.OWNER) {
      const hasOwner = await this.workspaceMemberRepository.hasOwner(workspaceId);
      if (hasOwner) {
        throw new ConflictException('워크스페이스에는 소유자가 한 명만 있을 수 있습니다.');
      }
    }

    return await this.transactionUtil.execute(async (tx) => {
      targetMember.updateRole(updateMemberRoleDto.role);
      const updatedMember = await this.workspaceMemberRepository.update(targetMember.id, targetMember);

      const user = await this.userRepository.findById(memberUserId);
      return this.mapToWorkspaceMemberResponseDto(updatedMember, user);
    });
  }

  /**
   * 멤버 제거
   */
  async removeMember(
    workspaceId: string,
    memberUserId: string,
    currentUserId: string
  ): Promise<void> {
    // 현재 사용자의 권한 확인
    const currentMember = await this.getMemberWithPermissionCheck(workspaceId, currentUserId, 'canManageMembers');

    // 대상 멤버 확인
    const targetMemberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, memberUserId);
    if (!targetMemberData) {
      throw new NotFoundException('멤버를 찾을 수 없습니다.');
    }

    const targetMember = new WorkspaceMember(
      targetMemberData.id,
      targetMemberData.workspaceId,
      targetMemberData.userId,
      targetMemberData.role as WorkspaceRole,
      targetMemberData.isActive,
      targetMemberData.joinedAt,
      targetMemberData.createdAt,
      targetMemberData.updatedAt
    );

    // 소유자 제거 방지
    if (targetMember.isOwner()) {
      throw new ForbiddenException('소유자를 제거할 수 없습니다.');
    }

    // 자신을 제거하는 경우
    if (memberUserId === currentUserId) {
      throw new ForbiddenException('자신을 제거할 수 없습니다. 다른 관리자에게 요청하세요.');
    }

    await this.workspaceMemberRepository.delete(targetMember.id);
  }

  /**
   * 멤버 목록 조회
   */
  async getWorkspaceMembers(workspaceId: string, currentUserId: string): Promise<WorkspaceMemberResponseDto[]> {
    // 워크스페이스 접근 권한 확인
    await this.getMemberWithPermissionCheck(workspaceId, currentUserId, 'canViewMembers');

    const members = await this.workspaceMemberRepository.findByWorkspace(workspaceId);
    
    const memberResponses = await Promise.all(
      members.map(async (member) => {
        const user = await this.userRepository.findById(member.userId);
        return this.mapToWorkspaceMemberResponseDto(member, user);
      })
    );

    return memberResponses;
  }

  /**
   * 멤버 상세 조회
   */
  async getMember(
    workspaceId: string,
    memberUserId: string,
    currentUserId: string
  ): Promise<WorkspaceMemberResponseDto> {
    // 워크스페이스 접근 권한 확인
    await this.getMemberWithPermissionCheck(workspaceId, currentUserId, 'canViewMembers');

    const memberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, memberUserId);
    if (!memberData) {
      throw new NotFoundException('멤버를 찾을 수 없습니다.');
    }

    const user = await this.userRepository.findById(memberUserId);
    return this.mapToWorkspaceMemberResponseDto(memberData, user);
  }

  /**
   * 멤버 비활성화
   */
  async deactivateMember(
    workspaceId: string,
    memberUserId: string,
    currentUserId: string
  ): Promise<WorkspaceMemberResponseDto> {
    // 현재 사용자의 권한 확인
    const currentMember = await this.getMemberWithPermissionCheck(workspaceId, currentUserId, 'canManageMembers');

    // 대상 멤버 확인
    const targetMemberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, memberUserId);
    if (!targetMemberData) {
      throw new NotFoundException('멤버를 찾을 수 없습니다.');
    }

    const targetMember = new WorkspaceMember(
      targetMemberData.id,
      targetMemberData.workspaceId,
      targetMemberData.userId,
      targetMemberData.role as WorkspaceRole,
      targetMemberData.isActive,
      targetMemberData.joinedAt,
      targetMemberData.createdAt,
      targetMemberData.updatedAt
    );

    // 소유자 비활성화 방지
    if (targetMember.isOwner()) {
      throw new ForbiddenException('소유자를 비활성화할 수 없습니다.');
    }

    const deactivatedMember = await this.workspaceMemberRepository.deactivate(targetMember.id);
    const user = await this.userRepository.findById(memberUserId);

    return this.mapToWorkspaceMemberResponseDto(deactivatedMember, user);
  }

  /**
   * 멤버 활성화
   */
  async activateMember(
    workspaceId: string,
    memberUserId: string,
    currentUserId: string
  ): Promise<WorkspaceMemberResponseDto> {
    // 현재 사용자의 권한 확인
    await this.getMemberWithPermissionCheck(workspaceId, currentUserId, 'canManageMembers');

    // 대상 멤버 확인
    const targetMemberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, memberUserId);
    if (!targetMemberData) {
      throw new NotFoundException('멤버를 찾을 수 없습니다.');
    }

    const activatedMember = await this.workspaceMemberRepository.activate(targetMemberData.id);
    const user = await this.userRepository.findById(memberUserId);

    return this.mapToWorkspaceMemberResponseDto(activatedMember, user);
  }

  /**
   * 권한 확인과 함께 멤버 조회
   */
  private async getMemberWithPermissionCheck(
    workspaceId: string,
    userId: string,
    requiredPermission: 'canManageMembers' | 'canViewMembers'
  ): Promise<WorkspaceMember> {
    const memberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, userId);
    if (!memberData) {
      throw new ForbiddenException('워크스페이스에 접근할 권한이 없습니다.');
    }

    const member = new WorkspaceMember(
      memberData.id,
      memberData.workspaceId,
      memberData.userId,
      memberData.role as WorkspaceRole,
      memberData.isActive,
      memberData.joinedAt,
      memberData.createdAt,
      memberData.updatedAt
    );

    if (requiredPermission === 'canManageMembers' && !member.canManageMembers()) {
      throw new ForbiddenException('멤버를 관리할 권한이 없습니다.');
    }

    if (requiredPermission === 'canViewMembers' && !member.canViewMembers()) {
      throw new ForbiddenException('멤버 정보를 조회할 권한이 없습니다.');
    }

    return member;
  }

  /**
   * 멤버 응답 DTO로 변환
   */
  private mapToWorkspaceMemberResponseDto(member: any, user: any): WorkspaceMemberResponseDto {
    return {
      id: member.id,
      workspaceId: member.workspaceId,
      userId: member.userId,
      role: member.role,
      isActive: member.isActive,
      joinedAt: member.joinedAt,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
      userName: user?.name || null,
      userEmail: user?.email || null,
    };
  }
}
