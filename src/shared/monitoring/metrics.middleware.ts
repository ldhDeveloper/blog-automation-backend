import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  constructor(private readonly metricsService: MetricsService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    const method = req.method;
    const route = req.route?.path || req.path;

    // 응답이 완료될 때 메트릭 기록
    res.on('finish', () => {
      const duration = (Date.now() - startTime) / 1000; // 초 단위
      const statusCode = res.statusCode;

      // HTTP 요청 메트릭 기록
      this.metricsService.recordHttpRequest(method, route, statusCode, duration);

      // 오류 메트릭 기록 (4xx, 5xx 상태 코드)
      if (statusCode >= 400) {
        const errorType = this.getErrorType(statusCode);
        this.metricsService.recordHttpError(method, route, errorType);
      }
    });

    next();
  }

  private getErrorType(statusCode: number): string {
    if (statusCode >= 400 && statusCode < 500) {
      return 'client_error';
    } else if (statusCode >= 500) {
      return 'server_error';
    }
    return 'unknown';
  }
}
