import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { WorkspaceRepository, WorkspaceMemberRepository, UserRepository } from '../infrastructure/database/repositories';
import { Workspace, WorkspaceMember, WorkspaceRole } from '../domain/entities';
import { CreateWorkspaceDto, UpdateWorkspaceDto, WorkspaceResponseDto, AddMemberDto, UpdateMemberRoleDto, WorkspaceMemberResponseDto } from '../application/workspaces/dto';
import { TransactionUtil } from '../infrastructure/database/utils/transaction.util';

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly workspaceMemberRepository: WorkspaceMemberRepository,
    private readonly userRepository: UserRepository,
    private readonly transactionUtil: TransactionUtil,
  ) {}

  async createWorkspace(createWorkspaceDto: CreateWorkspaceDto, userId: string): Promise<WorkspaceResponseDto> {
    // 슬러그 중복 확인
    const existingWorkspace = await this.workspaceRepository.findBySlug(createWorkspaceDto.slug);
    if (existingWorkspace) {
      throw new ConflictException('이미 사용 중인 슬러그입니다.');
    }

    return await this.transactionUtil.execute(async (tx) => {
      // 워크스페이스 생성
      const workspace = Workspace.create(
        createWorkspaceDto.name,
        createWorkspaceDto.description || null,
        createWorkspaceDto.slug,
        userId
      );

      const createdWorkspace = await this.workspaceRepository.create(workspace.toDrizzle());

      // 소유자로 멤버 추가
      const ownerMember = WorkspaceMember.create(
        createdWorkspace.id,
        userId,
        WorkspaceRole.OWNER
      );

      await this.workspaceMemberRepository.create(ownerMember.toDrizzle());

      return this.mapToWorkspaceResponseDto(createdWorkspace, WorkspaceRole.OWNER, 1);
    });
  }

  async findAllWorkspaces(userId: string): Promise<WorkspaceResponseDto[]> {
    const workspaces = await this.workspaceRepository.findByUserId(userId);
    
    // 워크스페이스가 없으면 자동으로 생성
    if (workspaces.length === 0) {
      console.log(`사용자 ${userId}의 워크스페이스가 없습니다. 자동 생성 중...`);
      
      // 사용자 정보 조회
      const user = await this.userRepository.findById(userId);
      if (!user) {
        throw new NotFoundException('사용자를 찾을 수 없습니다.');
      }

      // 기본 워크스페이스 생성
      const defaultWorkspace = await this.createDefaultWorkspace(userId, user.name || user.email);
      
      return [defaultWorkspace];
    }
    
    const workspaceResponses = await Promise.all(
      workspaces.map(async (workspace) => {
        const member = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspace.id, userId);
        const memberCount = await this.workspaceMemberRepository.countByWorkspace(workspace.id);
        
        return this.mapToWorkspaceResponseDto(
          workspace,
          member?.role as WorkspaceRole || null,
          memberCount
        );
      })
    );

    return workspaceResponses;
  }

  async getCurrentWorkspace(userId: string): Promise<WorkspaceResponseDto> {
    const workspaces = await this.workspaceRepository.findByUserId(userId);
    
    if (workspaces.length === 0) {
      // 워크스페이스가 없으면 자동으로 생성
      console.log(`사용자 ${userId}의 워크스페이스가 없습니다. 자동 생성 중...`);
      
      // 사용자 정보 조회
      const user = await this.userRepository.findById(userId);
      if (!user) {
        throw new NotFoundException('사용자를 찾을 수 없습니다.');
      }

      // 기본 워크스페이스 생성
      const defaultWorkspace = await this.createDefaultWorkspace(userId, user.name || user.email);
      
      return defaultWorkspace;
    }

    // 첫 번째 워크스페이스를 현재 워크스페이스로 반환
    const currentWorkspace = workspaces[0];
    const member = await this.workspaceMemberRepository.findByWorkspaceAndUser(currentWorkspace.id, userId);
    const memberCount = await this.workspaceMemberRepository.countByWorkspace(currentWorkspace.id);
    
    return this.mapToWorkspaceResponseDto(
      currentWorkspace,
      member?.role as WorkspaceRole || null,
      memberCount
    );
  }

  async findWorkspaceById(id: string, userId: string): Promise<WorkspaceResponseDto> {
    const workspace = await this.workspaceRepository.findById(id);
    if (!workspace) {
      throw new NotFoundException('워크스페이스를 찾을 수 없습니다.');
    }

    // 사용자가 워크스페이스 멤버인지 확인
    const member = await this.workspaceMemberRepository.findByWorkspaceAndUser(id, userId);
    if (!member) {
      throw new ForbiddenException('워크스페이스에 접근할 권한이 없습니다.');
    }

    const memberCount = await this.workspaceMemberRepository.countByWorkspace(id);

    return this.mapToWorkspaceResponseDto(workspace, member.role as WorkspaceRole, memberCount);
  }

  async updateWorkspace(id: string, updateWorkspaceDto: UpdateWorkspaceDto, userId: string): Promise<WorkspaceResponseDto> {
    const workspace = await this.workspaceRepository.findById(id);
    if (!workspace) {
      throw new NotFoundException('워크스페이스를 찾을 수 없습니다.');
    }

    // 소유자 권한 확인
    const memberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(id, userId);
    if (!memberData) {
      throw new ForbiddenException('워크스페이스를 수정할 권한이 없습니다.');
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
    
    if (!member.canManageMembers()) {
      throw new ForbiddenException('워크스페이스를 수정할 권한이 없습니다.');
    }

    // 슬러그 변경 시 중복 확인
    if (updateWorkspaceDto.slug && updateWorkspaceDto.slug !== workspace.slug) {
      const existingWorkspace = await this.workspaceRepository.findBySlug(updateWorkspaceDto.slug);
      if (existingWorkspace) {
        throw new ConflictException('이미 사용 중인 슬러그입니다.');
      }
    }

    // 워크스페이스 업데이트
    if (updateWorkspaceDto.name) {
      workspace.updateName(updateWorkspaceDto.name);
    }
    if (updateWorkspaceDto.description !== undefined) {
      workspace.updateDescription(updateWorkspaceDto.description);
    }
    if (updateWorkspaceDto.slug) {
      workspace.updateSlug(updateWorkspaceDto.slug);
    }

    const updatedWorkspace = await this.workspaceRepository.update(id, workspace);
    const memberCount = await this.workspaceMemberRepository.countByWorkspace(id);

    return this.mapToWorkspaceResponseDto(updatedWorkspace, member.getRole(), memberCount);
  }

  async deleteWorkspace(id: string, userId: string): Promise<void> {
    const workspace = await this.workspaceRepository.findById(id);
    if (!workspace) {
      throw new NotFoundException('워크스페이스를 찾을 수 없습니다.');
    }

    // 소유자 권한 확인
    const memberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(id, userId);
    if (!memberData) {
      throw new ForbiddenException('워크스페이스를 삭제할 권한이 없습니다.');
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
    
    if (!member.isOwner()) {
      throw new ForbiddenException('워크스페이스를 삭제할 권한이 없습니다.');
    }

    await this.workspaceRepository.delete(id);
  }

  async addMember(workspaceId: string, addMemberDto: AddMemberDto, userId: string): Promise<WorkspaceMemberResponseDto> {
    const workspace = await this.workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new NotFoundException('워크스페이스를 찾을 수 없습니다.');
    }

    // 멤버 관리 권한 확인
    const currentMemberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, userId);
    if (!currentMemberData) {
      throw new ForbiddenException('멤버를 추가할 권한이 없습니다.');
    }
    
    const currentMember = new WorkspaceMember(
      currentMemberData.id,
      currentMemberData.workspaceId,
      currentMemberData.userId,
      currentMemberData.role as WorkspaceRole,
      currentMemberData.isActive,
      currentMemberData.joinedAt,
      currentMemberData.createdAt,
      currentMemberData.updatedAt
    );
    
    if (!currentMember.canManageMembers()) {
      throw new ForbiddenException('멤버를 추가할 권한이 없습니다.');
    }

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

    const member = WorkspaceMember.create(workspaceId, addMemberDto.userId, addMemberDto.role);
    const createdMember = await this.workspaceMemberRepository.create(member);

    return this.mapToWorkspaceMemberResponseDto(createdMember, user);
  }

  async updateMemberRole(workspaceId: string, memberUserId: string, updateMemberRoleDto: UpdateMemberRoleDto, userId: string): Promise<WorkspaceMemberResponseDto> {
    const workspace = await this.workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new NotFoundException('워크스페이스를 찾을 수 없습니다.');
    }

    // 멤버 관리 권한 확인
    const currentMemberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, userId);
    if (!currentMemberData) {
      throw new ForbiddenException('멤버 역할을 변경할 권한이 없습니다.');
    }
    
    const currentMember = new WorkspaceMember(
      currentMemberData.id,
      currentMemberData.workspaceId,
      currentMemberData.userId,
      currentMemberData.role as WorkspaceRole,
      currentMemberData.isActive,
      currentMemberData.joinedAt,
      currentMemberData.createdAt,
      currentMemberData.updatedAt
    );
    
    if (!currentMember.canManageMembers()) {
      throw new ForbiddenException('멤버 역할을 변경할 권한이 없습니다.');
    }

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

    targetMember.updateRole(updateMemberRoleDto.role);
    const updatedMember = await this.workspaceMemberRepository.update(targetMember.id, targetMember);

    const user = await this.userRepository.findById(memberUserId);
    return this.mapToWorkspaceMemberResponseDto(updatedMember, user);
  }

  async removeMember(workspaceId: string, memberUserId: string, userId: string): Promise<void> {
    const workspace = await this.workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new NotFoundException('워크스페이스를 찾을 수 없습니다.');
    }

    // 멤버 관리 권한 확인
    const currentMemberData = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, userId);
    if (!currentMemberData) {
      throw new ForbiddenException('멤버를 제거할 권한이 없습니다.');
    }
    
    const currentMember = new WorkspaceMember(
      currentMemberData.id,
      currentMemberData.workspaceId,
      currentMemberData.userId,
      currentMemberData.role as WorkspaceRole,
      currentMemberData.isActive,
      currentMemberData.joinedAt,
      currentMemberData.createdAt,
      currentMemberData.updatedAt
    );
    
    if (!currentMember.canManageMembers()) {
      throw new ForbiddenException('멤버를 제거할 권한이 없습니다.');
    }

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

    await this.workspaceMemberRepository.delete(targetMember.id);
  }

  async getWorkspaceMembers(workspaceId: string, userId: string): Promise<WorkspaceMemberResponseDto[]> {
    const workspace = await this.workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new NotFoundException('워크스페이스를 찾을 수 없습니다.');
    }

    // 워크스페이스 접근 권한 확인
    const member = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, userId);
    if (!member) {
      throw new ForbiddenException('워크스페이스에 접근할 권한이 없습니다.');
    }

    const members = await this.workspaceMemberRepository.findByWorkspace(workspaceId);
    
    const memberResponses = await Promise.all(
      members.map(async (member) => {
        const user = await this.userRepository.findById(member.userId);
        return this.mapToWorkspaceMemberResponseDto(member, user);
      })
    );

    return memberResponses;
  }

  private async createDefaultWorkspace(userId: string, userName: string): Promise<WorkspaceResponseDto> {
    try {
      console.log(`기본 워크스페이스 생성 시작 - 사용자: ${userId}, 이름: ${userName}`);
      
      // 기본 워크스페이스 이름과 슬러그 생성
      const workspaceName = `${userName}의 워크스페이스`;
      const workspaceSlug = this.generateSlugFromName(workspaceName);
      
      console.log(`워크스페이스 이름: ${workspaceName}, 슬러그: ${workspaceSlug}`);
      
      // 슬러그 중복 확인 및 수정
      let finalSlug = workspaceSlug;
      let counter = 1;
      while (await this.workspaceRepository.findBySlug(finalSlug)) {
        finalSlug = `${workspaceSlug}-${counter}`;
        counter++;
        console.log(`슬러그 중복으로 변경: ${finalSlug}`);
      }

      console.log(`최종 슬러그: ${finalSlug}`);

      return await this.transactionUtil.execute(async (tx) => {
        try {
          console.log('트랜잭션 시작');
          
          // 워크스페이스 생성
          const workspace = Workspace.create(
            workspaceName,
            '개인 워크스페이스입니다.',
            finalSlug,
            userId
          );

          console.log('워크스페이스 엔티티 생성 완료:', workspace);

          const createdWorkspace = await this.workspaceRepository.create(workspace.toDrizzle());
          console.log('워크스페이스 저장 완료:', createdWorkspace);

          // 소유자로 멤버 추가
          const ownerMember = WorkspaceMember.create(
            createdWorkspace.id,
            userId,
            WorkspaceRole.OWNER
          );

          console.log('워크스페이스 멤버 엔티티 생성 완료:', ownerMember);

          await this.workspaceMemberRepository.create(ownerMember.toDrizzle());
          console.log('워크스페이스 멤버 저장 완료');

          console.log(`기본 워크스페이스 생성 완료: ${createdWorkspace.name} (${createdWorkspace.slug})`);

          const response = this.mapToWorkspaceResponseDto(createdWorkspace, WorkspaceRole.OWNER, 1);
          console.log('응답 DTO 생성 완료:', response);

          return response;
        } catch (txError) {
          console.error('트랜잭션 내부 오류:', txError);
          throw txError;
        }
      });
    } catch (error) {
      console.error('기본 워크스페이스 생성 중 오류 발생:', error);
      console.error('오류 상세 정보:', {
        message: error.message,
        stack: error.stack,
        name: error.name,
        userId,
        userName,
      });
      throw error;
    }
  }

  private generateSlugFromName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9가-힣\s]/g, '') // 한글, 영문, 숫자, 공백만 유지
      .replace(/\s+/g, '-') // 공백을 하이픈으로 변경
      .replace(/-+/g, '-') // 연속된 하이픈을 하나로 변경
      .replace(/^-|-$/g, ''); // 앞뒤 하이픈 제거
  }

  private mapToWorkspaceResponseDto(
    workspace: any,
    userRole: WorkspaceRole | null,
    memberCount: number
  ): WorkspaceResponseDto {
    return {
      id: workspace.id,
      name: workspace.name,
      description: workspace.description,
      slug: workspace.slug,
      isActive: workspace.isActive,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
      userRole,
      memberCount,
    };
  }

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