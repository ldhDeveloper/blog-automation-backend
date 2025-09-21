import { Module } from '@nestjs/common';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { PostStatusService } from './services/post-status.service';
import { PostStatusController } from './controllers/post-status.controller';
import { PostTimelineService } from './services/post-timeline.service';
import { PostTimelineController } from './controllers/post-timeline.controller';
import { DrizzleModule } from '../../shared/database/drizzle.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
  imports: [DrizzleModule, WorkspacesModule],
  controllers: [PostsController, PostStatusController, PostTimelineController],
  providers: [PostsService, PostStatusService, PostTimelineService],
  exports: [PostsService, PostStatusService, PostTimelineService],
})
export class PostsModule {}
