import { Injectable, Logger, NotFoundException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { ChannelRepository } from '../infrastructure/repositories/channel.repository';
import { WorkspaceMemberRepository } from '../infrastructure/database/repositories/workspace-member.repository';
import { Channel as ChannelEntity, ChannelPlatform, ChannelStatus, ChannelCredentials } from '../domain/entities/channel.entity';
import { CreateChannelDto, UpdateChannelDto, ChannelResponseDto, ChannelListResponseDto } from './dto/channel.dto';
import { EncryptionService } from './services/encryption.service';
import { WordPressValidationService } from './services/wordpress-validation.service';
import { WordPressOAuthService } from '../application/auth/services/wordpress-oauth.service';
import { WorkspaceRole } from '../domain/entities/workspace.entity';

@Injectable()
export class ChannelsService {
  private readonly logger = new Logger(ChannelsService.name);

  constructor(
    private readonly channelRepository: ChannelRepository,
    private readonly workspaceMemberRepository: WorkspaceMemberRepository,
    private readonly encryptionService: EncryptionService,
    private readonly wordPressValidationService: WordPressValidationService,
    private readonly wordPressOAuthService: WordPressOAuthService,
  ) {}

  async createChannel(
    createChannelDto: CreateChannelDto,
    userId: string
  ): Promise<ChannelResponseDto> {
    this.logger.log(`Creating channel: ${createChannelDto.name} for user: ${userId}`);

    // 워크스페이스 ID 검증
    if (!createChannelDto.workspaceId) {
      throw new BadRequestException('워크스페이스 ID가 필요합니다.');
    }

    // 워크스페이스 권한 검증
    await this.validateWorkspaceAccess(createChannelDto.workspaceId, userId, 'edit');

    // 자격 증명 암호화
    const encryptedCredentials = await this.encryptionService.encryptCredentials(
      createChannelDto.credentials
    );

    // WordPress API 연결 검증
    if (createChannelDto.platform === ChannelPlatform.WORDPRESS) {
      // OAuth 토큰이 있는 경우 OAuth 검증 사용
      if (createChannelDto.credentials.accessToken) {
        this.logger.log('WordPress OAuth 토큰 검증 시작');
        const isValid = await this.wordPressOAuthService.validateToken(createChannelDto.credentials.accessToken);
        if (!isValid) {
          throw new BadRequestException('WordPress OAuth 토큰이 유효하지 않습니다.');
        }
        this.logger.log('WordPress OAuth 토큰 검증 성공');
      } else {
        // 기존 방식 (사용자명/비밀번호) 검증
        const isValid = await this.wordPressValidationService.validateCredentials(
          createChannelDto.credentials
        );
        if (!isValid) {
          throw new BadRequestException('WordPress 자격 증명이 유효하지 않습니다.');
        }
      }
    }

    // 채널 생성
    const channel = ChannelEntity.create(
      createChannelDto.name,
      createChannelDto.platform,
      createChannelDto.workspaceId,
      encryptedCredentials
    );

    const savedChannel = await this.channelRepository.create(
      this.channelRepository.toPersistenceData(channel) as any
    );

    this.logger.log(`Channel created successfully: ${savedChannel.id}`);
    return this.mapToResponseDto(savedChannel);
  }

  async getChannelsByWorkspace(
    workspaceId: string,
    userId: string
  ): Promise<ChannelListResponseDto> {
    this.logger.log(`Getting channels for workspace: ${workspaceId} by user: ${userId}`);

    // 워크스페이스 권한 검증
    await this.validateWorkspaceAccess(workspaceId, userId, 'view');

    const channels = await this.channelRepository.findByWorkspaceId(workspaceId);
    const total = await this.channelRepository.countByWorkspace(workspaceId);

    return {
      channels: channels.map(channel => this.mapToResponseDto(channel)),
      total,
      workspaceId,
    };
  }

  async getChannelById(
    channelId: string,
    userId: string
  ): Promise<ChannelResponseDto> {
    this.logger.log(`Getting channel: ${channelId} by user: ${userId}`);

    const channel = await this.channelRepository.findById(channelId);
    if (!channel) {
      throw new NotFoundException('채널을 찾을 수 없습니다.');
    }

    // 워크스페이스 권한 검증
    await this.validateWorkspaceAccess(channel.workspaceId, userId, 'view');

    return this.mapToResponseDto(channel);
  }

  async updateChannel(
    channelId: string,
    updateChannelDto: UpdateChannelDto,
    userId: string
  ): Promise<ChannelResponseDto> {
    this.logger.log(`Updating channel: ${channelId} by user: ${userId}`);

    const existingChannel = await this.channelRepository.findById(channelId);
    if (!existingChannel) {
      throw new NotFoundException('채널을 찾을 수 없습니다.');
    }

    // 워크스페이스 권한 검증
    await this.validateWorkspaceAccess(existingChannel.workspaceId, userId, 'edit');

    const updateData: any = {};

    if (updateChannelDto.name) {
      updateData.name = updateChannelDto.name;
    }

    if (updateChannelDto.description !== undefined) {
      updateData.description = updateChannelDto.description;
      this.logger.debug(`Adding description to updateData: ${updateChannelDto.description}`);
    }

    if (updateChannelDto.credentials) {
      // 자격 증명 암호화
      const encryptedCredentials = await this.encryptionService.encryptCredentials(
        updateChannelDto.credentials
      );
      updateData.credentials = encryptedCredentials;

      // WordPress API 연결 검증
      if (existingChannel.platform === ChannelPlatform.WORDPRESS) {
        // OAuth 토큰이 있는 경우 OAuth 검증 사용
        if (updateChannelDto.credentials.accessToken) {
          this.logger.log('WordPress OAuth 토큰 검증 시작 (업데이트)');
          const isValid = await this.wordPressOAuthService.validateToken(updateChannelDto.credentials.accessToken);
          if (!isValid) {
            throw new BadRequestException('WordPress OAuth 토큰이 유효하지 않습니다.');
          }
          this.logger.log('WordPress OAuth 토큰 검증 성공 (업데이트)');
        } else {
          // 기존 방식 (사용자명/비밀번호) 검증
          const isValid = await this.wordPressValidationService.validateCredentials(
            updateChannelDto.credentials
          );
          if (!isValid) {
            throw new BadRequestException('WordPress 자격 증명이 유효하지 않습니다.');
          }
        }
      }
    }

    if (updateChannelDto.isActive !== undefined) {
      updateData.isActive = updateChannelDto.isActive;
      updateData.status = updateChannelDto.isActive 
        ? ChannelStatus.ACTIVE 
        : ChannelStatus.INACTIVE;
    }

    this.logger.debug(`Updating channel ${channelId} with data:`, updateData);

    const updatedChannel = await this.channelRepository.update(channelId, updateData);
    if (!updatedChannel) {
      throw new NotFoundException('채널 업데이트에 실패했습니다.');
    }

    this.logger.log(`Channel updated successfully: ${channelId}`);
    return this.mapToResponseDto(updatedChannel);
  }

  async deleteChannel(
    channelId: string,
    userId: string
  ): Promise<void> {
    this.logger.log(`Deleting channel: ${channelId} by user: ${userId}`);

    const channel = await this.channelRepository.findById(channelId);
    this.logger.debug(`Looking for channel ${channelId}, found:`, !!channel);
    if (!channel) {
      this.logger.error(`Channel not found: ${channelId}`);
      throw new NotFoundException('채널을 찾을 수 없습니다.');
    }

    this.logger.debug(`Found channel: ${channel.name}, workspace: ${channel.workspaceId}`);

    // 워크스페이스 권한 검증
    await this.validateWorkspaceAccess(channel.workspaceId, userId, 'edit');

    const deleted = await this.channelRepository.delete(channelId);
    if (!deleted) {
      this.logger.error(`Failed to delete channel: ${channelId}`);
      throw new NotFoundException('채널 삭제에 실패했습니다.');
    }

    this.logger.log(`Channel deleted successfully: ${channelId}`);
  }

  async testChannelConnection(
    channelId: string,
    userId: string
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(`Testing channel connection: ${channelId} by user: ${userId}`);

    const channel = await this.channelRepository.findById(channelId);
    if (!channel) {
      throw new NotFoundException('채널을 찾을 수 없습니다.');
    }

    // 워크스페이스 권한 검증
    await this.validateWorkspaceAccess(channel.workspaceId, userId, 'edit');

    try {
      // 자격 증명이 있는지 확인
      if (!channel.credentials) {
        throw new Error('채널에 자격 증명이 없습니다.');
      }

      // 자격 증명 복호화 (이미 평문인 경우 그대로 사용)
      let decryptedCredentials: ChannelCredentials;
      if (typeof channel.credentials === 'object' && channel.credentials !== null) {
        // 이미 평문인 경우
        decryptedCredentials = channel.credentials as ChannelCredentials;
      } else {
        // 암호화된 경우 복호화
        decryptedCredentials = await this.encryptionService.decryptCredentials(
          channel.credentials as ChannelCredentials
        );
      }

      // WordPress API 연결 테스트
      if (channel.platform === ChannelPlatform.WORDPRESS) {
        let isValid = false;
        
        // OAuth 토큰이 있는 경우 OAuth 검증 사용
        if (decryptedCredentials.accessToken) {
          this.logger.log('WordPress OAuth 토큰 연결 테스트 시작');
          isValid = await this.wordPressOAuthService.validateToken(decryptedCredentials.accessToken);
        } else {
          // 기존 방식 (사용자명/비밀번호) 검증
          isValid = await this.wordPressValidationService.validateCredentials(decryptedCredentials);
        }
        
        if (isValid) {
          await this.channelRepository.updateStatus(
            channelId,
            ChannelStatus.ACTIVE
          );
          return { success: true, message: '연결이 성공적으로 테스트되었습니다.' };
        } else {
          await this.channelRepository.updateStatus(
            channelId,
            ChannelStatus.ERROR,
            '자격 증명이 유효하지 않습니다.'
          );
          return { success: false, message: '자격 증명이 유효하지 않습니다.' };
        }
      }

      return { success: true, message: '연결 테스트가 완료되었습니다.' };
    } catch (error) {
      this.logger.error(`Channel connection test failed: ${error.message}`);
      await this.channelRepository.updateStatus(
        channelId,
        ChannelStatus.ERROR,
        error.message
      );
      return { success: false, message: `연결 테스트 실패: ${error.message}` };
    }
  }

  /**
   * 워크스페이스 접근 권한 검증
   */
  private async validateWorkspaceAccess(
    workspaceId: string,
    userId: string,
    action: 'view' | 'edit' | 'manage'
  ): Promise<void> {
    // 워크스페이스 멤버십 확인
    const member = await this.workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, userId);
    if (!member) {
      throw new ForbiddenException('워크스페이스에 접근할 권한이 없습니다.');
    }

    // 권한 검증
    const hasPermission = this.checkPermission(member.role as WorkspaceRole, action);
    if (!hasPermission) {
      throw new ForbiddenException('해당 작업을 수행할 권한이 없습니다.');
    }
  }

  /**
   * 역할별 권한 검증
   */
  private checkPermission(role: WorkspaceRole, action: string): boolean {
    switch (action) {
      case 'manage':
        return this.canManage(role);
      case 'edit':
        return this.canEdit(role);
      case 'view':
        return this.canView(role);
      default:
        return false;
    }
  }

  private canManage(role: WorkspaceRole): boolean {
    return role === WorkspaceRole.OWNER || role === WorkspaceRole.ADMIN;
  }

  private canEdit(role: WorkspaceRole): boolean {
    return role === WorkspaceRole.OWNER || role === WorkspaceRole.ADMIN || role === WorkspaceRole.MEMBER;
  }

  private canView(role: WorkspaceRole): boolean {
    // 모든 활성 멤버는 조회 권한을 가짐
    return true;
  }

  private mapToResponseDto(channel: any): ChannelResponseDto {
    return {
      id: channel.id,
      name: channel.name,
      description: channel.description,
      platform: channel.platform,
      workspaceId: channel.workspaceId,
      status: channel.status,
      isActive: channel.isActive,
      lastConnectedAt: channel.lastConnectedAt,
      lastError: channel.lastError,
      createdAt: channel.createdAt,
      updatedAt: channel.updatedAt,
    };
  }
}
