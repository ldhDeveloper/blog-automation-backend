import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WorkspaceRole } from '../../../domain/entities/workspace.entity';

export class WorkspaceMemberResponseDto {
  @ApiProperty({
    description: '멤버십 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: '워크스페이스 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  workspaceId: string;

  @ApiProperty({
    description: '사용자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: '멤버 역할',
    example: WorkspaceRole.EDITOR,
    enum: WorkspaceRole,
  })
  role: WorkspaceRole;

  @ApiProperty({
    description: '활성 상태',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: '가입일시',
    example: '2024-01-01T00:00:00.000Z',
  })
  joinedAt: Date;

  @ApiProperty({
    description: '생성일시',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: '수정일시',
    example: '2024-01-01T00:00:00.000Z',
  })
  updatedAt: Date;

  @ApiPropertyOptional({
    description: '사용자 이름',
    example: 'John Doe',
  })
  userName?: string;

  @ApiPropertyOptional({
    description: '사용자 이메일',
    example: 'john@example.com',
  })
  userEmail?: string;
}
