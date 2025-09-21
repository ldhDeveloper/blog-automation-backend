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
import { ApiException } from '../../common/exceptions/api.exception';

export interface ErrorResponse {
  success: false;
  data: null;
  message: string;
  error: {
    code: string;
    description: string;
  };
  // 기존 필터의 추가 정보 (로깅용)
  metadata?: {
    statusCode: number;
    timestamp: string;
    path: string;
    method: string;
    requestId?: string;
    details?: any;
    severity?: string;
    category?: string;
    isRetryable?: boolean;
    recoverySuggestion?: string;
  };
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
    let errorCode: string;
    let errorDescription: string;
    let details: any;

    if (exception instanceof ApiException) {
      status = exception.getStatus();
      message = exception.message;
      errorCode = exception.error.code;
      errorDescription = exception.error.description;
    } else if (exception instanceof HttpException) {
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
      
      // NestJS 기본 에러 코드 매핑
      switch (status) {
        case HttpStatus.BAD_REQUEST:
          errorCode = 'BAD_REQUEST';
          errorDescription = '잘못된 요청입니다';
          break;
        case HttpStatus.UNAUTHORIZED:
          errorCode = 'UNAUTHORIZED';
          errorDescription = '인증이 필요합니다';
          break;
        case HttpStatus.FORBIDDEN:
          errorCode = 'FORBIDDEN';
          errorDescription = '접근 권한이 없습니다';
          break;
        case HttpStatus.NOT_FOUND:
          errorCode = 'NOT_FOUND';
          errorDescription = '요청한 리소스를 찾을 수 없습니다';
          break;
        case HttpStatus.CONFLICT:
          errorCode = 'CONFLICT';
          errorDescription = '리소스 충돌이 발생했습니다';
          break;
        case HttpStatus.UNPROCESSABLE_ENTITY:
          errorCode = 'VALIDATION_ERROR';
          errorDescription = '입력 데이터 유효성 검사에 실패했습니다';
          break;
        default:
          errorCode = 'INTERNAL_SERVER_ERROR';
          errorDescription = '서버 내부 오류가 발생했습니다';
      }
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = '서버 내부 오류가 발생했습니다';
      errorCode = 'INTERNAL_SERVER_ERROR';
      errorDescription = '예상치 못한 서버 오류가 발생했습니다';
    }

    // 오류 분류
    const classification = this.errorClassificationService.classifyError(exception);

    const errorResponse: ErrorResponse = {
      success: false,
      data: null,
      message,
      error: {
        code: errorCode,
        description: errorDescription,
      },
      metadata: {
        statusCode: status,
        timestamp: new Date().toISOString(),
        path: request.url,
        method: request.method,
        requestId,
        details,
        severity: classification.severity,
        category: classification.category,
        isRetryable: classification.isRetryable,
        recoverySuggestion: classification.recoverySuggestion,
      },
    };

    // 오류 통계 기록
    this.errorStatisticsService.recordError(
      classification,
      message,
      request.url,
    );

    // 에러 로깅 (구조화된 로그) - 더 자세한 정보 포함
    const safeStringify = (obj: any, depth = 0): string => {
      if (depth > 3) return '[Max Depth Reached]';
      if (obj === null) return 'null';
      if (obj === undefined) return 'undefined';
      if (typeof obj === 'string') return obj;
      if (typeof obj === 'number' || typeof obj === 'boolean') return String(obj);
      if (obj instanceof Error) {
        return JSON.stringify({
          name: obj.name,
          message: obj.message,
          stack: obj.stack,
        });
      }
      if (Array.isArray(obj)) {
        return `[${obj.map(item => safeStringify(item, depth + 1)).join(', ')}]`;
      }
      if (typeof obj === 'object') {
        try {
          const result: any = {};
          for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
              result[key] = safeStringify(obj[key], depth + 1);
            }
          }
          return JSON.stringify(result);
        } catch (e) {
          return `[Circular Reference or Unstringifiable Object: ${obj.constructor?.name || 'Unknown'}]`;
        }
      }
      return String(obj);
    };

    this.loggerService.error(
      {
        ...errorResponse.metadata,
        stack: exception instanceof Error ? exception.stack : undefined,
        userAgent: request.get('User-Agent'),
        ip: request.ip || request.connection.remoteAddress,
        userId: (request as any).user?.id,
        classification: {
          severity: classification.severity,
          category: classification.category,
          isRetryable: classification.isRetryable,
        },
        // 원본 에러 객체의 전체 정보 추가 - 안전한 직렬화
        originalError: safeStringify(exception),
        errorString: String(exception),
        errorType: typeof exception,
        errorConstructor: exception?.constructor?.name,
        errorKeys: exception && typeof exception === 'object' ? Object.keys(exception) : [],
        // 추가 디버깅 정보
        errorMessage: exception instanceof Error ? exception.message : 'Not an Error instance',
        errorName: exception instanceof Error ? exception.name : 'Unknown',
      },
      exception instanceof Error ? exception.stack : undefined,
      'GlobalExceptionFilter',
    );

    // 오류 알림 전송 (비동기)
    this.sendErrorNotification(exception, classification, message, request.url, requestId, (request as any).user?.id);

    // ResponseInterceptor에서 이미 응답을 전송했는지 확인
    if (!response.headersSent) {
      response.status(status).json(errorResponse);
    }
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
