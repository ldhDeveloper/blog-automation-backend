import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostStatus } from '../../../domain/entities';

export class PostResponseDto {
  @ApiProperty({
    description: '게시물 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: '게시물 제목',
    example: '새로운 블로그 포스트',
  })
  title: string;

  @ApiPropertyOptional({
    description: '게시물 내용',
    example: '이것은 게시물의 내용입니다.',
  })
  content: string | null;

  @ApiProperty({
    description: '워크스페이스 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  workspaceId: string;

  @ApiProperty({
    description: '사용자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiPropertyOptional({
    description: '채널 ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  channelId: string | null;

  @ApiProperty({
    description: '게시물 상태',
    enum: PostStatus,
    example: PostStatus.DRAFT,
  })
  status: PostStatus;

  @ApiProperty({
    description: '게시물 키워드 배열',
    example: ['블로그', '기술', '개발'],
    type: [String],
  })
  keywords: string[];

  @ApiPropertyOptional({
    description: '외부 ID',
    example: 'external-post-123',
  })
  externalId: string | null;

  @ApiPropertyOptional({
    description: '예약 발행 시간',
    example: '2024-12-25T10:00:00Z',
  })
  scheduledAt: Date | null;

  @ApiPropertyOptional({
    description: '실제 발행 시간',
    example: '2024-12-25T10:00:00Z',
  })
  publishedAt: Date | null;

  @ApiPropertyOptional({
    description: '게시물 메타데이터',
    example: { tags: ['tech', 'blog'], category: 'development' },
  })
  metadata: Record<string, any> | null;

  @ApiProperty({
    description: '생성 시간',
    example: '2024-01-01T00:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: '수정 시간',
    example: '2024-01-01T00:00:00Z',
  })
  updatedAt: Date;
}
