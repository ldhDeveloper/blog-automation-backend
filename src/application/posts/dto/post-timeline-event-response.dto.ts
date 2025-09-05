import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostEventType } from '../../../domain/entities';

export class PostTimelineEventResponseDto {
  @ApiProperty({
    description: '이벤트 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: '게시물 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  postId: string;

  @ApiProperty({
    description: '이벤트 타입',
    enum: PostEventType,
    example: PostEventType.STATUS_CHANGED,
  })
  eventType: PostEventType;

  @ApiPropertyOptional({
    description: '이벤트 설명',
    example: 'Status changed from ideate to draft',
  })
  description: string | null;

  @ApiPropertyOptional({
    description: '이벤트 메타데이터',
    example: { fromStatus: 'ideate', toStatus: 'draft' },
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
