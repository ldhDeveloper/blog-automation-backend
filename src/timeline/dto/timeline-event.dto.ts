import { ApiProperty } from '@nestjs/swagger';
import { PostEventType } from '../../domain/entities';

export class TimelineEventDto {
  @ApiProperty({ description: '이벤트 ID' })
  id: string;

  @ApiProperty({ description: '포스트 ID' })
  postId: string;

  @ApiProperty({ description: '사용자 ID' })
  userId: string;

  @ApiProperty({ 
    description: '이벤트 타입',
    enum: PostEventType,
    example: PostEventType.CREATED
  })
  eventType: PostEventType;

  @ApiProperty({ description: '이벤트 제목' })
  title: string;

  @ApiProperty({ 
    description: '이벤트 설명',
    nullable: true,
    required: false
  })
  description?: string | null;

  @ApiProperty({ 
    description: '이벤트 메타데이터',
    nullable: true,
    required: false,
    type: 'object'
  })
  metadata?: Record<string, any> | null;

  @ApiProperty({ 
    description: '생성일시',
    type: 'string',
    format: 'date-time'
  })
  createdAt: Date;
}

export class TimelineEventsResponseDto {
  @ApiProperty({ 
    description: '타임라인 이벤트 목록',
    type: [TimelineEventDto]
  })
  events: TimelineEventDto[];

  @ApiProperty({ description: '총 이벤트 수' })
  total: number;

  @ApiProperty({ description: '포스트 ID' })
  postId: string;
}

export class SSEConnectionStatsDto {
  @ApiProperty({ description: '총 연결 수' })
  total: number;

  @ApiProperty({ 
    description: '포스트별 연결 수',
    type: 'object',
    additionalProperties: { type: 'number' }
  })
  byPost: Record<string, number>;
}
