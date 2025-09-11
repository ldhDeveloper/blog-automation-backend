import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { ChannelsController } from './channels.controller';
import { ChannelsService } from './channels.service';
import { ChannelRepository } from '../infrastructure/repositories/channel.repository';
import { WorkspaceMemberRepository } from '../infrastructure/database/repositories/workspace-member.repository';
import { EncryptionService } from './services/encryption.service';
import { WordPressValidationService } from './services/wordpress-validation.service';
import { ChannelExceptionFilter } from './filters/channel-exception.filter';
import { DrizzleModule } from '../infrastructure/database/drizzle.module';
import { AuthModule } from '../application/auth/auth.module';

@Module({
  imports: [
    DrizzleModule,
    ConfigModule,
    AuthModule,
  ],
  controllers: [ChannelsController],
  providers: [
    ChannelsService,
    ChannelRepository,
    WorkspaceMemberRepository,
    EncryptionService,
    WordPressValidationService,
    {
      provide: APP_FILTER,
      useClass: ChannelExceptionFilter,
    },
  ],
  exports: [ChannelsService],
})
export class ChannelsModule {}
