import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsNumber, IsObject, IsString, Min, Max } from 'class-validator';
import { jobStatusEnum } from '../../../shared/database/schema/jobs';

export class UpdateJobStatusDto {
  @ApiProperty({ 
    description: '작업 상태',
    enum: jobStatusEnum.enumValues,
    example: 'running'
  })
  @IsEnum(jobStatusEnum.enumValues)
  status: typeof jobStatusEnum.enumValues[number];

  @ApiPropertyOptional({ description: '작업 결과' })
  @IsOptional()
  @IsObject()
  result?: any;

  @ApiPropertyOptional({ description: '오류 메시지' })
  @IsOptional()
  @IsString()
  error?: string;

  @ApiPropertyOptional({ description: '진행률 (0-100)', example: 50 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  progress?: number;
}
