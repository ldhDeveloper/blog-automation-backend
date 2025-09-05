import { Test, TestingModule } from '@nestjs/testing';
import { WorkspacesService } from './workspaces.service';
import { WorkspaceRepository, WorkspaceMemberRepository, UserRepository } from '../infrastructure/database/repositories';
import { TransactionUtil } from '../infrastructure/database/utils/transaction.util';
import { Workspace, WorkspaceMember, WorkspaceRole } from '../domain/entities';
import { CreateWorkspaceDto } from '../application/workspaces/dto';

describe('WorkspacesService', () => {
  let service: WorkspacesService;
  let workspaceRepository: jest.Mocked<WorkspaceRepository>;
  let workspaceMemberRepository: jest.Mocked<WorkspaceMemberRepository>;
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
    const mockWorkspaceRepository = {
      findBySlug: jest.fn(),
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByUserId: jest.fn(),
    };

    const mockWorkspaceMemberRepository = {
      findByWorkspaceAndUser: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByWorkspace: jest.fn(),
      countByWorkspace: jest.fn(),
      hasOwner: jest.fn(),
    };

    const mockUserRepository = {
      findById: jest.fn(),
    };

    const mockTransactionUtil = {
      execute: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkspacesService,
        {
          provide: WorkspaceRepository,
          useValue: mockWorkspaceRepository,
        },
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

    service = module.get<WorkspacesService>(WorkspacesService);
    workspaceRepository = module.get(WorkspaceRepository);
    workspaceMemberRepository = module.get(WorkspaceMemberRepository);
    userRepository = module.get(UserRepository);
    transactionUtil = module.get(TransactionUtil);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createWorkspace', () => {
    it('should create workspace and add owner as member', async () => {
      const createWorkspaceDto: CreateWorkspaceDto = {
        name: 'Test Workspace',
        description: 'Test Description',
        slug: 'test-workspace',
      };

      const userId = 'user-1';

      workspaceRepository.findBySlug.mockResolvedValue(null);
      transactionUtil.execute.mockImplementation(async (callback) => {
        return callback({} as any);
      });
      workspaceRepository.create.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.create.mockResolvedValue(mockMember);

      const result = await service.createWorkspace(createWorkspaceDto, userId);

      expect(workspaceRepository.findBySlug).toHaveBeenCalledWith('test-workspace');
      expect(workspaceRepository.create).toHaveBeenCalled();
      expect(workspaceMemberRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: 'workspace-1',
          userId: 'user-1',
          role: WorkspaceRole.OWNER,
        })
      );
      expect(result).toEqual(
        expect.objectContaining({
          id: 'workspace-1',
          name: 'Test Workspace',
          slug: 'test-workspace',
          userRole: WorkspaceRole.OWNER,
          memberCount: 1,
        })
      );
    });

    it('should throw ConflictException if slug already exists', async () => {
      const createWorkspaceDto: CreateWorkspaceDto = {
        name: 'Test Workspace',
        description: 'Test Description',
        slug: 'existing-workspace',
      };

      const userId = 'user-1';

      workspaceRepository.findBySlug.mockResolvedValue(mockWorkspace);

      await expect(service.createWorkspace(createWorkspaceDto, userId)).rejects.toThrow(
        '이미 사용 중인 슬러그입니다.'
      );
    });
  });

  describe('findAllWorkspaces', () => {
    it('should return user workspaces with member info', async () => {
      const userId = 'user-1';

      workspaceRepository.findByUserId.mockResolvedValue([mockWorkspace]);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      workspaceMemberRepository.countByWorkspace.mockResolvedValue(1);

      const result = await service.findAllWorkspaces(userId);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(
        expect.objectContaining({
          id: 'workspace-1',
          name: 'Test Workspace',
          userRole: WorkspaceRole.OWNER,
          memberCount: 1,
        })
      );
    });
  });

  describe('findWorkspaceById', () => {
    it('should return workspace if user is member', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      workspaceMemberRepository.countByWorkspace.mockResolvedValue(1);

      const result = await service.findWorkspaceById(workspaceId, userId);

      expect(result).toEqual(
        expect.objectContaining({
          id: 'workspace-1',
          name: 'Test Workspace',
          userRole: WorkspaceRole.OWNER,
          memberCount: 1,
        })
      );
    });

    it('should throw NotFoundException if workspace not found', async () => {
      const workspaceId = 'non-existent';
      const userId = 'user-1';

      workspaceRepository.findById.mockResolvedValue(null);

      await expect(service.findWorkspaceById(workspaceId, userId)).rejects.toThrow(
        '워크스페이스를 찾을 수 없습니다.'
      );
    });

    it('should throw ForbiddenException if user is not member', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(null);

      await expect(service.findWorkspaceById(workspaceId, userId)).rejects.toThrow(
        '워크스페이스에 접근할 권한이 없습니다.'
      );
    });
  });

  describe('deleteWorkspace', () => {
    it('should delete workspace if user is owner', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(mockMember);
      workspaceRepository.delete.mockResolvedValue(true);

      await service.deleteWorkspace(workspaceId, userId);

      expect(workspaceRepository.delete).toHaveBeenCalledWith(workspaceId);
    });

    it('should throw ForbiddenException if user is not owner', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';

      const nonOwnerMember = {
        ...mockMember,
        role: WorkspaceRole.EDITOR,
      };

      workspaceRepository.findById.mockResolvedValue(mockWorkspace);
      workspaceMemberRepository.findByWorkspaceAndUser.mockResolvedValue(nonOwnerMember);

      await expect(service.deleteWorkspace(workspaceId, userId)).rejects.toThrow(
        '워크스페이스를 삭제할 권한이 없습니다.'
      );
    });
  });
});