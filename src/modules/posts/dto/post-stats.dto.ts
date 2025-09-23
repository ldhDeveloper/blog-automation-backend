import { ApiProperty } from '@nestjs/swagger';

export class RecentPostDto {
  @ApiProperty({
    description: '게시물 ID',
    example: 'post-1'
  })
  id: string;

  @ApiProperty({
    description: '게시물 제목',
    example: '최신 포스트 제목'
  })
  title: string;

  @ApiProperty({
    description: '게시물 상태',
    example: 'published',
    enum: ['ideate', 'image', 'seo', 'publish', 'generating', 'ready', 'published', 'failed']
  })
  status: string;

  @ApiProperty({
    description: '채널 ID',
    example: 'channel-1'
  })
  channelId: string;

  @ApiProperty({
    description: '생성일시',
    example: '2024-01-15T10:30:00Z'
  })
  createdAt: Date;
}

export class PostStatsDto {
  @ApiProperty({
    description: '전체 게시물 수',
    example: 150
  })
  total: number;

  @ApiProperty({
    description: '발행된 게시물 수',
    example: 120
  })
  published: number;

  @ApiProperty({
    description: '초안 게시물 수',
    example: 15
  })
  draft: number;

  @ApiProperty({
    description: '생성 중인 게시물 수',
    example: 8
  })
  generating: number;

  @ApiProperty({
    description: '실패한 게시물 수',
    example: 5
  })
  failed: number;

  @ApiProperty({
    description: '준비된 게시물 수',
    example: 2
  })
  ready: number;

  @ApiProperty({
    description: '이번 주 생성된 게시물 수',
    example: 25
  })
  thisWeek: number;

  @ApiProperty({
    description: '이번 달 생성된 게시물 수',
    example: 85
  })
  thisMonth: number;

  @ApiProperty({
    description: '지난 주 생성된 게시물 수',
    example: 20
  })
  lastWeek: number;

  @ApiProperty({
    description: '지난 달 생성된 게시물 수',
    example: 70
  })
  lastMonth: number;

  @ApiProperty({
    description: '주간 성장률 (%)',
    example: 25.0
  })
  weeklyGrowth: number;

  @ApiProperty({
    description: '월간 성장률 (%)',
    example: 21.4
  })
  monthlyGrowth: number;

  @ApiProperty({
    description: '최근 게시물 목록',
    type: [RecentPostDto]
  })
  recentPosts: RecentPostDto[];
}
