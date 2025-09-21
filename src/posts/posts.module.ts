import { Module } from '@nestjs/common';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { PostStatusService } from '../application/posts/services/post-status.service';
import { PostStatusController } from '../application/posts/controllers/post-status.controller';
import { PostTimelineService } from '../application/posts/services/post-timeline.service';
import { PostTimelineController } from '../application/posts/controllers/post-timeline.controller';
import { DrizzleModule } from '../infrastructure/database/drizzle.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
  imports: [DrizzleModule, WorkspacesModule],
  controllers: [PostsController, PostStatusController, PostTimelineController],
  providers: [PostsService, PostStatusService, PostTimelineService],
  exports: [PostsService, PostStatusService, PostTimelineService],
})
export class PostsModule {}
