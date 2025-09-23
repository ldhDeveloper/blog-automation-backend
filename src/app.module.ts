import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ResponseInterceptor } from './shared/interceptors/response.interceptor';

// Shared Modules
import { SupabaseModule } from './shared/database/supabase.module';
import { DrizzleModule } from './shared/database/drizzle.module';
import { LoggingModule } from './shared/logging/logging.module';
import { FiltersModule } from './shared/filters/filters.module';
import { AuditLogModule } from './shared/audit/audit-log.module';
import { WebhooksModule } from './shared/webhooks/webhooks.module';
import { MonitoringModule } from './shared/monitoring/monitoring.module';

// Feature Modules
import { AuthModule } from './modules/auth/auth.module';
import { WorkspacesModule } from './modules/workspaces/workspaces.module';
import { PostsModule } from './modules/posts/posts.module';
import { TimelineModule } from './modules/timeline/timeline.module';
import { ChannelsModule } from './modules/channels/channels.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { JobsModule } from './modules/jobs/jobs.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    CqrsModule,
    
    // Shared Modules
    SupabaseModule,
    DrizzleModule,
    LoggingModule,
    FiltersModule,
    AuditLogModule,
    WebhooksModule,
    MonitoringModule,
    
    // Feature Modules
    AuthModule,
    WorkspacesModule,
    PostsModule,
    TimelineModule,
    ChannelsModule,
    DashboardModule,
    JobsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
  ],
})
export class AppModule {}
