import { SetMetadata } from '@nestjs/common';
import { AuditEventType, AuditSeverity } from './audit-log.types';

export const AUDIT_LOG_KEY = 'audit_log';

export interface AuditLogOptions {
  eventType: AuditEventType;
  severity: AuditSeverity;
  resourceType: string;
  action: string;
  description: string;
  includeRequestBody?: boolean;
  includeResponseBody?: boolean;
  includeUserInfo?: boolean;
}

export const AuditLog = (options: AuditLogOptions) => SetMetadata(AUDIT_LOG_KEY, options);
