import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Job, jobStatusEnum, jobTypeEnum } from '../../../shared/database/schema/jobs';

export class JobResponseDto {
  @ApiProperty({ description: '작업 ID' })
  id: string;

  @ApiProperty({ description: '워크스페이스 ID' })
  workspaceId: string;

  @ApiProperty({ description: '사용자 ID' })
  userId: string;

  @ApiPropertyOptional({ description: '게시물 ID' })
  postId?: string;

  @ApiProperty({ 
    description: '작업 타입',
    enum: jobTypeEnum.enumValues,
    example: 'content_generation'
  })
  type: typeof jobTypeEnum.enumValues[number];

  @ApiProperty({ 
    description: '작업 상태',
    enum: jobStatusEnum.enumValues,
    example: 'pending'
  })
  status: typeof jobStatusEnum.enumValues[number];

  @ApiProperty({ description: '작업 제목' })
  title: string;

  @ApiPropertyOptional({ description: '작업 설명' })
  description?: string;

  @ApiPropertyOptional({ description: '작업 데이터' })
  payload?: any;

  @ApiPropertyOptional({ description: '작업 결과' })
  result?: any;

  @ApiPropertyOptional({ description: '오류 메시지' })
  error?: string;

  @ApiProperty({ description: '진행률 (0-100)', example: 50 })
  progress: number;

  @ApiProperty({ description: '우선순위', example: 0 })
  priority: number;

  @ApiPropertyOptional({ description: '예약 실행 시간' })
  scheduledAt?: Date;

  @ApiPropertyOptional({ description: '시작 시간' })
  startedAt?: Date;

  @ApiPropertyOptional({ description: '완료 시간' })
  completedAt?: Date;

  @ApiProperty({ description: '생성 시간' })
  createdAt: Date;

  @ApiProperty({ description: '수정 시간' })
  updatedAt: Date;

  constructor(job: Job) {
    this.id = job.id;
    this.workspaceId = job.workspaceId;
    this.userId = job.userId;
    this.postId = job.postId || undefined;
    this.type = job.type;
    this.status = job.status;
    this.title = job.title;
    this.description = job.description || undefined;
    this.payload = job.payload;
    this.result = job.result;
    this.error = job.error || undefined;
    this.progress = job.progress || 0;
    this.priority = job.priority || 0;
    this.scheduledAt = job.scheduledAt || undefined;
    this.startedAt = job.startedAt || undefined;
    this.completedAt = job.completedAt || undefined;
    this.createdAt = job.createdAt;
    this.updatedAt = job.updatedAt;
  }
}
