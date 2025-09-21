import { Injectable } from '@nestjs/common';
import { ErrorClassification, ErrorSeverity, ErrorCategory } from './error-classification.service';

export interface ErrorStats {
  totalErrors: number;
  errorsBySeverity: Record<ErrorSeverity, number>;
  errorsByCategory: Record<ErrorCategory, number>;
  errorsByHour: Record<string, number>;
  recentErrors: Array<{
    timestamp: Date;
    severity: ErrorSeverity;
    category: ErrorCategory;
    message: string;
    path: string;
  }>;
  topErrorPaths: Array<{
    path: string;
    count: number;
  }>;
  errorRate: number;
  lastUpdated: Date;
}

@Injectable()
export class ErrorStatisticsService {
  private errorCounts: Map<string, number> = new Map();
  private errorHistory: Array<{
    timestamp: Date;
    severity: ErrorSeverity;
    category: ErrorCategory;
    message: string;
    path: string;
  }> = [];
  private hourlyCounts: Map<string, number> = new Map();
  private pathCounts: Map<string, number> = new Map();
  private startTime: Date = new Date();

  recordError(
    classification: ErrorClassification,
    message: string,
    path: string,
  ): void {
    const now = new Date();
    const hourKey = this.getHourKey(now);
    
    // 전체 오류 수 증가
    this.errorCounts.set('total', (this.errorCounts.get('total') || 0) + 1);
    
    // 심각도별 카운트
    const severityKey = `severity_${classification.severity}`;
    this.errorCounts.set(severityKey, (this.errorCounts.get(severityKey) || 0) + 1);
    
    // 카테고리별 카운트
    const categoryKey = `category_${classification.category}`;
    this.errorCounts.set(categoryKey, (this.errorCounts.get(categoryKey) || 0) + 1);
    
    // 시간별 카운트
    this.hourlyCounts.set(hourKey, (this.hourlyCounts.get(hourKey) || 0) + 1);
    
    // 경로별 카운트
    this.pathCounts.set(path, (this.pathCounts.get(path) || 0) + 1);
    
    // 최근 오류 기록 (최대 100개)
    this.errorHistory.push({
      timestamp: now,
      severity: classification.severity,
      category: classification.category,
      message: Array.isArray(message) 
        ? message.join(', ').substring(0, 200) 
        : String(message).substring(0, 200), // 메시지 길이 제한
      path,
    });
    
    // 오래된 기록 제거 (100개 초과시)
    if (this.errorHistory.length > 100) {
      this.errorHistory = this.errorHistory.slice(-100);
    }
  }

  getStatistics(): ErrorStats {
    const now = new Date();
    const totalErrors = this.errorCounts.get('total') || 0;
    const uptimeMs = now.getTime() - this.startTime.getTime();
    const uptimeHours = uptimeMs / (1000 * 60 * 60);
    const errorRate = uptimeHours > 0 ? totalErrors / uptimeHours : 0;

    return {
      totalErrors,
      errorsBySeverity: {
        [ErrorSeverity.LOW]: this.errorCounts.get('severity_low') || 0,
        [ErrorSeverity.MEDIUM]: this.errorCounts.get('severity_medium') || 0,
        [ErrorSeverity.HIGH]: this.errorCounts.get('severity_high') || 0,
        [ErrorSeverity.CRITICAL]: this.errorCounts.get('severity_critical') || 0,
      },
      errorsByCategory: {
        [ErrorCategory.AUTHENTICATION]: this.errorCounts.get('category_authentication') || 0,
        [ErrorCategory.AUTHORIZATION]: this.errorCounts.get('category_authorization') || 0,
        [ErrorCategory.VALIDATION]: this.errorCounts.get('category_validation') || 0,
        [ErrorCategory.DATABASE]: this.errorCounts.get('category_database') || 0,
        [ErrorCategory.EXTERNAL_SERVICE]: this.errorCounts.get('category_external_service') || 0,
        [ErrorCategory.BUSINESS_LOGIC]: this.errorCounts.get('category_business_logic') || 0,
        [ErrorCategory.SYSTEM]: this.errorCounts.get('category_system') || 0,
        [ErrorCategory.NETWORK]: this.errorCounts.get('category_network') || 0,
        [ErrorCategory.UNKNOWN]: this.errorCounts.get('category_unknown') || 0,
      },
      errorsByHour: Object.fromEntries(this.hourlyCounts),
      recentErrors: [...this.errorHistory].reverse().slice(0, 20),
      topErrorPaths: Array.from(this.pathCounts.entries())
        .map(([path, count]) => ({ path, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      errorRate: Math.round(errorRate * 100) / 100,
      lastUpdated: now,
    };
  }

  resetStatistics(): void {
    this.errorCounts.clear();
    this.errorHistory = [];
    this.hourlyCounts.clear();
    this.pathCounts.clear();
    this.startTime = new Date();
  }

  private getHourKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    return `${year}-${month}-${day}-${hour}`;
  }

  // 특정 시간 범위의 통계
  getStatisticsForPeriod(startDate: Date, endDate: Date): Partial<ErrorStats> {
    const filteredHistory = this.errorHistory.filter(
      error => error.timestamp >= startDate && error.timestamp <= endDate
    );

    const errorsBySeverity: Record<ErrorSeverity, number> = {
      [ErrorSeverity.LOW]: 0,
      [ErrorSeverity.MEDIUM]: 0,
      [ErrorSeverity.HIGH]: 0,
      [ErrorSeverity.CRITICAL]: 0,
    };

    const errorsByCategory: Record<ErrorCategory, number> = {
      [ErrorCategory.AUTHENTICATION]: 0,
      [ErrorCategory.AUTHORIZATION]: 0,
      [ErrorCategory.VALIDATION]: 0,
      [ErrorCategory.DATABASE]: 0,
      [ErrorCategory.EXTERNAL_SERVICE]: 0,
      [ErrorCategory.BUSINESS_LOGIC]: 0,
      [ErrorCategory.SYSTEM]: 0,
      [ErrorCategory.NETWORK]: 0,
      [ErrorCategory.UNKNOWN]: 0,
    };

    filteredHistory.forEach(error => {
      errorsBySeverity[error.severity]++;
      errorsByCategory[error.category]++;
    });

    return {
      totalErrors: filteredHistory.length,
      errorsBySeverity,
      errorsByCategory,
      recentErrors: filteredHistory.slice(-20),
    };
  }
}
