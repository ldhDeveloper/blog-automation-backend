import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SupabaseModule } from './infrastructure/database/supabase.module';
import { DrizzleModule } from './infrastructure/database/drizzle.module';
import { AuthModule } from './application/auth/auth.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { PostsModule } from './posts/posts.module';
import { LoggingModule } from './infrastructure/logging/logging.module';
import { FiltersModule } from './infrastructure/filters/filters.module';
import { AuditLogModule } from './infrastructure/audit/audit-log.module';
import { WebhooksModule } from './infrastructure/webhooks/webhooks.module';
import { MonitoringModule } from './infrastructure/monitoring/monitoring.module';
import { TimelineModule } from './timeline/timeline.module';
import { ChannelsModule } from './channels/channels.module';
import { DashboardModule } from './interfaces/dashboard/dashboard.module';
import { CommonModule } from './common/common.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    CqrsModule,
    CommonModule,
    SupabaseModule,
    DrizzleModule,
    AuthModule,
    WorkspacesModule,
    PostsModule,
    LoggingModule,
    FiltersModule,
    AuditLogModule,
    WebhooksModule,
    MonitoringModule,
    TimelineModule,
    ChannelsModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
