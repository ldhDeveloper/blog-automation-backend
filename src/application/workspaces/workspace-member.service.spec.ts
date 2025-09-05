import { Test, TestingModule } from '@nestjs/testing';
import { WorkspaceMemberService } from './workspace-member.service';
import { WorkspaceMemberRepository, WorkspaceRepository, UserRepository } from '../../infrastructure/database/repositories';
import { TransactionUtil } from '../../infrastructure/database/utils/transaction.util';
import { WorkspaceRole } from '../../domain/entities';
import { AddMemberDto, UpdateMemberRoleDto } from './dto';

describe('WorkspaceMemberService', () => {
  let service: WorkspaceMemberService;
  let workspaceMemberRepository: jest.Mocked<WorkspaceMemberRepository>;
  let workspaceRepository: jest.Mocked<WorkspaceRepository>;
  let userRepository: jest.Mocked<UserRepository>;
  let transactionUtil: jest.Mocked<TransactionUtil>;

  const mockWorkspace = {
    id: 'workspace-1',
    name: 'Test Workspace',
    description: 'Test Description',
    slug: 'test-workspace',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockMember = {
    id: 'member-1',
    workspaceId: 'workspace-1',
    userId: 'user-1',
    role: WorkspaceRole.OWNER,
    isActive: true,
    joinedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
    avatar: null,
    bio: null,
    phone: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockWorkspaceMemberRepository = {
      findByWorkspaceAndUser: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByWorkspace: jest.fn(),
      countByWorkspace: jest.fn(),
      hasOwner: jest.fn(),
    };

    const mockWorkspaceRepository = {
      findById: jest.fn(),
    };

    const mockUserRepository = {
      findById: jest.fn(),
    };

    const mockTransactionUtil = {
      execute: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkspaceMemberService,
        {
          provide: WorkspaceMemberRepository,
          useValue: mockWorkspaceMemberRepository,
        },
        {
          provide: WorkspaceRepository,
          useValue: mockWorkspaceRepository,
        },
        {
          provide: UserRepository,
          useValue: mockUserRepository,
        },
        {
          provide: TransactionUtil,
          useValue: mockTransactionUtil,
        },
      ],
    }).compile();

    service = module.get<WorkspaceMemberService>(WorkspaceMemberService);
    workspaceMemberRepository = module.get(WorkspaceMemberRepository);
    workspaceRepository = module.get(WorkspaceRepository);
    userRepository = module.get(UserRepository);
    transactionUtil = module.get(TransactionUtil);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('addMember', () => {
    it('should add member if user has permission', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';
      const addMemberDto: AddMemberDto = {
        userId: 'user-2',
        role: WorkspaceRole.EDITOR,
      };

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValueOnce(null);
      userRepository.findById.mockResolvedValue(mockUser);
      workspaceMemberRepository.create.mockResolvedValue(mockMember);

      const result = await service.addMember(workspaceId, addMemberDto, userId);

      expect(workspaceRepository.findById).toHaveBeenCalledWith(workspaceId);
      expect(workspaceMemberRepository.findByWorkspaceAndUser).toHaveBeenCalledWith(workspaceId, userId);
      expect(workspaceMemberRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId,
          userId: addMemberDto.userId,
          role: addMemberDto.role,
        })
      );
      expect(result).toBeDefined();
    });

    it('should throw ForbiddenException if user does not have permission', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';
      const addMemberDto: AddMemberDto = {
        userId: 'user-2',
        role: WorkspaceRole.EDITOR,
      };

      const nonManagerMember = {
        ...mockMember,
        role: WorkspaceRole.VIEWER,
      };

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(nonManagerMember);

      await expect(service.addMember(workspaceId, addMemberDto, userId)).rejects.toThrow(
        '멤버를 추가할 권한이 없습니다.'
      );
    });
  });

  describe('updateMemberRole', () => {
    it('should update member role if user has permission', async () => {
      const workspaceId = 'workspace-1';
      const memberId = 'member-1';
      const userId = 'user-1';
      const updateMemberRoleDto: UpdateMemberRoleDto = {
        role: WorkspaceRole.ADMIN,
      };

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      workspaceMemberRepository.findById.mockResolvedValue(mockMember);
      workspaceMemberRepository.update.mockResolvedValue(mockMember);

      const result = await service.updateMemberRole(workspaceId, memberId, updateMemberRoleDto, userId);

      expect(workspaceMemberRepository.update).toHaveBeenCalledWith(memberId, { role: updateMemberRoleDto.role });
      expect(result).toBeDefined();
    });

    it('should throw ForbiddenException if user does not have permission', async () => {
      const workspaceId = 'workspace-1';
      const memberId = 'member-1';
      const userId = 'user-1';
      const updateMemberRoleDto: UpdateMemberRoleDto = {
        role: WorkspaceRole.ADMIN,
      };

      const nonManagerMember = {
        ...mockMember,
        role: WorkspaceRole.VIEWER,
      };

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(nonManagerMember);

      await expect(service.updateMemberRole(workspaceId, memberId, updateMemberRoleDto, userId)).rejects.toThrow(
        '멤버 역할을 변경할 권한이 없습니다.'
      );
    });
  });

  describe('removeMember', () => {
    it('should remove member if user has permission', async () => {
      const workspaceId = 'workspace-1';
      const memberId = 'member-1';
      const userId = 'user-1';

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      workspaceMemberRepository.findById.mockResolvedValue(mockMember);
      workspaceMemberRepository.delete.mockResolvedValue(true);

      await service.removeMember(workspaceId, memberId, userId);

      expect(workspaceMemberRepository.delete).toHaveBeenCalledWith(memberId);
    });

    it('should throw ForbiddenException if user does not have permission', async () => {
      const workspaceId = 'workspace-1';
      const memberId = 'member-1';
      const userId = 'user-1';

      const nonManagerMember = {
        ...mockMember,
        role: WorkspaceRole.VIEWER,
      };

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(nonManagerMember);

      await expect(service.removeMember(workspaceId, memberId, userId)).rejects.toThrow(
        '멤버를 제거할 권한이 없습니다.'
      );
    });
  });

  describe('getWorkspaceMembers', () => {
    it('should return workspace members if user has permission', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      workspaceMemberRepository.findByWorkspace.mockResolvedValue([mockMember]);

      const result = await service.getWorkspaceMembers(workspaceId, userId);

      expect(workspaceMemberRepository.findByWorkspace).toHaveBeenCalledWith(workspaceId);
      expect(result).toHaveLength(1);
    });

    it('should throw ForbiddenException if user does not have permission', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(null);

      await expect(service.getWorkspaceMembers(workspaceId, userId)).rejects.toThrow(
        '워크스페이스에 접근할 권한이 없습니다.'
      );
    });
  });
});
