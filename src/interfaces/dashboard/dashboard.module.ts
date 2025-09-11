import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { WorkspacesModule } from '../../workspaces/workspaces.module';

@Module({
  imports: [WorkspacesModule],
  controllers: [DashboardController],
})
export class DashboardModule {}
