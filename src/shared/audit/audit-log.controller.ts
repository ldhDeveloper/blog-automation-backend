import { 
  Controller, 
  Get, 
  Query, 
  UseGuards, 
  Param,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/auth.guard';
import { AuditLogService } from './audit-log.service';
import { AuditLogQuery, AuditEventType, AuditSeverity } from './audit-log.types';

@ApiTags('Audit Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('audit')
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get('logs')
  @ApiOperation({ summary: '감사 로그 조회' })
  @ApiResponse({ status: 200, description: '감사 로그 목록' })
  @ApiQuery({ name: 'eventTypes', required: false, description: '이벤트 타입 필터' })
  @ApiQuery({ name: 'severity', required: false, description: '심각도 필터' })
  @ApiQuery({ name: 'userId', required: false, description: '사용자 ID 필터' })
  @ApiQuery({ name: 'workspaceId', required: false, description: '워크스페이스 ID 필터' })
  @ApiQuery({ name: 'resourceType', required: false, description: '리소스 타입 필터' })
  @ApiQuery({ name: 'resourceId', required: false, description: '리소스 ID 필터' })
  @ApiQuery({ name: 'startDate', required: false, description: '시작 날짜 (ISO 8601)' })
  @ApiQuery({ name: 'endDate', required: false, description: '종료 날짜 (ISO 8601)' })
  @ApiQuery({ name: 'limit', required: false, description: '페이지 크기 (기본: 100)' })
  @ApiQuery({ name: 'offset', required: false, description: '오프셋 (기본: 0)' })
  async getLogs(
    @Query('eventTypes') eventTypes?: string,
    @Query('severity') severity?: string,
    @Query('userId') userId?: string,
    @Query('workspaceId') workspaceId?: string,
    @Query('resourceType') resourceType?: string,
    @Query('resourceId') resourceId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit', new DefaultValuePipe(100), ParseIntPipe) limit?: number,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset?: number,
  ) {
    const query: AuditLogQuery = {
      eventTypes: eventTypes ? eventTypes.split(',') as AuditEventType[] : undefined,
      severity: severity ? severity.split(',') as AuditSeverity[] : undefined,
      userId,
      workspaceId,
      resourceType,
      resourceId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit,
      offset,
    };

    return this.auditLogService.queryLogs(query);
  }

  @Get('statistics')
  @ApiOperation({ summary: '감사 로그 통계 조회' })
  @ApiResponse({ status: 200, description: '감사 로그 통계 정보' })
  async getStatistics() {
    return this.auditLogService.getStatistics();
  }

  @Get('users/:userId')
  @ApiOperation({ summary: '특정 사용자의 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '사용자별 감사 로그 목록' })
  async getLogsByUser(
    @Param('userId') userId: string,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit?: number,
  ) {
    return this.auditLogService.getLogsByUser(userId, limit);
  }

  @Get('workspaces/:workspaceId')
  @ApiOperation({ summary: '특정 워크스페이스의 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '워크스페이스별 감사 로그 목록' })
  async getLogsByWorkspace(
    @Param('workspaceId') workspaceId: string,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit?: number,
  ) {
    return this.auditLogService.getLogsByWorkspace(workspaceId, limit);
  }

  @Get('resources/:resourceType/:resourceId')
  @ApiOperation({ summary: '특정 리소스의 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '리소스별 감사 로그 목록' })
  async getLogsByResource(
    @Param('resourceType') resourceType: string,
    @Param('resourceId') resourceId: string,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit?: number,
  ) {
    return this.auditLogService.getLogsByResource(resourceType, resourceId, limit);
  }

  @Get('critical')
  @ApiOperation({ summary: '중요한 감사 로그 조회' })
  @ApiResponse({ status: 200, description: '중요한 감사 로그 목록' })
  async getCriticalEvents(
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit?: number,
  ) {
    return this.auditLogService.getCriticalEvents(limit);
  }

  @Get('export')
  @ApiOperation({ summary: '감사 로그 내보내기' })
  @ApiResponse({ status: 200, description: '감사 로그 내보내기 데이터' })
  async exportLogs(
    @Query('eventTypes') eventTypes?: string,
    @Query('severity') severity?: string,
    @Query('userId') userId?: string,
    @Query('workspaceId') workspaceId?: string,
    @Query('resourceType') resourceType?: string,
    @Query('resourceId') resourceId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const query: AuditLogQuery = {
      eventTypes: eventTypes ? eventTypes.split(',') as AuditEventType[] : undefined,
      severity: severity ? severity.split(',') as AuditSeverity[] : undefined,
      userId,
      workspaceId,
      resourceType,
      resourceId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    };

    return this.auditLogService.exportLogs(query);
  }
}
