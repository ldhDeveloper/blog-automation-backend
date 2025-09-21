import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DrizzleService } from './drizzle.service';
import {
  WorkspaceRepository,
  WorkspaceMemberRepository,
  UserRepository,
  PostRepository,
  ChannelRepository,
  JobRepository,
  PostTimelineEventRepository
} from './repositories';
import { TransactionUtil } from './utils/transaction.util';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    DrizzleService,
    TransactionUtil,
    WorkspaceRepository,
    WorkspaceMemberRepository,
    UserRepository,
    PostRepository,
    ChannelRepository,
    JobRepository,
    PostTimelineEventRepository,
  ],
  exports: [
    DrizzleService,
    TransactionUtil,
    WorkspaceRepository,
    WorkspaceMemberRepository,
    UserRepository,
    PostRepository,
    ChannelRepository,
    JobRepository,
    PostTimelineEventRepository,
  ],
})
export class DrizzleModule {}
