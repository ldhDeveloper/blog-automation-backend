import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsArray, IsObject } from 'class-validator';
import { PostStatus } from '../../../domain/entities';

export class StatusTransitionDto {
  @ApiProperty({
    description: '새로운 게시물 상태',
    enum: PostStatus,
    example: PostStatus.PUBLISHED,
  })
  @IsEnum(PostStatus)
  status: PostStatus;

  @ApiPropertyOptional({
    description: '상태 전이 사유',
    example: '콘텐츠 검토 완료',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    description: '상태 전이 메타데이터',
    example: { reviewer: 'admin', reviewDate: '2024-01-01' },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class StatusTransitionResponseDto {
  @ApiProperty({
    description: '게시물 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: '이전 상태',
    enum: PostStatus,
    example: PostStatus.DRAFT,
  })
  previousStatus: PostStatus;

  @ApiProperty({
    description: '새로운 상태',
    enum: PostStatus,
    example: PostStatus.PUBLISHED,
  })
  newStatus: PostStatus;

  @ApiProperty({
    description: '상태 전이 사유',
    example: '콘텐츠 검토 완료',
  })
  reason?: string;

  @ApiProperty({
    description: '상태 전이 메타데이터',
    example: { reviewer: 'admin', reviewDate: '2024-01-01' },
  })
  metadata?: Record<string, any>;

  @ApiProperty({
    description: '상태 전이 시간',
    example: '2024-01-01T00:00:00.000Z',
  })
  transitionedAt: Date;
}

export class StatusStatisticsDto {
  @ApiProperty({
    description: '상태별 게시물 개수',
    example: {
      ideate: 5,
      draft: 10,
      image: 3,
      seo: 2,
      publish: 1,
      published: 15,
      failed: 1,
    },
  })
  statusCounts: Record<PostStatus, number>;

  @ApiProperty({
    description: '전체 게시물 개수',
    example: 37,
  })
  total: number;

  @ApiProperty({
    description: '워크스페이스 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  workspaceId: string;
}

export class AvailableTransitionsDto {
  @ApiProperty({
    description: '현재 상태',
    enum: PostStatus,
    example: PostStatus.DRAFT,
  })
  currentStatus: PostStatus;

  @ApiProperty({
    description: '전이 가능한 상태 목록',
    enum: PostStatus,
    isArray: true,
    example: [PostStatus.IMAGE, PostStatus.SEO, PostStatus.FAILED],
  })
  availableTransitions: PostStatus[];

  @ApiProperty({
    description: '상태 전이 규칙 설명',
    example: {
      IMAGE: '이미지 작업을 위해 내용이 필요합니다.',
      SEO: 'SEO 작업을 위해 제목이 필요합니다.',
      FAILED: '작업 실패 시 사용됩니다.',
    },
  })
  transitionRules: Record<string, string>;
}
