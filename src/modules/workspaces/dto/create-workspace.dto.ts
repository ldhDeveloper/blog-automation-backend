import { IsString, IsOptional, IsNotEmpty, MaxLength, MinLength, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWorkspaceDto {
  @ApiProperty({
    description: '워크스페이스 이름',
    example: 'My Workspace',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({
    description: '워크스페이스 설명',
    example: 'This is my workspace for content management',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: '워크스페이스 슬러그 (URL에 사용)',
    example: 'my-workspace',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @MinLength(3)
  @Matches(/^[a-z0-9-]+$/, {
    message: '슬러그는 소문자, 숫자, 하이픈만 사용할 수 있습니다.',
  })
  slug: string;
}
