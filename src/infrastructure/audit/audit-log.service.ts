import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { 
  AuditLogEntry, 
  AuditEventType, 
  AuditSeverity, 
  AuditLogQuery, 
  AuditLogStats 
} from './audit-log.types';

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);
  private readonly auditLogs: AuditLogEntry[] = [];
  private readonly maxLogs = 10000; // 최대 보관 로그 수

  constructor(private readonly configService: ConfigService) {}

  async logEvent(
    eventType: AuditEventType,
    severity: AuditSeverity,
    resourceType: string,
    resourceId: string,
    action: string,
    description: string,
    context: {
      userId?: string;
      userEmail?: string;
      workspaceId?: string;
      oldValues?: Record<string, any>;
      newValues?: Record<string, any>;
      metadata?: Record<string, any>;
      ipAddress?: string;
      userAgent?: string;
      requestId?: string;
    } = {},
  ): Promise<void> {
    const auditEntry: AuditLogEntry = {
      id: this.generateId(),
      timestamp: new Date(),
      eventType,
      severity,
      userId: context.userId,
      userEmail: context.userEmail,
      workspaceId: context.workspaceId,
      resourceType,
      resourceId,
      action,
      description,
      oldValues: context.oldValues,
      newValues: context.newValues,
      metadata: context.metadata,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      requestId: context.requestId,
    };

    // 메모리에 저장 (실제 구현에서는 데이터베이스에 저장)
    this.auditLogs.push(auditEntry);

    // 최대 로그 수 초과시 오래된 로그 제거
    if (this.auditLogs.length > this.maxLogs) {
      this.auditLogs.splice(0, this.auditLogs.length - this.maxLogs);
    }

    // 구조화된 로그 출력
    this.logger.log({
      audit: true,
      ...auditEntry,
    }, `Audit Event: ${eventType}`);

    // 심각한 이벤트는 별도 경고
    if (severity === AuditSeverity.CRITICAL || severity === AuditSeverity.HIGH) {
      this.logger.warn(`Critical audit event: ${eventType} - ${description}`, {
        audit: true,
        severity,
        userId: context.userId,
        resourceType,
        resourceId,
      });
    }
  }

  async queryLogs(query: AuditLogQuery): Promise<AuditLogEntry[]> {
    let filteredLogs = [...this.auditLogs];

    // 이벤트 타입 필터
    if (query.eventTypes?.length) {
      filteredLogs = filteredLogs.filter(log => 
        query.eventTypes!.includes(log.eventType)
      );
    }

    // 심각도 필터
    if (query.severity?.length) {
      filteredLogs = filteredLogs.filter(log => 
        query.severity!.includes(log.severity)
      );
    }

    // 사용자 필터
    if (query.userId) {
      filteredLogs = filteredLogs.filter(log => log.userId === query.userId);
    }

    // 워크스페이스 필터
    if (query.workspaceId) {
      filteredLogs = filteredLogs.filter(log => log.workspaceId === query.workspaceId);
    }

    // 리소스 타입 필터
    if (query.resourceType) {
      filteredLogs = filteredLogs.filter(log => log.resourceType === query.resourceType);
    }

    // 리소스 ID 필터
    if (query.resourceId) {
      filteredLogs = filteredLogs.filter(log => log.resourceId === query.resourceId);
    }

    // 날짜 범위 필터
    if (query.startDate) {
      filteredLogs = filteredLogs.filter(log => log.timestamp >= query.startDate!);
    }

    if (query.endDate) {
      filteredLogs = filteredLogs.filter(log => log.timestamp <= query.endDate!);
    }

    // 정렬 (최신순)
    filteredLogs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // 페이지네이션
    const offset = query.offset || 0;
    const limit = query.limit || 100;

    return filteredLogs.slice(offset, offset + limit);
  }

  async getStatistics(): Promise<AuditLogStats> {
    const eventsByType: Record<AuditEventType, number> = {} as any;
    const eventsBySeverity: Record<AuditSeverity, number> = {} as any;
    const userCounts: Map<string, { userId: string; userEmail: string; count: number }> = new Map();
    const workspaceCounts: Map<string, number> = new Map();

    // 모든 이벤트 타입과 심각도 초기화
    Object.values(AuditEventType).forEach(type => {
      eventsByType[type] = 0;
    });

    Object.values(AuditSeverity).forEach(severity => {
      eventsBySeverity[severity] = 0;
    });

    // 통계 계산
    this.auditLogs.forEach(log => {
      eventsByType[log.eventType]++;
      eventsBySeverity[log.severity]++;

      if (log.userId) {
        const existing = userCounts.get(log.userId);
        if (existing) {
          existing.count++;
        } else {
          userCounts.set(log.userId, {
            userId: log.userId,
            userEmail: log.userEmail || 'Unknown',
            count: 1,
          });
        }
      }

      if (log.workspaceId) {
        workspaceCounts.set(log.workspaceId, (workspaceCounts.get(log.workspaceId) || 0) + 1);
      }
    });

    return {
      totalEvents: this.auditLogs.length,
      eventsByType,
      eventsBySeverity,
      eventsByUser: Array.from(userCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      eventsByWorkspace: Array.from(workspaceCounts.entries())
        .map(([workspaceId, count]) => ({ workspaceId, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      recentEvents: this.auditLogs
        .slice(-20)
        .reverse(),
      lastUpdated: new Date(),
    };
  }

  async getLogsByUser(userId: string, limit: number = 50): Promise<AuditLogEntry[]> {
    return this.queryLogs({
      userId,
      limit,
    });
  }

  async getLogsByWorkspace(workspaceId: string, limit: number = 50): Promise<AuditLogEntry[]> {
    return this.queryLogs({
      workspaceId,
      limit,
    });
  }

  async getLogsByResource(resourceType: string, resourceId: string, limit: number = 50): Promise<AuditLogEntry[]> {
    return this.queryLogs({
      resourceType,
      resourceId,
      limit,
    });
  }

  async getCriticalEvents(limit: number = 20): Promise<AuditLogEntry[]> {
    return this.queryLogs({
      severity: [AuditSeverity.CRITICAL, AuditSeverity.HIGH],
      limit,
    });
  }

  async exportLogs(query: AuditLogQuery): Promise<AuditLogEntry[]> {
    // 실제 구현에서는 CSV나 JSON 형태로 내보내기
    return this.queryLogs(query);
  }

  async clearOldLogs(olderThanDays: number = 90): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const initialLength = this.auditLogs.length;
    const filteredLogs = this.auditLogs.filter(log => log.timestamp >= cutoffDate);
    const removedCount = initialLength - filteredLogs.length;

    // 실제 구현에서는 데이터베이스에서 삭제
    this.auditLogs.length = 0;
    this.auditLogs.push(...filteredLogs);

    this.logger.log(`Cleared ${removedCount} old audit logs (older than ${olderThanDays} days)`);
    return removedCount;
  }

  private generateId(): string {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
