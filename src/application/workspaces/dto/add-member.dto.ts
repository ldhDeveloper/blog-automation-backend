import { IsString, IsNotEmpty, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { WorkspaceRole } from '../../../domain/entities/workspace.entity';

export class AddMemberDto {
  @ApiProperty({
    description: '추가할 사용자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({
    description: '멤버 역할',
    example: WorkspaceRole.MEMBER,
    enum: WorkspaceRole,
  })
  @IsEnum(WorkspaceRole)
  role: WorkspaceRole;
}
