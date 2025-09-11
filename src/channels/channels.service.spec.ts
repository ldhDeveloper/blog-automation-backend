import { Test, TestingModule } from '@nestjs/testing';
import { ChannelsService } from './channels.service';
import { ChannelRepository } from '../infrastructure/repositories/channel.repository';
import { WorkspaceMemberRepository } from '../infrastructure/database/repositories/workspace-member.repository';
import { EncryptionService } from './services/encryption.service';
import { WordPressValidationService } from './services/wordpress-validation.service';
import { Channel } from '../domain/entities/channel.entity';
import { ChannelPlatform, ChannelStatus } from '../domain/entities/channel.entity';
import { CreateChannelDto } from './dto/channel.dto';

describe('ChannelsService', () => {
  let service: ChannelsService;
  let channelRepository: jest.Mocked<ChannelRepository>;
  let workspaceMemberRepository: jest.Mocked<WorkspaceMemberRepository>;
  let encryptionService: jest.Mocked<EncryptionService>;
  let wordPressValidationService: jest.Mocked<WordPressValidationService>;

  const mockChannel = new Channel(
    'channel-1',
    'Test Channel',
    ChannelPlatform.WORDPRESS,
    'workspace-1',
    'encrypted-credentials-string' as any,
    ChannelStatus.ACTIVE,
    true,
    new Date(),
    undefined,
    'Test description',
    {},
    new Date(),
    new Date(),
  );

  beforeEach(async () => {
    const mockChannelRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByWorkspaceId: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      updateStatus: jest.fn(),
      countByWorkspace: jest.fn(),
      toDomainEntity: jest.fn(),
      toPersistenceData: jest.fn(),
    };

    const mockWorkspaceMemberRepository = {
      findByWorkspaceAndUser: jest.fn().mockResolvedValue({
        id: 'member-1',
        workspaceId: 'workspace-1',
        userId: 'user-1',
        role: 'owner',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      findByWorkspace: jest.fn(),
      findByUser: jest.fn(),
      findByRole: jest.fn(),
      countByWorkspace: jest.fn(),
      countByUser: jest.fn(),
      deactivate: jest.fn(),
      activate: jest.fn(),
      updateRole: jest.fn(),
      findOwnersByWorkspace: jest.fn(),
      hasOwner: jest.fn(),
    };

    const mockEncryptionService = {
      encryptCredentials: jest.fn(),
      decryptCredentials: jest.fn(),
    };

    const mockWordPressValidationService = {
      validateCredentials: jest.fn(),
      getWordPressSiteInfo: jest.fn(),
      testPostCreation: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChannelsService,
        {
          provide: ChannelRepository,
          useValue: mockChannelRepository,
        },
        {
          provide: WorkspaceMemberRepository,
          useValue: mockWorkspaceMemberRepository,
        },
        {
          provide: EncryptionService,
          useValue: mockEncryptionService,
        },
        {
          provide: WordPressValidationService,
          useValue: mockWordPressValidationService,
        },
      ],
    }).compile();

    service = module.get<ChannelsService>(ChannelsService);
    channelRepository = module.get(ChannelRepository);
    encryptionService = module.get(EncryptionService);
    wordPressValidationService = module.get(WordPressValidationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createChannel', () => {
    it('새 채널을 생성한다', async () => {
      const createChannelDto: CreateChannelDto = {
        name: 'Test Channel',
        platform: ChannelPlatform.WORDPRESS,
        workspaceId: 'workspace-1',
        credentials: {
          siteUrl: 'https://example.com',
          username: 'testuser',
          password: 'testpass',
        },
      };

      const workspaceId = 'workspace-1';
      const userId = 'user-1';
      const encryptedCredentials = {} as any;

      encryptionService.encryptCredentials.mockResolvedValue(encryptedCredentials);
      wordPressValidationService.validateCredentials.mockResolvedValue(true);
      channelRepository.toPersistenceData.mockReturnValue({
        name: 'Test Channel',
        platform: 'wordpress',
        workspaceId: 'workspace-1',
        credentials: encryptedCredentials,
        status: 'active',
        isActive: true,
      } as any);
      channelRepository.create.mockResolvedValue(mockChannel as any);

      const result = await service.createChannel(createChannelDto, userId);

      expect(encryptionService.encryptCredentials).toHaveBeenCalledWith(createChannelDto.credentials);
      expect(wordPressValidationService.validateCredentials).toHaveBeenCalledWith(createChannelDto.credentials);
      expect(channelRepository.create).toHaveBeenCalled();
      expect(result).toEqual(expect.objectContaining({
        id: 'channel-1',
        name: 'Test Channel',
        platform: 'wordpress',
      }));
    });

    it('자격 증명 검증 실패 시 에러를 던진다', async () => {
      const createChannelDto: CreateChannelDto = {
        name: 'Test Channel',
        platform: ChannelPlatform.WORDPRESS,
        workspaceId: 'workspace-1',
        credentials: {
          siteUrl: 'https://example.com',
          username: 'testuser',
          password: 'wrongpass',
        },
      };

      const workspaceId = 'workspace-1';
      const userId = 'user-1';

      encryptionService.encryptCredentials.mockResolvedValue('encrypted-credentials' as any);
      wordPressValidationService.validateCredentials.mockResolvedValue(false);

      await expect(service.createChannel(createChannelDto, userId)).rejects.toThrow(
        'WordPress 자격 증명이 유효하지 않습니다.',
      );
    });
  });

  describe('getChannelsByWorkspace', () => {
    it('워크스페이스의 모든 채널을 반환한다', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';
      const channels = [mockChannel];

      channelRepository.findByWorkspaceId.mockResolvedValue(channels as any);
      channelRepository.countByWorkspace.mockResolvedValue(1);

      const result = await service.getChannelsByWorkspace(workspaceId, userId);

      expect(channelRepository.findByWorkspaceId).toHaveBeenCalledWith(workspaceId);
      expect(result).toEqual({
        channels: expect.arrayContaining([
          expect.objectContaining({
            id: 'channel-1',
            name: 'Test Channel',
            platform: 'wordpress',
          })
        ]),
        total: 1,
        workspaceId: 'workspace-1',
      });
    });
  });

  describe('getChannelById', () => {
    it('ID로 채널을 조회한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';

      channelRepository.findById.mockResolvedValue(mockChannel as any);

      const result = await service.getChannelById(channelId, userId);

      expect(channelRepository.findById).toHaveBeenCalledWith(channelId);
      expect(result).toEqual(expect.objectContaining({
        id: 'channel-1',
        name: 'Test Channel',
        platform: 'wordpress',
      }));
    });

    it('채널을 찾을 수 없으면 에러를 던진다', async () => {
      const channelId = 'non-existent';
      const userId = 'user-1';

      channelRepository.findById.mockResolvedValue(null);

      await expect(service.getChannelById(channelId, userId)).rejects.toThrow('채널을 찾을 수 없습니다.');
    });
  });

  describe('updateChannel', () => {
    it('채널을 업데이트한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';
      const updateData = {
        name: 'Updated Channel',
        credentials: {
          siteUrl: 'https://updated.com',
          username: 'newuser',
          password: 'newpass',
        },
      };

      const updatedChannel = { ...mockChannel, name: 'Updated Channel' };

      channelRepository.findById.mockResolvedValue(mockChannel as any);
      encryptionService.encryptCredentials.mockResolvedValue('new-encrypted-credentials' as any);
      wordPressValidationService.validateCredentials.mockResolvedValue(true);
      channelRepository.update.mockResolvedValue(updatedChannel as any);

      const result = await service.updateChannel(channelId, updateData, userId);

      expect(channelRepository.findById).toHaveBeenCalledWith(channelId);
      expect(encryptionService.encryptCredentials).toHaveBeenCalledWith(updateData.credentials);
      expect(wordPressValidationService.validateCredentials).toHaveBeenCalledWith(updateData.credentials);
      expect(channelRepository.update).toHaveBeenCalled();
      expect(result).toEqual(expect.objectContaining({
        id: 'channel-1',
        name: 'Updated Channel',
        platform: 'wordpress',
      }));
    });

    it('채널을 찾을 수 없으면 에러를 던진다', async () => {
      const channelId = 'non-existent';
      const userId = 'user-1';
      const updateData = { name: 'Updated Channel' };

      channelRepository.findById.mockResolvedValue(null);

      await expect(service.updateChannel(channelId, updateData, userId)).rejects.toThrow(
        '채널을 찾을 수 없습니다.',
      );
    });
  });

  describe('deleteChannel', () => {
    it('채널을 삭제한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';

      channelRepository.findById.mockResolvedValue(mockChannel as any);
      channelRepository.delete.mockResolvedValue(true);

      await service.deleteChannel(channelId, userId);

      expect(channelRepository.findById).toHaveBeenCalledWith(channelId);
      expect(channelRepository.delete).toHaveBeenCalledWith(channelId);
    });

    it('채널을 찾을 수 없으면 에러를 던진다', async () => {
      const channelId = 'non-existent';
      const userId = 'user-1';

      channelRepository.findById.mockResolvedValue(null);

      await expect(service.deleteChannel(channelId, userId)).rejects.toThrow('채널을 찾을 수 없습니다.');
    });
  });

  describe('testChannelConnection', () => {
    it('채널 연결을 테스트한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';
      const decryptedCredentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      };
      const credentials = 'encrypted-credentials-string' as any;

      channelRepository.findById.mockResolvedValue(mockChannel as any);
      encryptionService.decryptCredentials.mockResolvedValue(decryptedCredentials);
      wordPressValidationService.validateCredentials.mockResolvedValue(true);
      channelRepository.updateStatus.mockResolvedValue(undefined as any);

      const result = await service.testChannelConnection(channelId, userId);

      expect(channelRepository.findById).toHaveBeenCalledWith(channelId);
      expect(encryptionService.decryptCredentials).toHaveBeenCalledWith(credentials as any);
      expect(wordPressValidationService.validateCredentials).toHaveBeenCalledWith(decryptedCredentials);
      expect(result).toEqual({
        success: true,
        message: '연결이 성공적으로 테스트되었습니다.',
      });
    });

    it('채널을 찾을 수 없으면 에러를 던진다', async () => {
      const channelId = 'non-existent';
      const userId = 'user-1';

      channelRepository.findById.mockResolvedValue(null);

      await expect(service.testChannelConnection(channelId, userId)).rejects.toThrow('채널을 찾을 수 없습니다.');
    });

    it('연결 테스트 실패 시 false를 반환한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';
      const decryptedCredentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'wrongpass',
      };

      channelRepository.findById.mockResolvedValue(mockChannel as any);
      encryptionService.decryptCredentials.mockResolvedValue(decryptedCredentials);
      wordPressValidationService.validateCredentials.mockResolvedValue(false);
      channelRepository.updateStatus.mockResolvedValue(undefined as any);

      const result = await service.testChannelConnection(channelId, userId);

      expect(result).toEqual({
        success: false,
        message: '자격 증명이 유효하지 않습니다.',
      });
    });
  });
});