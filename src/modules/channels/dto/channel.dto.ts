import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsObject, IsOptional, IsBoolean, IsDateString, MinLength, MaxLength } from 'class-validator';
import { ChannelPlatform, ChannelStatus } from '../../../shared/types/channel.entity';

export class ChannelCredentialsDto {
  @ApiProperty({ description: '사용자명', required: false })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiProperty({ description: '비밀번호', required: false })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiProperty({ description: 'API 키', required: false })
  @IsOptional()
  @IsString()
  apiKey?: string;

  @ApiProperty({ description: '사이트 URL', required: false })
  @IsOptional()
  @IsString()
  siteUrl?: string;

  @ApiProperty({ description: '클라이언트 ID', required: false })
  @IsOptional()
  @IsString()
  clientId?: string;

  @ApiProperty({ description: '클라이언트 시크릿', required: false })
  @IsOptional()
  @IsString()
  clientSecret?: string;

  @ApiProperty({ description: '액세스 토큰', required: false })
  @IsOptional()
  @IsString()
  accessToken?: string;

  @ApiProperty({ description: '리프레시 토큰', required: false })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class CreateChannelDto {
  @ApiProperty({ description: '채널 이름', example: 'My WordPress Blog' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name: string;

  @ApiProperty({ 
    description: '채널 플랫폼', 
    enum: ChannelPlatform,
    example: ChannelPlatform.WORDPRESS
  })
  @IsEnum(ChannelPlatform)
  platform: ChannelPlatform;

  @ApiProperty({ description: '워크스페이스 ID' })
  @IsString()
  workspaceId: string;

  @ApiProperty({ 
    description: '채널 자격 증명',
    type: ChannelCredentialsDto
  })
  @IsObject()
  credentials: ChannelCredentialsDto;
}

export class UpdateChannelDto {
  @ApiProperty({ description: '채널 이름', required: false })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name?: string;

  @ApiProperty({ description: '채널 설명', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({ 
    description: '채널 자격 증명',
    type: ChannelCredentialsDto,
    required: false
  })
  @IsOptional()
  @IsObject()
  credentials?: ChannelCredentialsDto;

  @ApiProperty({ description: '활성 상태', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ChannelResponseDto {
  @ApiProperty({ description: '채널 ID' })
  id: string;

  @ApiProperty({ description: '채널 이름' })
  name: string;

  @ApiProperty({ description: '채널 설명', nullable: true })
  description?: string;

  @ApiProperty({ 
    description: '채널 플랫폼',
    enum: ChannelPlatform
  })
  platform: ChannelPlatform;

  @ApiProperty({ description: '워크스페이스 ID' })
  workspaceId: string;

  @ApiProperty({ 
    description: '채널 상태',
    enum: ChannelStatus
  })
  status: ChannelStatus;

  @ApiProperty({ description: '활성 상태' })
  isActive: boolean;

  @ApiProperty({ description: '마지막 연결 시각', nullable: true })
  lastConnectedAt?: Date;

  @ApiProperty({ description: '마지막 오류 메시지', nullable: true })
  lastError?: string;

  @ApiProperty({ description: '생성일시' })
  createdAt: Date;

  @ApiProperty({ description: '수정일시' })
  updatedAt: Date;
}

export class ChannelListResponseDto {
  @ApiProperty({ 
    description: '채널 목록',
    type: [ChannelResponseDto]
  })
  channels: ChannelResponseDto[];

  @ApiProperty({ description: '총 채널 수' })
  total: number;

  @ApiProperty({ description: '워크스페이스 ID' })
  workspaceId: string;
}
