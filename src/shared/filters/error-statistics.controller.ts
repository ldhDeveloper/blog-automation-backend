import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/auth.guard';
import { ErrorStatisticsService } from './error-statistics.service';
import { ErrorNotificationService } from './error-notification.service';

@ApiTags('Error Statistics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('errors')
export class ErrorStatisticsController {
  constructor(
    private readonly errorStatisticsService: ErrorStatisticsService,
    private readonly errorNotificationService: ErrorNotificationService,
  ) {}

  @Get('statistics')
  @ApiOperation({ summary: '오류 통계 조회' })
  @ApiResponse({ status: 200, description: '오류 통계 정보' })
  getStatistics() {
    return this.errorStatisticsService.getStatistics();
  }

  @Get('statistics/period')
  @ApiOperation({ summary: '특정 기간 오류 통계 조회' })
  @ApiResponse({ status: 200, description: '특정 기간 오류 통계 정보' })
  getStatisticsForPeriod(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new Error('Invalid date format. Use ISO 8601 format (YYYY-MM-DD)');
    }

    return this.errorStatisticsService.getStatisticsForPeriod(start, end);
  }

  @Get('notifications/config')
  @ApiOperation({ summary: '오류 알림 설정 조회' })
  @ApiResponse({ status: 200, description: '오류 알림 설정 정보' })
  getNotificationConfig() {
    // 알림 설정은 민감한 정보이므로 일부만 반환
    return {
      enabled: true, // 실제로는 config에서 가져와야 함
      severityThreshold: 'HIGH',
      rateLimitMs: 60000,
    };
  }

  @Get('health')
  @ApiOperation({ summary: '오류 시스템 상태 확인' })
  @ApiResponse({ status: 200, description: '오류 시스템 상태' })
  getHealthStatus() {
    const stats = this.errorStatisticsService.getStatistics();
    
    return {
      status: 'healthy',
      totalErrors: stats.totalErrors,
      errorRate: stats.errorRate,
      lastUpdated: stats.lastUpdated,
      criticalErrors: stats.errorsBySeverity.critical,
      highErrors: stats.errorsBySeverity.high,
    };
  }
}
