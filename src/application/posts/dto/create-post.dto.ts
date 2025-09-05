import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsArray, IsUUID, IsDateString, IsObject, MaxLength, MinLength } from 'class-validator';
import { PostStatus } from '../../../domain/entities';

export class CreatePostDto {
  @ApiProperty({
    description: '게시물 제목',
    example: '새로운 블로그 포스트',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    description: '게시물 내용',
    example: '이것은 게시물의 내용입니다.',
  })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiProperty({
    description: '워크스페이스 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  workspaceId: string;

  @ApiPropertyOptional({
    description: '채널 ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsUUID()
  @IsOptional()
  channelId?: string;

  @ApiPropertyOptional({
    description: '게시물 키워드 배열',
    example: ['블로그', '기술', '개발'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  keywords?: string[];

  @ApiPropertyOptional({
    description: '예약 발행 시간',
    example: '2024-12-25T10:00:00Z',
  })
  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @ApiPropertyOptional({
    description: '게시물 메타데이터',
    example: { tags: ['tech', 'blog'], category: 'development' },
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
