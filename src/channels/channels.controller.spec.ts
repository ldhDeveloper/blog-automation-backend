import { Test, TestingModule } from '@nestjs/testing';
import { ChannelsController } from './channels.controller';
import { ChannelsService } from './channels.service';
import { Channel } from '../domain/entities/channel.entity';
import { ChannelPlatform, ChannelStatus } from '../domain/entities/channel.entity';
import { CreateChannelDto, UpdateChannelDto } from './dto/channel.dto';

describe('ChannelsController', () => {
  let controller: ChannelsController;
  let service: jest.Mocked<ChannelsService>;

  const mockChannel = new Channel(
    'channel-1',
    'Test Channel',
    ChannelPlatform.WORDPRESS,
    'workspace-1',
    {
      siteUrl: 'https://example.com',
      username: 'testuser',
      password: 'testpass',
    },
    ChannelStatus.ACTIVE,
    true,
    new Date(),
    new Date(),
    null,
  );

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    workspaceId: 'workspace-1',
  };

  beforeEach(async () => {
    const mockChannelsService = {
      createChannel: jest.fn(),
      getChannelsByWorkspace: jest.fn(),
      getChannelById: jest.fn(),
      updateChannel: jest.fn(),
      deleteChannel: jest.fn(),
      testChannelConnection: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChannelsController],
      providers: [
        {
          provide: ChannelsService,
          useValue: mockChannelsService,
        },
      ],
    }).compile();

    controller = module.get<ChannelsController>(ChannelsController);
    service = module.get(ChannelsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createChannel', () => {
    it('새 채널을 생성한다', async () => {
      const createChannelDto: CreateChannelDto = {
        name: 'Test Channel',
        platform: ChannelPlatform.WORDPRESS,
        credentials: {
          siteUrl: 'https://example.com',
          username: 'testuser',
          password: 'testpass',
        },
      };

      const userId = 'user-1';
      const mockResponse = {
        id: 'channel-1',
        name: 'Test Channel',
        platform: 'wordpress',
        workspaceId: 'workspace-1',
        status: 'active',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      service.createChannel.mockResolvedValue(mockResponse as any);

      const result = await controller.createChannel(createChannelDto, userId);

      expect(service.createChannel).toHaveBeenCalledWith(createChannelDto, userId);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getChannelsByWorkspace', () => {
    it('워크스페이스의 모든 채널을 반환한다', async () => {
      const workspaceId = 'workspace-1';
      const userId = 'user-1';
      const mockResponse = {
        channels: [{
          id: 'channel-1',
          name: 'Test Channel',
          platform: 'wordpress',
          workspaceId: 'workspace-1',
          status: 'active',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }],
        total: 1,
        workspaceId: 'workspace-1',
      };

      service.getChannelsByWorkspace.mockResolvedValue(mockResponse as any);

      const result = await controller.getChannelsByWorkspace(workspaceId, userId);

      expect(service.getChannelsByWorkspace).toHaveBeenCalledWith(workspaceId, userId);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getChannelById', () => {
    it('ID로 채널을 조회한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';
      const mockResponse = {
        id: 'channel-1',
        name: 'Test Channel',
        platform: 'wordpress',
        workspaceId: 'workspace-1',
        status: 'active',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      service.getChannelById.mockResolvedValue(mockResponse as any);

      const result = await controller.getChannelById(channelId, userId);

      expect(service.getChannelById).toHaveBeenCalledWith(channelId, userId);
      expect(result).toEqual(mockResponse);
    });

    it('채널을 찾을 수 없으면 404 에러를 던진다', async () => {
      const channelId = 'non-existent';
      const userId = 'user-1';

      service.getChannelById.mockRejectedValue(new Error('채널을 찾을 수 없습니다.'));

      await expect(controller.getChannelById(channelId, userId)).rejects.toThrow('채널을 찾을 수 없습니다.');
    });
  });

  describe('updateChannel', () => {
    it('채널을 업데이트한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';
      const updateChannelDto: UpdateChannelDto = {
        name: 'Updated Channel',
        credentials: {
          siteUrl: 'https://updated.com',
          username: 'newuser',
          password: 'newpass',
        },
      };

      const mockResponse = {
        id: 'channel-1',
        name: 'Updated Channel',
        platform: 'wordpress',
        workspaceId: 'workspace-1',
        status: 'active',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      service.updateChannel.mockResolvedValue(mockResponse as any);

      const result = await controller.updateChannel(channelId, updateChannelDto, userId);

      expect(service.updateChannel).toHaveBeenCalledWith(channelId, updateChannelDto, userId);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('deleteChannel', () => {
    it('채널을 삭제한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';

      service.deleteChannel.mockResolvedValue(undefined);

      await controller.deleteChannel(channelId, userId);

      expect(service.deleteChannel).toHaveBeenCalledWith(channelId, userId);
    });
  });

  describe('testChannelConnection', () => {
    it('채널 연결을 테스트한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';
      const mockResponse = {
        success: true,
        message: '연결이 성공적으로 테스트되었습니다.',
      };

      service.testChannelConnection.mockResolvedValue(mockResponse);

      const result = await controller.testChannelConnection(channelId, userId);

      expect(service.testChannelConnection).toHaveBeenCalledWith(channelId, userId);
      expect(result).toEqual(mockResponse);
    });

    it('연결 테스트 실패 시 false를 반환한다', async () => {
      const channelId = 'channel-1';
      const userId = 'user-1';
      const mockResponse = {
        success: false,
        message: '자격 증명이 유효하지 않습니다.',
      };

      service.testChannelConnection.mockResolvedValue(mockResponse);

      const result = await controller.testChannelConnection(channelId, userId);

      expect(result).toEqual(mockResponse);
    });
  });
});