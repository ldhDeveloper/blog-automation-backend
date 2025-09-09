import { Module } from '@nestjs/common';
import { ErrorClassificationService } from './error-classification.service';
import { ErrorStatisticsService } from './error-statistics.service';
import { ErrorNotificationService } from './error-notification.service';
import { ErrorStatisticsController } from './error-statistics.controller';
import { LoggingModule } from '../logging/logging.module';

@Module({
  imports: [LoggingModule],
  providers: [
    ErrorClassificationService,
    ErrorStatisticsService,
    ErrorNotificationService,
  ],
  controllers: [ErrorStatisticsController],
  exports: [
    ErrorClassificationService,
    ErrorStatisticsService,
    ErrorNotificationService,
  ],
})
export class FiltersModule {}
