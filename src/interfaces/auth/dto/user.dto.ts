import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsOptional, IsUUID } from 'class-validator';

export class SignupRequestDto {
  @ApiProperty({ 
    description: 'Supabase 사용자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsUUID()
  id: string;

  @ApiProperty({ 
    description: '사용자 이메일',
    example: 'user@example.com'
  })
  @IsEmail()
  email: string;

  @ApiProperty({ 
    description: '사용자 이름',
    example: '홍길동'
  })
  @IsString()
  name: string;

  @ApiProperty({ 
    description: '프로필 이미지 URL',
    example: 'https://example.com/avatar.jpg',
    required: false
  })
  @IsOptional()
  @IsString()
  avatar?: string;
}

export class UpdateProfileRequestDto {
  @ApiProperty({ 
    description: '사용자 이름',
    example: '홍길동',
    required: false
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ 
    description: '프로필 이미지 URL',
    example: 'https://example.com/avatar.jpg',
    required: false
  })
  @IsOptional()
  @IsString()
  avatar?: string;
}

export class UserResponseDto {
  @ApiProperty({ description: '사용자 ID' })
  id: string;

  @ApiProperty({ description: '사용자 이메일' })
  email: string;

  @ApiProperty({ description: '사용자 이름' })
  name: string;

  @ApiProperty({ description: '프로필 이미지 URL', nullable: true })
  avatar?: string;

  @ApiProperty({ description: '사용자 역할' })
  role: string;

  @ApiProperty({ description: '워크스페이스 ID', nullable: true })
  workspaceId?: string;

  @ApiProperty({ description: '생성일시' })
  createdAt: string;

  @ApiProperty({ description: '수정일시' })
  updatedAt: string;
}

export class ApiResponseDto<T> {
  @ApiProperty({ description: '성공 여부' })
  success: boolean;

  @ApiProperty({ description: '응답 데이터' })
  data: T;

  @ApiProperty({ description: '응답 메시지', required: false })
  message?: string;
}
