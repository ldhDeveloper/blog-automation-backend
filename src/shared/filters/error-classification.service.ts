import { Injectable } from '@nestjs/common';
import { HttpException, HttpStatus } from '@nestjs/common';

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum ErrorCategory {
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  VALIDATION = 'validation',
  DATABASE = 'database',
  EXTERNAL_SERVICE = 'external_service',
  BUSINESS_LOGIC = 'business_logic',
  SYSTEM = 'system',
  NETWORK = 'network',
  UNKNOWN = 'unknown',
}

export interface ErrorClassification {
  severity: ErrorSeverity;
  category: ErrorCategory;
  isRetryable: boolean;
  recoverySuggestion?: string;
  shouldNotify: boolean;
}

@Injectable()
export class ErrorClassificationService {
  classifyError(exception: unknown): ErrorClassification {
    if (exception instanceof HttpException) {
      return this.classifyHttpException(exception);
    }

    if (exception instanceof Error) {
      return this.classifyGenericError(exception);
    }

    return {
      severity: ErrorSeverity.HIGH,
      category: ErrorCategory.UNKNOWN,
      isRetryable: false,
      shouldNotify: true,
    };
  }

  private classifyHttpException(exception: HttpException): ErrorClassification {
    const status = exception.getStatus();
    const message = exception.message.toLowerCase();

    // 인증 관련 오류
    if (status === HttpStatus.UNAUTHORIZED) {
      return {
        severity: ErrorSeverity.MEDIUM,
        category: ErrorCategory.AUTHENTICATION,
        isRetryable: false,
        recoverySuggestion: '유효한 인증 토큰을 제공하세요.',
        shouldNotify: false,
      };
    }

    // 권한 관련 오류
    if (status === HttpStatus.FORBIDDEN) {
      return {
        severity: ErrorSeverity.MEDIUM,
        category: ErrorCategory.AUTHORIZATION,
        isRetryable: false,
        recoverySuggestion: '필요한 권한이 있는지 확인하세요.',
        shouldNotify: false,
      };
    }

    // 유효성 검사 오류
    if (status === HttpStatus.BAD_REQUEST) {
      return {
        severity: ErrorSeverity.LOW,
        category: ErrorCategory.VALIDATION,
        isRetryable: false,
        recoverySuggestion: '요청 데이터를 확인하고 올바른 형식으로 다시 시도하세요.',
        shouldNotify: false,
      };
    }

    // 리소스 없음
    if (status === HttpStatus.NOT_FOUND) {
      return {
        severity: ErrorSeverity.LOW,
        category: ErrorCategory.BUSINESS_LOGIC,
        isRetryable: false,
        recoverySuggestion: '요청한 리소스가 존재하는지 확인하세요.',
        shouldNotify: false,
      };
    }

    // 서버 오류
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      return {
        severity: ErrorSeverity.CRITICAL,
        category: ErrorCategory.SYSTEM,
        isRetryable: true,
        recoverySuggestion: '잠시 후 다시 시도하세요. 문제가 지속되면 관리자에게 문의하세요.',
        shouldNotify: true,
      };
    }

    return {
      severity: ErrorSeverity.MEDIUM,
      category: ErrorCategory.BUSINESS_LOGIC,
      isRetryable: false,
      shouldNotify: false,
    };
  }

  private classifyGenericError(exception: Error): ErrorClassification {
    const message = exception.message.toLowerCase();
    const stack = exception.stack || '';

    // 데이터베이스 관련 오류
    if (this.isDatabaseError(exception)) {
      return {
        severity: ErrorSeverity.HIGH,
        category: ErrorCategory.DATABASE,
        isRetryable: true,
        recoverySuggestion: '데이터베이스 연결을 확인하고 다시 시도하세요.',
        shouldNotify: true,
      };
    }

    // 네트워크 관련 오류
    if (this.isNetworkError(exception)) {
      return {
        severity: ErrorSeverity.MEDIUM,
        category: ErrorCategory.NETWORK,
        isRetryable: true,
        recoverySuggestion: '네트워크 연결을 확인하고 다시 시도하세요.',
        shouldNotify: false,
      };
    }

    // 외부 서비스 오류
    if (this.isExternalServiceError(exception)) {
      return {
        severity: ErrorSeverity.HIGH,
        category: ErrorCategory.EXTERNAL_SERVICE,
        isRetryable: true,
        recoverySuggestion: '외부 서비스 상태를 확인하고 다시 시도하세요.',
        shouldNotify: true,
      };
    }

    // 일반적인 시스템 오류
    return {
      severity: ErrorSeverity.HIGH,
      category: ErrorCategory.SYSTEM,
      isRetryable: false,
      recoverySuggestion: '시스템 관리자에게 문의하세요.',
      shouldNotify: true,
    };
  }

  private isDatabaseError(exception: Error): boolean {
    const message = exception.message.toLowerCase();
    const stack = exception.stack?.toLowerCase() || '';
    
    return (
      message.includes('database') ||
      message.includes('connection') ||
      message.includes('query') ||
      message.includes('sql') ||
      message.includes('postgres') ||
      message.includes('drizzle') ||
      stack.includes('database') ||
      stack.includes('postgres')
    );
  }

  private isNetworkError(exception: Error): boolean {
    const message = exception.message.toLowerCase();
    
    return (
      message.includes('network') ||
      message.includes('timeout') ||
      message.includes('connection') ||
      message.includes('econnreset') ||
      message.includes('enotfound') ||
      message.includes('eaddrinuse')
    );
  }

  private isExternalServiceError(exception: Error): boolean {
    const message = exception.message.toLowerCase();
    const stack = exception.stack?.toLowerCase() || '';
    
    return (
      message.includes('supabase') ||
      message.includes('external') ||
      message.includes('api') ||
      message.includes('service') ||
      stack.includes('supabase') ||
      stack.includes('external')
    );
  }
}
