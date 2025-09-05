import { Injectable } from '@nestjs/common';
import { LoggerService } from './logger.service';

export interface AuditLogData {
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  workspaceId?: string;
  details?: Record<string, any>;
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuditLoggerService {
  private readonly logger = new LoggerService();

  logAuditEvent(data: AuditLogData) {
    const auditLog = {
      type: 'AUDIT',
      timestamp: new Date().toISOString(),
      ...data,
    };

    this.logger.log(auditLog, 'AuditLogger');
  }

  logUserAction(
    userId: string,
    action: string,
    resource: string,
    resourceId?: string,
    details?: Record<string, any>,
  ) {
    this.logAuditEvent({
      userId,
      action,
      resource,
      resourceId,
      details,
    });
  }

  logWorkspaceAction(
    userId: string,
    action: string,
    workspaceId: string,
    resource: string,
    resourceId?: string,
    details?: Record<string, any>,
  ) {
    this.logAuditEvent({
      userId,
      action,
      resource,
      resourceId,
      workspaceId,
      details,
    });
  }

  logPermissionChange(
    userId: string,
    targetUserId: string,
    workspaceId: string,
    oldRole: string,
    newRole: string,
  ) {
    this.logAuditEvent({
      userId,
      action: 'PERMISSION_CHANGE',
      resource: 'workspace_member',
      resourceId: targetUserId,
      workspaceId,
      details: {
        targetUserId,
        oldRole,
        newRole,
      },
    });
  }

  logStatusChange(
    userId: string,
    resource: string,
    resourceId: string,
    oldStatus: string,
    newStatus: string,
    workspaceId?: string,
  ) {
    this.logAuditEvent({
      userId,
      action: 'STATUS_CHANGE',
      resource,
      resourceId,
      workspaceId,
      details: {
        oldStatus,
        newStatus,
      },
    });
  }
}
