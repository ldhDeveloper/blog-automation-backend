import { Module } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { WorkspacesController } from './workspaces.controller';
import { WorkspaceMemberService } from './workspace-member.service';
import { WorkspaceMemberController } from './workspace-member.controller';
import { DrizzleModule } from '../../shared/database/drizzle.module';
import { AuthModule } from '../auth/auth.module';
import { WorkspacePermissionGuard } from '../../shared/guards/workspace-permission.guard';
import { WorkspaceOwnerGuard } from '../../shared/guards/workspace-owner.guard';
import { WorkspaceAdminGuard } from '../../shared/guards/workspace-admin.guard';
import { AuditLogModule } from '../../shared/audit/audit-log.module';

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
