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

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    CqrsModule,
    SupabaseModule,
    DrizzleModule,
    AuthModule,
    WorkspacesModule,
    PostsModule,
    LoggingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
