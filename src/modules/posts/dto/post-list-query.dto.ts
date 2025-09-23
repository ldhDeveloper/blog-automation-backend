import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString, IsUUID, IsDateString, IsInt, Min, Max } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PostStatus } from '../../../shared/types';

export class PostListQueryDto {
  @ApiPropertyOptional({
    description: '페이지 번호',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: '페이지 크기',
    example: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    description: '워크스페이스 ID로 필터링',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  workspaceId?: string;

  @ApiPropertyOptional({
    description: '채널 ID로 필터링',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsUUID()
  @IsOptional()
  channelId?: string;

  @ApiPropertyOptional({
    description: '게시물 상태로 필터링',
    enum: PostStatus,
    example: PostStatus.DRAFT,
  })
  @Transform(({ value }) => {
    // 빈 문자열이나 null, undefined인 경우 undefined로 변환
    if (value === '' || value === null || value === undefined) {
      return undefined;
    }
    return value;
  })
  @IsEnum(PostStatus)
  @IsOptional()
  status?: PostStatus;

  @ApiPropertyOptional({
    description: '제목 또는 내용 검색',
    example: '블로그',
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({
    description: '정렬 기준 (createdAt:desc, createdAt:asc, title:asc, title:desc)',
    example: 'createdAt:desc',
  })
  @IsString()
  @IsOptional()
  sort?: string = 'createdAt:desc';

  @ApiPropertyOptional({
    description: '시작 날짜 (YYYY-MM-DD)',
    example: '2024-01-01',
  })
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({
    description: '종료 날짜 (YYYY-MM-DD)',
    example: '2024-12-31',
  })
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({
    description: '예약된 게시물만 조회',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  scheduledOnly?: boolean;

  @ApiPropertyOptional({
    description: '발행된 게시물만 조회',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  publishedOnly?: boolean;
}
