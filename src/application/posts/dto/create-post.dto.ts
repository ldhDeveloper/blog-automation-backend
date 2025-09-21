import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsArray, IsUUID, IsDateString, IsObject, MaxLength, MinLength, IsBoolean } from 'class-validator';
import { PostStatus } from '../../../domain/entities';

export class CreatePostDto {
  @ApiProperty({
    description: '워크스페이스 ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsString()
  @IsNotEmpty()
  workspaceId: string;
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

  @ApiProperty({
    description: '주제',
    example: '기술 블로그',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  topic: string;

  @ApiPropertyOptional({
    description: '키워드 (최대 500자)',
    example: '블로그, 기술, 개발, 프로그래밍',
    maxLength: 500,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  keywords?: string;

  @ApiProperty({
    description: '채널 ID 배열 (최소 1개)',
    example: ['123e4567-e89b-12d3-a456-426614174001'],
    type: [String],
  })
  @IsArray()
  @IsNotEmpty()
  channelIds: string[];

  @ApiProperty({
    description: '공개 여부',
    example: true,
  })
  @IsBoolean()
  isPublic: boolean;

  @ApiProperty({
    description: '태그 배열',
    example: ['tech', 'blog', 'development'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  tags: string[];

  @ApiPropertyOptional({
    description: '예약 발행 시간 (ISO 8601)',
    example: '2024-12-25T10:00:00Z',
  })
  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @ApiProperty({
    description: '댓글 허용 여부',
    example: true,
  })
  @IsBoolean()
  allowComments: boolean;

  @ApiProperty({
    description: '팔로워 알림 여부',
    example: false,
  })
  @IsBoolean()
  notifyFollowers: boolean;

  @ApiPropertyOptional({
    description: '게시물 내용',
    example: '이것은 게시물의 내용입니다.',
  })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({
    description: '요약 (최대 300자)',
    example: '이 포스트는 블로그 자동화에 대해 설명합니다.',
    maxLength: 300,
  })
  @IsString()
  @IsOptional()
  @MaxLength(300)
  excerpt?: string;
}
