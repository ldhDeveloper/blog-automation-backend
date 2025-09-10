import { Module } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { WorkspacesController } from './workspaces.controller';
import { WorkspaceMemberService } from '../application/workspaces/workspace-member.service';
import { WorkspaceMemberController } from '../application/workspaces/workspace-member.controller';
import { DrizzleModule } from '../infrastructure/database/drizzle.module';
import { AuthModule } from '../application/auth/auth.module';
import { WorkspacePermissionGuard } from '../infrastructure/auth/guards/workspace-permission.guard';
import { WorkspaceOwnerGuard } from '../infrastructure/auth/guards/workspace-owner.guard';
import { WorkspaceAdminGuard } from '../infrastructure/auth/guards/workspace-admin.guard';
import { AuditLogModule } from '../infrastructure/audit/audit-log.module';

@Module({
  imports: [DrizzleModule, AuthModule, AuditLogModule],
  providers: [
    WorkspacesService, 
    WorkspaceMemberService,
    WorkspacePermissionGuard,
    WorkspaceOwnerGuard,
    WorkspaceAdminGuard,
  ],
  controllers: [WorkspacesController, WorkspaceMemberController],
  exports: [WorkspacesService, WorkspaceMemberService],
})
export class WorkspacesModule {}
