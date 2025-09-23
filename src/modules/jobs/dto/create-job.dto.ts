import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, IsUUID, IsNumber, IsObject, IsDateString, Min, Max } from 'class-validator';
import { jobTypeEnum } from '../../../shared/database/schema/jobs';

export class CreateJobDto {
  @ApiProperty({ description: '워크스페이스 ID' })
  @IsUUID()
  workspaceId: string;

  @ApiProperty({ description: '사용자 ID' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ description: '게시물 ID' })
  @IsOptional()
  @IsUUID()
  postId?: string;

  @ApiProperty({ 
    description: '작업 타입',
    enum: jobTypeEnum.enumValues,
    example: 'content_generation'
  })
  @IsEnum(jobTypeEnum.enumValues)
  type: typeof jobTypeEnum.enumValues[number];

  @ApiProperty({ description: '작업 제목' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: '작업 설명' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '작업 데이터' })
  @IsOptional()
  @IsObject()
  payload?: any;

  @ApiPropertyOptional({ description: '우선순위', example: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  priority?: number;

  @ApiPropertyOptional({ description: '예약 실행 시간' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}
