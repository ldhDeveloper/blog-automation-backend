import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { WorkspaceRole } from '../../../domain/entities/workspace.entity';

export class UpdateMemberRoleDto {
  @ApiProperty({
    description: '새로운 멤버 역할',
    example: WorkspaceRole.ADMIN,
    enum: WorkspaceRole,
  })
  @IsEnum(WorkspaceRole)
  role: WorkspaceRole;
}
