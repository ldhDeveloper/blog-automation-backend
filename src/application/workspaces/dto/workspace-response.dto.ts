import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WorkspaceRole } from '../../../domain/entities/workspace.entity';

export class WorkspaceResponseDto {
  @ApiProperty({
    description: '워크스페이스 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: '워크스페이스 이름',
    example: 'My Workspace',
  })
  name: string;

  @ApiPropertyOptional({
    description: '워크스페이스 설명',
    example: 'This is my workspace for content management',
  })
  description?: string;

  @ApiProperty({
    description: '워크스페이스 슬러그',
    example: 'my-workspace',
  })
  slug: string;

  @ApiProperty({
    description: '활성 상태',
    example: true,
  })
  isActive: boolean;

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
    description: '현재 사용자의 역할',
    example: WorkspaceRole.OWNER,
    enum: WorkspaceRole,
  })
  userRole?: WorkspaceRole | null;

  @ApiPropertyOptional({
    description: '멤버 수',
    example: 5,
  })
  memberCount?: number;
}
