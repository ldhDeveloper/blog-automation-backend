import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostStatus } from '../../../shared/types';

export class PostMetadataDto {
  @ApiPropertyOptional({
    description: '단어 수',
    example: 500,
  })
  wordCount?: number;

  @ApiPropertyOptional({
    description: '읽기 시간 (분)',
    example: 3,
  })
  readingTime?: number;

  @ApiPropertyOptional({
    description: '태그 목록',
    example: ['기술', '블로그'],
  })
  tags?: string[];

  @ApiPropertyOptional({
    description: 'SEO 제목',
    example: 'SEO 최적화된 제목',
  })
  seoTitle?: string;

  @ApiPropertyOptional({
    description: 'SEO 설명',
    example: 'SEO 설명',
  })
  seoDescription?: string;
}

export class PostTimelineDto {
  @ApiProperty({
    description: '타임라인 ID',
    example: 'timeline_1',
  })
  id: string;

  @ApiProperty({
    description: '상태',
    example: 'ideate',
  })
  status: string;

  @ApiProperty({
    description: '메시지',
    example: '아이디어 생성 완료',
  })
  message: string;

  @ApiProperty({
    description: '타임스탬프',
    example: '2024-01-15T10:30:00Z',
  })
  timestamp: Date;

  @ApiPropertyOptional({
    description: '상세 정보',
    example: { topic: '기술 블로그 포스트' },
  })
  details?: Record<string, any>;
}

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
    description: '채널 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  channelId: string | null;

  @ApiPropertyOptional({
    description: '채널 이름',
    example: '내 블로그',
  })
  channelName?: string;

  @ApiProperty({
    description: '워크스페이스 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  workspaceId: string;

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

  @ApiPropertyOptional({
    description: '발행 시간',
    example: '2024-01-01T00:00:00Z',
  })
  publishedAt?: Date | null;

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

  @ApiPropertyOptional({
    description: '메타데이터',
    type: PostMetadataDto,
  })
  metadata?: PostMetadataDto;

  @ApiPropertyOptional({
    description: '타임라인',
    type: [PostTimelineDto],
  })
  timeline?: PostTimelineDto[];
}
