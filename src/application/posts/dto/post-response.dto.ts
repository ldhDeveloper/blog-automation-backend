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

  @ApiProperty({
    description: '주제',
    example: '기술 블로그',
  })
  topic: string | null;

  @ApiPropertyOptional({
    description: '키워드',
    example: ['블로그', '기술', '개발', '프로그래밍'],
  })
  keywords: string[];

  @ApiPropertyOptional({
    description: '게시물 내용',
    example: '이것은 게시물의 내용입니다.',
  })
  content: string | null;

  @ApiPropertyOptional({
    description: '요약',
    example: '이 포스트는 블로그 자동화에 대해 설명합니다.',
  })
  excerpt: string | null;

  @ApiProperty({
    description: '공개 여부',
    example: true,
  })
  isPublic: boolean;

  @ApiProperty({
    description: '댓글 허용 여부',
    example: true,
  })
  allowComments: boolean;

  @ApiProperty({
    description: '팔로워 알림 여부',
    example: false,
  })
  notifyFollowers: boolean;

  @ApiPropertyOptional({
    description: '예약 발행 시간',
    example: '2024-12-25T10:00:00Z',
  })
  scheduledAt: Date | null;

  @ApiProperty({
    description: '작성자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  authorId: string;

  @ApiProperty({
    description: '게시물 상태',
    enum: PostStatus,
    example: PostStatus.DRAFT,
  })
  status: PostStatus;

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
