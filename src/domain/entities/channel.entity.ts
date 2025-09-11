import { BaseEntity } from './base.entity';
import { Id } from '../value-objects/id.value-object';

export enum ChannelPlatform {
  WORDPRESS = 'wordpress',
  MEDIUM = 'medium',
  HASHNODE = 'hashnode',
  DEV_TO = 'dev_to',
}

export enum ChannelStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ERROR = 'error',
  PENDING = 'pending',
}

export interface ChannelCredentials {
  username?: string;
  password?: string;
  apiKey?: string;
  siteUrl?: string;
  clientId?: string;
  clientSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  [key: string]: any;
}

export class Channel extends BaseEntity {
  constructor(
    id: string,
    private readonly name: string,
    private readonly platform: ChannelPlatform,
    private readonly workspaceId: string,
    private readonly credentials: ChannelCredentials,
    private readonly status: ChannelStatus = ChannelStatus.PENDING,
    private readonly isActive: boolean = true,
    private readonly lastConnectedAt?: Date,
    private readonly lastError?: string,
    private readonly description?: string,
    private readonly config?: any,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  get getName(): string {
    return this.name;
  }

  get getPlatform(): ChannelPlatform {
    return this.platform;
  }

  get getWorkspaceId(): string {
    return this.workspaceId;
  }

  get getCredentials(): ChannelCredentials {
    return this.credentials;
  }

  get getStatus(): ChannelStatus {
    return this.status;
  }

  get getIsActive(): boolean {
    return this.isActive;
  }

  get getLastConnectedAt(): Date | undefined {
    return this.lastConnectedAt;
  }

  get getLastError(): string | undefined {
    return this.lastError;
  }

  get getDescription(): string | undefined {
    return this.description;
  }

  get getConfig(): any {
    return this.config;
  }

  // 비즈니스 로직 메서드
  updateCredentials(newCredentials: ChannelCredentials): Channel {
    return new Channel(
      this.id,
      this.name,
      this.platform,
      this.workspaceId,
      { ...this.credentials, ...newCredentials },
      this.status,
      this.isActive,
      this.lastConnectedAt,
      this.lastError,
      this.description,
      this.config,
      this.createdAt,
      this.updatedAt,
    );
  }

  updateStatus(status: ChannelStatus, error?: string): Channel {
    return new Channel(
      this.id,
      this.name,
      this.platform,
      this.workspaceId,
      this.credentials,
      status,
      this.isActive,
      status === ChannelStatus.ACTIVE ? new Date() : this.lastConnectedAt,
      error,
      this.description,
      this.config,
      this.createdAt,
      new Date()
    );
  }

  activate(): Channel {
    return new Channel(
      this.id,
      this.name,
      this.platform,
      this.workspaceId,
      this.credentials,
      this.status,
      true,
      this.lastConnectedAt,
      this.lastError,
      this.description,
      this.config,
      this.createdAt,
      new Date()
    );
  }

  deactivate(): Channel {
    return new Channel(
      this.id,
      this.name,
      this.platform,
      this.workspaceId,
      this.credentials,
      ChannelStatus.INACTIVE,
      false,
      this.lastConnectedAt,
      this.lastError,
      this.description,
      this.config,
      new Date(),
      new Date()
    );
  }

  // BaseEntity의 equals 메서드 구현
  equals(other: Channel): boolean {
    return this.id === other.id;
  }

  // 정적 팩토리 메서드
  static create(
    name: string,
    platform: ChannelPlatform,
    workspaceId: string,
    credentials: ChannelCredentials
  ): Channel {
    const id = new Id().getValue();
    return new Channel(
      id,
      name,
      platform,
      workspaceId,
      credentials,
      ChannelStatus.PENDING,
      true,
      undefined,
      undefined,
      undefined,
      undefined,
      new Date(),
      new Date()
    );
  }

  static fromPersistence(data: {
    id: string;
    name: string;
    platform: ChannelPlatform;
    workspaceId: string;
    credentials: ChannelCredentials;
    status: ChannelStatus;
    isActive: boolean;
    lastConnectedAt?: Date;
    lastError?: string;
    createdAt: Date;
    updatedAt: Date;
  }): Channel {
    return new Channel(
      data.id,
      data.name,
      data.platform,
      data.workspaceId,
      data.credentials,
      data.status,
      data.isActive,
      data.lastConnectedAt,
      data.lastError,
      undefined,
      undefined,
      data.createdAt,
      data.updatedAt
    );
  }
}
