import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { WorkspaceMemberService } from './workspace-member.service';
import { WorkspaceMemberRepository, UserRepository } from '../../infrastructure/database/repositories';
import { WorkspaceMember, WorkspaceRole } from '../../domain/entities';
import { AddMemberDto, UpdateMemberRoleDto } from './dto';
import { TransactionUtil } from '../../infrastructure/database/utils/transaction.util';

describe('WorkspaceMemberService', () => {
  let service: WorkspaceMemberService;
  let workspaceMemberRepository: jest.Mocked<WorkspaceMemberRepository>;
  let userRepository: jest.Mocked<UserRepository>;
  let transactionUtil: jest.Mocked<TransactionUtil>;

  const mockWorkspaceId = 'workspace-1';
  const mockUserId = 'user-1';
  const mockMemberUserId = 'user-2';

  const mockUser = {
    id: mockUserId,
    name: 'Test User',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockMember = {
    id: 'member-1',
    workspaceId: mockWorkspaceId,
    userId: mockUserId,
    role: WorkspaceRole.ADMIN,
    isActive: true,
    joinedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockWorkspaceMemberRepository = {
      findByWorkspaceAndUser: jest.fn(),
      findByWorkspace: jest.fn(),
      hasOwner: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deactivate: jest.fn(),
      activate: jest.fn(),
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
    userRepository = module.get(UserRepository);
    transactionUtil = module.get(TransactionUtil);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('addMember', () => {
    const addMemberDto: AddMemberDto = {
      userId: mockMemberUserId,
      role: WorkspaceRole.MEMBER,
    };

    it('새로운 멤버를 성공적으로 추가한다', async () => {
      // Given
      const mockNewMember = { ...mockMember, userId: mockMemberUserId };
      const mockNewUser = { ...mockUser, id: mockMemberUserId };

      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember) // 현재 사용자 권한 확인
        .mockResolvedValueOnce(null); // 기존 멤버 확인

      userRepository.findById.mockResolvedValue(mockNewUser);
      workspaceMemberRepository.hasOwner.mockResolvedValue(false);
      transactionUtil.execute.mockImplementation(async (callback) => {
        const mockCreatedMember = { ...mockNewMember };
        workspaceMemberRepository.create.mockResolvedValue(mockCreatedMember);
        return callback({});
      });

      // When
      const result = await service.addMember(mockWorkspaceId, addMemberDto, mockUserId);

      // Then
      expect(result).toEqual({
        id: mockNewMember.id,
        workspaceId: mockNewMember.workspaceId,
        userId: mockNewMember.userId,
        role: mockNewMember.role,
        isActive: mockNewMember.isActive,
        joinedAt: mockNewMember.joinedAt,
        createdAt: mockNewMember.createdAt,
        updatedAt: mockNewMember.updatedAt,
        userName: mockNewUser.name,
        userEmail: mockNewUser.email,
      });
    });

    it('사용자가 존재하지 않으면 NotFoundException을 던진다', async () => {
      // Given
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      userRepository.findById.mockResolvedValue(null);

      // When & Then
      await expect(service.addMember(mockWorkspaceId, addMemberDto, mockUserId))
        .rejects.toThrow(NotFoundException);
    });

    it('이미 멤버인 경우 ConflictException을 던진다', async () => {
      // Given
      const existingMember = { ...mockMember, userId: mockMemberUserId };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember) // 현재 사용자 권한 확인
        .mockResolvedValueOnce(existingMember); // 기존 멤버 확인

      userRepository.findById.mockResolvedValue(mockUser);

      // When & Then
      await expect(service.addMember(mockWorkspaceId, addMemberDto, mockUserId))
        .rejects.toThrow(ConflictException);
    });

    it('소유자 역할 추가 시 이미 소유자가 있으면 ConflictException을 던진다', async () => {
      // Given
      const ownerDto = { ...addMemberDto, role: WorkspaceRole.OWNER };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(null);
      
      userRepository.findById.mockResolvedValue(mockUser);
      workspaceMemberRepository.hasOwner.mockResolvedValue(true);

      // When & Then
      await expect(service.addMember(mockWorkspaceId, ownerDto, mockUserId))
        .rejects.toThrow(ConflictException);
    });
  });

  describe('updateMemberRole', () => {
    const updateMemberRoleDto: UpdateMemberRoleDto = {
      role: WorkspaceRole.ADMIN,
    };

    it('멤버 역할을 성공적으로 변경한다', async () => {
      // Given
      const targetMemberData = { ...mockMember, userId: mockMemberUserId };
      const updatedMember = { ...targetMemberData, role: WorkspaceRole.ADMIN };

      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember) // 현재 사용자 권한 확인
        .mockResolvedValueOnce(targetMemberData); // 대상 멤버 확인

      workspaceMemberRepository.hasOwner.mockResolvedValue(false);
      transactionUtil.execute.mockImplementation(async (callback) => {
        workspaceMemberRepository.update.mockResolvedValue(updatedMember);
        return callback({});
      });
      userRepository.findById.mockResolvedValue(mockUser);

      // When
      const result = await service.updateMemberRole(
        mockWorkspaceId,
        mockMemberUserId,
        updateMemberRoleDto,
        mockUserId
      );

      // Then
      expect(result.role).toBe(WorkspaceRole.ADMIN);
    });

    it('대상 멤버가 존재하지 않으면 NotFoundException을 던진다', async () => {
      // Given
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(null);

      // When & Then
      await expect(service.updateMemberRole(
        mockWorkspaceId,
        mockMemberUserId,
        updateMemberRoleDto,
        mockUserId
      )).rejects.toThrow(NotFoundException);
    });

    it('소유자의 역할을 변경하려 하면 ForbiddenException을 던진다', async () => {
      // Given
      const ownerMemberData = { ...mockMember, role: WorkspaceRole.OWNER };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(ownerMemberData);

      // When & Then
      await expect(service.updateMemberRole(
        mockWorkspaceId,
        mockMemberUserId,
        updateMemberRoleDto,
        mockUserId
      )).rejects.toThrow(ForbiddenException);
    });

    it('소유자로 변경 시 이미 소유자가 있으면 ConflictException을 던진다', async () => {
      // Given
      const ownerDto = { role: WorkspaceRole.OWNER };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(mockMember);
      
      workspaceMemberRepository.hasOwner.mockResolvedValue(true);

      // When & Then
      await expect(service.updateMemberRole(
        mockWorkspaceId,
        mockMemberUserId,
        ownerDto,
        mockUserId
      )).rejects.toThrow(ConflictException);
    });
  });

  describe('removeMember', () => {
    it('멤버를 성공적으로 제거한다', async () => {
      // Given
      const targetMemberData = { ...mockMember, userId: mockMemberUserId };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(targetMemberData);
      
      workspaceMemberRepository.delete.mockResolvedValue(undefined);

      // When
      await service.removeMember(mockWorkspaceId, mockMemberUserId, mockUserId);

      // Then
      expect(workspaceMemberRepository.delete).toHaveBeenCalledWith(targetMemberData.id);
    });

    it('대상 멤버가 존재하지 않으면 NotFoundException을 던진다', async () => {
      // Given
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(null);

      // When & Then
      await expect(service.removeMember(mockWorkspaceId, mockMemberUserId, mockUserId))
        .rejects.toThrow(NotFoundException);
    });

    it('소유자를 제거하려 하면 ForbiddenException을 던진다', async () => {
      // Given
      const ownerMemberData = { ...mockMember, role: WorkspaceRole.OWNER };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(ownerMemberData);

      // When & Then
      await expect(service.removeMember(mockWorkspaceId, mockMemberUserId, mockUserId))
        .rejects.toThrow(ForbiddenException);
    });

    it('자신을 제거하려 하면 ForbiddenException을 던진다', async () => {
      // Given
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(mockMember);

      // When & Then
      await expect(service.removeMember(mockWorkspaceId, mockUserId, mockUserId))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('getWorkspaceMembers', () => {
    it('워크스페이스 멤버 목록을 성공적으로 조회한다', async () => {
      // Given
      const members = [mockMember];
      
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      workspaceMemberRepository.findByWorkspace.mockResolvedValue(members);
      userRepository.findById.mockResolvedValue(mockUser);

      // When
      const result = await service.getWorkspaceMembers(mockWorkspaceId, mockUserId);

      // Then
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: mockMember.id,
        workspaceId: mockMember.workspaceId,
        userId: mockMember.userId,
        role: mockMember.role,
        isActive: mockMember.isActive,
        joinedAt: mockMember.joinedAt,
        createdAt: mockMember.createdAt,
        updatedAt: mockMember.updatedAt,
        userName: mockUser.name,
        userEmail: mockUser.email,
      });
    });
  });

  describe('getMember', () => {
    it('특정 멤버 정보를 성공적으로 조회한다', async () => {
      // Given
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember) // 권한 확인
        .mockResolvedValueOnce(mockMember); // 대상 멤버 조회
      
      userRepository.findById.mockResolvedValue(mockUser);

      // When
      const result = await service.getMember(mockWorkspaceId, mockMemberUserId, mockUserId);

      // Then
      expect(result).toEqual({
        id: mockMember.id,
        workspaceId: mockMember.workspaceId,
        userId: mockMember.userId,
        role: mockMember.role,
        isActive: mockMember.isActive,
        joinedAt: mockMember.joinedAt,
        createdAt: mockMember.createdAt,
        updatedAt: mockMember.updatedAt,
        userName: mockUser.name,
        userEmail: mockUser.email,
      });
    });

    it('대상 멤버가 존재하지 않으면 NotFoundException을 던진다', async () => {
      // Given
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(null);

      // When & Then
      await expect(service.getMember(mockWorkspaceId, mockMemberUserId, mockUserId))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('deactivateMember', () => {
    it('멤버를 성공적으로 비활성화한다', async () => {
      // Given
      const targetMemberData = { ...mockMember, userId: mockMemberUserId };
      const deactivatedMember = { ...targetMemberData, isActive: false };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(targetMemberData);
      
      workspaceMemberRepository.deactivate.mockResolvedValue(deactivatedMember);
      userRepository.findById.mockResolvedValue(mockUser);

      // When
      const result = await service.deactivateMember(mockWorkspaceId, mockMemberUserId, mockUserId);

      // Then
      expect(result.isActive).toBe(false);
      expect(workspaceMemberRepository.deactivate).toHaveBeenCalledWith(targetMemberData.id);
    });

    it('소유자를 비활성화하려 하면 ForbiddenException을 던진다', async () => {
      // Given
      const ownerMemberData = { ...mockMember, role: WorkspaceRole.OWNER };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(ownerMemberData);

      // When & Then
      await expect(service.deactivateMember(mockWorkspaceId, mockMemberUserId, mockUserId))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('activateMember', () => {
    it('멤버를 성공적으로 활성화한다', async () => {
      // Given
      const targetMemberData = { ...mockMember, userId: mockMemberUserId, isActive: false };
      const activatedMember = { ...targetMemberData, isActive: true };
      
      workspaceMemberRepository.findByWorkspaceAndUser
        .mockResolvedValueOnce(mockMember)
        .mockResolvedValueOnce(targetMemberData);
      
      workspaceMemberRepository.activate.mockResolvedValue(activatedMember);
      userRepository.findById.mockResolvedValue(mockUser);

      // When
      const result = await service.activateMember(mockWorkspaceId, mockMemberUserId, mockUserId);

      // Then
      expect(result.isActive).toBe(true);
      expect(workspaceMemberRepository.activate).toHaveBeenCalledWith(targetMemberData.id);
    });
  });

  describe('getMemberWithPermissionCheck', () => {
    it('권한이 있는 멤버를 반환한다', async () => {
      // Given
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);

      // When
      const result = await service['getMemberWithPermissionCheck'](
        mockWorkspaceId,
        mockUserId,
        'canViewMembers'
      );

      // Then
      expect(result).toBeInstanceOf(WorkspaceMember);
    });

    it('멤버가 존재하지 않으면 ForbiddenException을 던진다', async () => {
      // Given
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(null);

      // When & Then
      await expect(service['getMemberWithPermissionCheck'](
        mockWorkspaceId,
        mockUserId,
        'canViewMembers'
      )).rejects.toThrow(ForbiddenException);
    });
  });
});