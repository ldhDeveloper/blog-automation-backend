import { Module } from '@nestjs/common';
import { AuditLogService } from './audit-log.service';
import { AuditLogController } from './audit-log.controller';
import { AuditLogInterceptor } from './audit-log.interceptor';

@Module({
  providers: [
    AuditLogService,
    AuditLogInterceptor,
  ],
  controllers: [AuditLogController],
  exports: [
    AuditLogService,
    AuditLogInterceptor,
  ],
})
export class AuditLogModule {}
