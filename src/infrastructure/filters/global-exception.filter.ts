import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { LoggerService } from '../logging/logger.service';
import { ErrorClassificationService } from './error-classification.service';
import { ErrorStatisticsService } from './error-statistics.service';
import { ErrorNotificationService } from './error-notification.service';

export interface ErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  method: string;
  message: string;
  error?: string;
  requestId?: string;
  details?: any;
  severity?: string;
  category?: string;
  isRetryable?: boolean;
  recoverySuggestion?: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(
    private readonly loggerService: LoggerService,
    private readonly errorClassificationService: ErrorClassificationService,
    private readonly errorStatisticsService: ErrorStatisticsService,
    private readonly errorNotificationService: ErrorNotificationService,
  ) {}

  async catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = (request as any).requestId || 'unknown';

    let status: number;
    let message: string;
    let error: string;
    let details: any;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || exception.message;
        details = responseObj.details;
      } else {
        message = exception.message;
      }
      
      error = exception.name;
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Internal server error';
      error = 'InternalServerError';
    }

    // 오류 분류
    const classification = this.errorClassificationService.classifyError(exception);

    const errorResponse: ErrorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      error,
      requestId,
      details,
      severity: classification.severity,
      category: classification.category,
      isRetryable: classification.isRetryable,
      recoverySuggestion: classification.recoverySuggestion,
    };

    // 오류 통계 기록
    this.errorStatisticsService.recordError(
      classification,
      message,
      request.url,
    );

    // 에러 로깅 (구조화된 로그)
    this.loggerService.error(
      {
        ...errorResponse,
        stack: exception instanceof Error ? exception.stack : undefined,
        userAgent: request.get('User-Agent'),
        ip: request.ip || request.connection.remoteAddress,
        userId: (request as any).user?.id,
        classification: {
          severity: classification.severity,
          category: classification.category,
          isRetryable: classification.isRetryable,
        },
      },
      exception instanceof Error ? exception.stack : undefined,
      'GlobalExceptionFilter',
    );

    // 오류 알림 전송 (비동기)
    this.sendErrorNotification(exception, classification, message, request.url, requestId, (request as any).user?.id);

    response.status(status).json(errorResponse);
  }

  private async sendErrorNotification(
    exception: unknown,
    classification: any,
    message: string,
    path: string,
    requestId: string,
    userId?: string,
  ): Promise<void> {
    try {
      const notification = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
        severity: classification.severity,
        category: classification.category,
        message,
        path,
        requestId,
        userId,
        stack: exception instanceof Error ? exception.stack : undefined,
        classification,
      };

      await this.errorNotificationService.sendNotification(notification);
    } catch (error) {
      this.logger.error('Failed to send error notification', error);
    }
  }
}
