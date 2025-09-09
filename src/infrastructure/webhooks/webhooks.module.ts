import { Module } from '@nestjs/common';
import { ErrorWebhookController } from './error-webhook.controller';

@Module({
  controllers: [ErrorWebhookController],
})
export class WebhooksModule {}
