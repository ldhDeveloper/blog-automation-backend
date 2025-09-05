import { Module, Global } from '@nestjs/common';
import { LoggerService } from './logger.service';
import { AuditLoggerService } from './audit-logger.service';

@Global()
@Module({
  providers: [LoggerService, AuditLoggerService],
  exports: [LoggerService, AuditLoggerService],
})
export class LoggingModule {}
