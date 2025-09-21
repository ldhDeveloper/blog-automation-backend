import { Test, TestingModule } from '@nestjs/testing';
import { WorkspacesController } from './workspaces.controller';
import { WorkspacesService } from './workspaces.service';
import { CreateWorkspaceDto, UpdateWorkspaceDto } from '../application/workspaces/dto';
import { WorkspaceRole } from '../domain/entities';
import { WorkspaceMemberRepository } from '../infrastructure/database/repositories';

describe('WorkspacesController', () => {
  let controller: WorkspacesController;
  let service: jest.Mocked<WorkspacesService>;

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    name: 'Test User',
  };

  const mockWorkspace = {
    id: 'workspace-1',
    name: 'Test Workspace',
    description: 'Test Description',
    slug: 'test-workspace',
    userRole: WorkspaceRole.OWNER,
    memberCount: 1,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockWorkspacesService = {
      createWorkspace: jest.fn(),
      findAllWorkspaces: jest.fn(),
      findWorkspaceById: jest.fn(),
      updateWorkspace: jest.fn(),
      deleteWorkspace: jest.fn(),
      addMember: jest.fn(),
      updateMemberRole: jest.fn(),
      removeMember: jest.fn(),
      getWorkspaceMembers: jest.fn(),
    };

    const mockWorkspaceMemberRepository = {
      findByWorkspaceAndUser: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [WorkspacesController],
      providers: [
        {
          provide: WorkspacesService,
          useValue: mockWorkspacesService,
        },
        {
          provide: WorkspaceMemberRepository,
          useValue: mockWorkspaceMemberRepository,
        },
      ],
    }).compile();

    controller = module.get<WorkspacesController>(WorkspacesController);
    service = module.get(WorkspacesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createWorkspace', () => {
    it('should create a new workspace', async () => {
      const createWorkspaceDto: CreateWorkspaceDto = {
        name: 'Test Workspace',
        description: 'Test Description',
        slug: 'test-workspace',
      };

      service.createWorkspace.mockResolvedValue(mockWorkspace);

      const result = await controller.createWorkspace(createWorkspaceDto, mockUser);

      expect(service.createWorkspace).toHaveBeenCalledWith(createWorkspaceDto, mockUser.id);
      expect(result).toEqual(mockWorkspace);
    });
  });

  describe('findAllWorkspaces', () => {
    it('should return all user workspaces', async () => {
      const workspaces = [mockWorkspace];

      service.findAllWorkspaces.mockResolvedValue(workspaces);

      const result = await controller.findAllWorkspaces(mockUser);

      expect(service.findAllWorkspaces).toHaveBeenCalledWith(mockUser.id);
      expect(result).toEqual(workspaces);
    });
  });

  describe('findWorkspaceById', () => {
    it('should return workspace by id', async () => {
      const workspaceId = 'workspace-1';

      service.findWorkspaceById.mockResolvedValue(mockWorkspace);

      const result = await controller.findWorkspaceById(workspaceId, mockUser);

      expect(service.findWorkspaceById).toHaveBeenCalledWith(workspaceId, mockUser.id);
      expect(result).toEqual(mockWorkspace);
    });
  });

  describe('updateWorkspace', () => {
    it('should update workspace', async () => {
      const workspaceId = 'workspace-1';
      const updateWorkspaceDto: UpdateWorkspaceDto = {
        name: 'Updated Workspace',
      };

      const updatedWorkspace = { ...mockWorkspace, name: 'Updated Workspace' };

      service.updateWorkspace.mockResolvedValue(updatedWorkspace);

      const result = await controller.updateWorkspace(workspaceId, updateWorkspaceDto, mockUser);

      expect(service.updateWorkspace).toHaveBeenCalledWith(workspaceId, updateWorkspaceDto, mockUser.id);
      expect(result).toEqual(updatedWorkspace);
    });
  });

  describe('deleteWorkspace', () => {
    it('should delete workspace', async () => {
      const workspaceId = 'workspace-1';

      service.deleteWorkspace.mockResolvedValue(undefined);

      await controller.deleteWorkspace(workspaceId, mockUser);

      expect(service.deleteWorkspace).toHaveBeenCalledWith(workspaceId, mockUser.id);
    });
  });
});