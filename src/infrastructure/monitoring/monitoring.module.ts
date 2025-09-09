import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { MetricsService } from './metrics.service';
import { MetricsController } from './metrics.controller';
import { HealthController } from './health.controller';
import { MetricsMiddleware } from './metrics.middleware';

@Module({
  imports: [TerminusModule],
  providers: [MetricsService, MetricsMiddleware],
  controllers: [MetricsController, HealthController],
  exports: [MetricsService, MetricsMiddleware],
})
export class MonitoringModule {}
