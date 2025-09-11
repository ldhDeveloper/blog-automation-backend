import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../database/drizzle.service';
import { channels, Channel, NewChannel } from '../database/schema';
import { ChannelPlatform } from '../../domain/entities/channel.entity';
import { eq, and, desc, asc, sql } from 'drizzle-orm';
import { Channel as ChannelEntity, ChannelCredentials } from '../../domain/entities/channel.entity';

@Injectable()
export class ChannelRepository {
  constructor(private readonly drizzle: DrizzleService) {}

  async create(data: NewChannel): Promise<Channel> {
    const [channel] = await this.drizzle.db
      .insert(channels)
      .values(data)
      .returning();
    return channel;
  }

  async findById(id: string): Promise<Channel | null> {
    const [channel] = await this.drizzle.db
      .select()
      .from(channels)
      .where(eq(channels.id, id))
      .limit(1);
    return channel || null;
  }

  async findByWorkspaceId(workspaceId: string): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(eq(channels.workspaceId, workspaceId))
      .orderBy(desc(channels.createdAt));
  }

  async findByWorkspaceAndPlatform(
    workspaceId: string,
    platform: 'wordpress'
  ): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(
        and(
          eq(channels.workspaceId, workspaceId),
          eq(channels.platform, platform)
        )
      )
      .orderBy(desc(channels.createdAt));
  }

  async findByStatus(status: 'active' | 'inactive' | 'error' | 'connecting' | 'pending'): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(eq(channels.status, status))
      .orderBy(desc(channels.createdAt));
  }

  async findActiveByWorkspace(workspaceId: string): Promise<Channel[]> {
    return await this.drizzle.db
      .select()
      .from(channels)
      .where(
        and(
          eq(channels.workspaceId, workspaceId),
          eq(channels.isActive, true)
        )
      )
      .orderBy(desc(channels.createdAt));
  }

  async update(id: string, data: Partial<NewChannel>): Promise<Channel | null> {
    const [updatedChannel] = await this.drizzle.db
      .update(channels)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(channels.id, id))
      .returning();
    return updatedChannel || null;
  }

  async updateStatus(
    id: string,
    status: 'active' | 'inactive' | 'error' | 'connecting' | 'pending',
    lastError?: string
  ): Promise<Channel | null> {
    const updateData: Partial<NewChannel> = {
      status,
      updatedAt: new Date(),
    };

    if (status === 'active') {
      updateData.lastConnectedAt = new Date();
    }

    if (lastError) {
      updateData.lastError = lastError;
    }

    const [updatedChannel] = await this.drizzle.db
      .update(channels)
      .set(updateData)
      .where(eq(channels.id, id))
      .returning();
    return updatedChannel || null;
  }

  async updateCredentials(
    id: string,
    credentials: ChannelCredentials
  ): Promise<Channel | null> {
    const [updatedChannel] = await this.drizzle.db
      .update(channels)
      .set({
        credentials,
        updatedAt: new Date(),
      })
      .where(eq(channels.id, id))
      .returning();
    return updatedChannel || null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.drizzle.db
      .delete(channels)
      .where(eq(channels.id, id))
      .returning();
    return result.length > 0;
  }

  async countByWorkspace(workspaceId: string): Promise<number> {
    const result = await this.drizzle.db
      .select({ count: sql<number>`count(*)` })
      .from(channels)
      .where(eq(channels.workspaceId, workspaceId));
    return result[0]?.count || 0;
  }

  async countByPlatform(platform: 'wordpress'): Promise<number> {
    const result = await this.drizzle.db
      .select({ count: sql<number>`count(*)` })
      .from(channels)
      .where(eq(channels.platform, platform));
    return result[0]?.count || 0;
  }

  // 도메인 엔티티 변환 메서드들
  toDomainEntity(channel: any): ChannelEntity {
    return ChannelEntity.fromPersistence({
      id: channel.id,
      name: channel.name,
      platform: channel.platform as any,
      workspaceId: channel.workspaceId,
      credentials: channel.credentials as ChannelCredentials,
      status: channel.status as any,
      isActive: channel.isActive,
      lastConnectedAt: channel.lastConnectedAt || undefined,
      lastError: channel.lastError || undefined,
      createdAt: channel.createdAt,
      updatedAt: channel.updatedAt,
    });
  }

  toPersistenceData(channel: ChannelEntity): any {
    return {
      id: channel.id,
      name: channel.getName,
      platform: channel.getPlatform as any,
      workspaceId: channel.getWorkspaceId,
      credentials: channel.getCredentials,
      status: channel.getStatus as any,
      isActive: channel.getIsActive,
      lastConnectedAt: channel.getLastConnectedAt || null,
      lastError: channel.getLastError || null,
      createdAt: channel.createdAt,
      updatedAt: channel.updatedAt,
    };
  }
}
