import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface ChannelErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  method: string;
  message: string;
  error: string;
  requestId?: string;
  channelId?: string;
  workspaceId?: string;
  platform?: string;
  details?: any;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'validation' | 'authentication' | 'authorization' | 'network' | 'encryption' | 'external-api' | 'database' | 'unknown';
  isRetryable: boolean;
  recoverySuggestion?: string;
}

@Catch()
export class ChannelExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ChannelExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = (request as any).requestId || 'unknown';

    let status: number;
    let message: string;
    let error: string;
    let details: any;
    let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
    let category: 'validation' | 'authentication' | 'authorization' | 'network' | 'encryption' | 'external-api' | 'database' | 'unknown' = 'unknown';
    let isRetryable = false;
    let recoverySuggestion: string | undefined;

    // 채널 관련 컨텍스트 정보 추출
    const channelId = this.extractChannelId(request);
    const workspaceId = this.extractWorkspaceId(request);
    const platform = this.extractPlatform(request);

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

      // 채널 관련 에러 분류
      const classification = this.classifyChannelError(exception, message);
      severity = classification.severity;
      category = classification.category;
      isRetryable = classification.isRetryable;
      recoverySuggestion = classification.recoverySuggestion;
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Internal server error';
      error = 'InternalServerError';
      severity = 'high';
      category = 'unknown';
      isRetryable = false;
    }

    const errorResponse: ChannelErrorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      error,
      requestId,
      channelId,
      workspaceId,
      platform,
      details,
      severity,
      category,
      isRetryable,
      recoverySuggestion,
    };

    // 채널 관련 에러 로깅
    this.logChannelError(exception, errorResponse, request);

    response.status(status).json(errorResponse);
  }

  private extractChannelId(request: Request): string | undefined {
    // URL에서 채널 ID 추출
    const match = request.url.match(/\/channels\/([^\/\?]+)/);
    return match ? match[1] : undefined;
  }

  private extractWorkspaceId(request: Request): string | undefined {
    // 쿼리 파라미터에서 워크스페이스 ID 추출
    return request.query.workspaceId as string;
  }

  private extractPlatform(request: Request): string | undefined {
    // 요청 본문에서 플랫폼 추출
    return (request as any).body?.platform;
  }

  private classifyChannelError(exception: HttpException, message: string): {
    severity: 'low' | 'medium' | 'high' | 'critical';
    category: 'validation' | 'authentication' | 'authorization' | 'network' | 'encryption' | 'external-api' | 'database' | 'unknown';
    isRetryable: boolean;
    recoverySuggestion?: string;
  } {
    const status = exception.getStatus();
    const errorName = exception.name;

    // 상태 코드별 분류
    if (status === 400) {
      return {
        severity: 'low',
        category: 'validation',
        isRetryable: false,
        recoverySuggestion: '요청 데이터를 확인하고 올바른 형식으로 다시 시도하세요.',
      };
    }

    if (status === 401) {
      return {
        severity: 'medium',
        category: 'authentication',
        isRetryable: false,
        recoverySuggestion: '유효한 인증 토큰으로 다시 로그인하세요.',
      };
    }

    if (status === 403) {
      return {
        severity: 'medium',
        category: 'authorization',
        isRetryable: false,
        recoverySuggestion: '해당 작업을 수행할 권한이 없습니다. 관리자에게 문의하세요.',
      };
    }

    if (status === 404) {
      return {
        severity: 'low',
        category: 'validation',
        isRetryable: false,
        recoverySuggestion: '요청한 채널이 존재하지 않습니다. 채널 ID를 확인하세요.',
      };
    }

    if (status === 409) {
      return {
        severity: 'low',
        category: 'validation',
        isRetryable: false,
        recoverySuggestion: '이미 존재하는 채널입니다. 다른 이름을 사용하세요.',
      };
    }

    // 메시지 기반 분류
    if (message.includes('WordPress') || message.includes('자격 증명')) {
      return {
        severity: 'medium',
        category: 'external-api',
        isRetryable: true,
        recoverySuggestion: 'WordPress 사이트 연결 정보를 확인하고 다시 시도하세요.',
      };
    }

    if (message.includes('암호화') || message.includes('복호화')) {
      return {
        severity: 'high',
        category: 'encryption',
        isRetryable: false,
        recoverySuggestion: '암호화 키 설정을 확인하고 관리자에게 문의하세요.',
      };
    }

    if (message.includes('워크스페이스') || message.includes('권한')) {
      return {
        severity: 'medium',
        category: 'authorization',
        isRetryable: false,
        recoverySuggestion: '워크스페이스 멤버십을 확인하고 관리자에게 문의하세요.',
      };
    }

    if (message.includes('네트워크') || message.includes('연결')) {
      return {
        severity: 'medium',
        category: 'network',
        isRetryable: true,
        recoverySuggestion: '네트워크 연결을 확인하고 잠시 후 다시 시도하세요.',
      };
    }

    if (message.includes('데이터베이스') || message.includes('저장')) {
      return {
        severity: 'high',
        category: 'database',
        isRetryable: true,
        recoverySuggestion: '데이터베이스 연결을 확인하고 잠시 후 다시 시도하세요.',
      };
    }

    // 기본값
    return {
      severity: 'medium',
      category: 'unknown',
      isRetryable: false,
      recoverySuggestion: '문제가 지속되면 관리자에게 문의하세요.',
    };
  }

  private logChannelError(exception: unknown, errorResponse: ChannelErrorResponse, request: Request): void {
    const logContext = {
      ...errorResponse,
      stack: exception instanceof Error ? exception.stack : undefined,
      userAgent: request.get('User-Agent'),
      ip: request.ip || request.connection.remoteAddress,
      userId: (request as any).user?.id,
      channelContext: {
        channelId: errorResponse.channelId,
        workspaceId: errorResponse.workspaceId,
        platform: errorResponse.platform,
      },
    };

    if (errorResponse.severity === 'critical' || errorResponse.severity === 'high') {
      this.logger.error(
        `Channel error: ${errorResponse.message}`,
        logContext,
        'ChannelExceptionFilter',
      );
    } else if (errorResponse.severity === 'medium') {
      this.logger.warn(
        `Channel warning: ${errorResponse.message}`,
        logContext,
        'ChannelExceptionFilter',
      );
    } else {
      this.logger.log(
        `Channel info: ${errorResponse.message}`,
        logContext,
        'ChannelExceptionFilter',
      );
    }
  }
}
