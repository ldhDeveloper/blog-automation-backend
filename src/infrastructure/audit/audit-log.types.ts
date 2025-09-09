export enum AuditEventType {
  // 사용자 관련
  USER_LOGIN = 'user_login',
  USER_LOGOUT = 'user_logout',
  USER_CREATED = 'user_created',
  USER_UPDATED = 'user_updated',
  USER_DELETED = 'user_deleted',
  
  // 워크스페이스 관련
  WORKSPACE_CREATED = 'workspace_created',
  WORKSPACE_UPDATED = 'workspace_updated',
  WORKSPACE_DELETED = 'workspace_deleted',
  
  // 워크스페이스 멤버 관련
  MEMBER_ADDED = 'member_added',
  MEMBER_REMOVED = 'member_removed',
  MEMBER_ROLE_CHANGED = 'member_role_changed',
  MEMBER_ACTIVATED = 'member_activated',
  MEMBER_DEACTIVATED = 'member_deactivated',
  
  // 게시물 관련
  POST_CREATED = 'post_created',
  POST_UPDATED = 'post_updated',
  POST_DELETED = 'post_deleted',
  POST_STATUS_CHANGED = 'post_status_changed',
  POST_PUBLISHED = 'post_published',
  POST_UNPUBLISHED = 'post_unpublished',
  
  // 채널 관련
  CHANNEL_CREATED = 'channel_created',
  CHANNEL_UPDATED = 'channel_updated',
  CHANNEL_DELETED = 'channel_deleted',
  
  // 시스템 관련
  SYSTEM_CONFIG_CHANGED = 'system_config_changed',
  PERMISSION_CHANGED = 'permission_changed',
  DATA_EXPORTED = 'data_exported',
  DATA_IMPORTED = 'data_imported',
}

export enum AuditSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  eventType: AuditEventType;
  severity: AuditSeverity;
  userId?: string;
  userEmail?: string;
  workspaceId?: string;
  resourceType: string;
  resourceId: string;
  action: string;
  description: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
}

export interface AuditLogQuery {
  eventTypes?: AuditEventType[];
  severity?: AuditSeverity[];
  userId?: string;
  workspaceId?: string;
  resourceType?: string;
  resourceId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}

export interface AuditLogStats {
  totalEvents: number;
  eventsByType: Record<AuditEventType, number>;
  eventsBySeverity: Record<AuditSeverity, number>;
  eventsByUser: Array<{
    userId: string;
    userEmail: string;
    count: number;
  }>;
  eventsByWorkspace: Array<{
    workspaceId: string;
    count: number;
  }>;
  recentEvents: AuditLogEntry[];
  lastUpdated: Date;
}
