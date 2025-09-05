import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { BaseRepository } from './base.repository';
import { channels, Channel, NewChannel } from '../schema';
import { eq, and } from 'drizzle-orm';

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
  async findByPlatform(platform: string): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(eq(channels.platform, platform as any))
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
}
