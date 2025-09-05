import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PostStatus } from '../../../domain/entities';

export class UpdatePostStatusDto {
  @ApiProperty({
    description: '새로운 게시물 상태',
    enum: PostStatus,
    example: PostStatus.DRAFT,
  })
  @IsEnum(PostStatus)
  status: PostStatus;

  @ApiPropertyOptional({
    description: '상태 변경 사유',
    example: '초안 작성 완료',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}
