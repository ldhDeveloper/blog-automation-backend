import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { BaseRepository } from './base.repository';
import { channels, Channel, NewChannel } from '../schema';
import { eq, and, count } from 'drizzle-orm';

@Injectable()
export class ChannelRepository extends BaseRepository {
  constructor(drizzle: DrizzleService) {
    super(drizzle);
  }

  protected get table() {
    return channels;
  }

  /**
   * 워크스페이스의 채널 조회
   */
  async findByWorkspaceId(workspaceId: string): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(eq(channels.workspaceId, workspaceId))
      .orderBy(channels.createdAt);
  }

  /**
   * 활성 채널만 조회
   */
  async findActive(): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(eq(channels.isActive, true))
      .orderBy(channels.createdAt);
  }

  /**
   * 워크스페이스의 활성 채널 조회
   */
  async findActiveByWorkspaceId(workspaceId: string): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(
        and(
          eq(channels.workspaceId, workspaceId),
          eq(channels.isActive, true)
        )
      )
      .orderBy(channels.createdAt);
  }

  /**
   * 플랫폼별 채널 조회
   */
  async findByPlatform(platform: 'wordpress'): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(eq(channels.platform, platform))
      .orderBy(channels.createdAt);
  }

  /**
   * 채널 비활성화
   */
  async deactivate(id: string): Promise<Channel | null> {
    return await this.updateById(id, { isActive: false });
  }

  /**
   * 채널 활성화
   */
  async activate(id: string): Promise<Channel | null> {
    return await this.updateById(id, { isActive: true });
  }

  /**
   * 채널 설정 업데이트
   */
  async updateConfig(id: string, config: any): Promise<Channel | null> {
    return await this.updateById(id, { config });
  }

  /**
   * 채널 상태 업데이트
   */
  async updateStatus(id: string, status: string): Promise<Channel | null> {
    return await this.updateById(id, { status });
  }

  /**
   * 워크스페이스별 채널 수 조회
   */
  async countByWorkspace(workspaceId: string): Promise<number> {
    const result = await this.drizzle.db
      .select({ count: count() })
      .from(channels)
      .where(eq(channels.workspaceId, workspaceId));
    
    return result[0]?.count || 0;
  }

  /**
   * 엔티티를 persistence 데이터로 변환
   */
  toPersistenceData(channel: any): NewChannel {
    return {
      id: channel.id,
      workspaceId: channel.workspaceId,
      platform: channel.platform,
      name: channel.name,
      description: channel.description,
      status: channel.status,
      config: channel.config,
      credentials: channel.credentials,
      isActive: channel.isActive,
      createdAt: channel.createdAt,
      updatedAt: channel.updatedAt,
    };
  }
}
