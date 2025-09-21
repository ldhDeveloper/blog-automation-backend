import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { Request, Response } from 'express';
import { AuditLogService } from './audit-log.service';
import { AUDIT_LOG_KEY, AuditLogOptions } from './audit-log.decorator';
import { AuditEventType, AuditSeverity } from './audit-log.types';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditLogInterceptor.name);

  constructor(
    private readonly auditLogService: AuditLogService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    
    // 감사 로그 설정 가져오기
    const auditOptions = this.reflector.get<AuditLogOptions>(
      AUDIT_LOG_KEY,
      context.getHandler(),
    );

    if (!auditOptions) {
      return next.handle();
    }

    const startTime = Date.now();
    const requestId = (request as any).requestId || 'unknown';
    const userId = (request as any).user?.id;
    const userEmail = (request as any).user?.email;
    const workspaceId = (request as any).user?.workspaceId;

    return next.handle().pipe(
      tap({
        next: (responseData) => {
          this.logAuditEvent(
            auditOptions,
            request,
            response,
            responseData,
            startTime,
            requestId,
            userId,
            userEmail,
            workspaceId,
            false,
          );
        },
        error: (error) => {
          this.logAuditEvent(
            auditOptions,
            request,
            response,
            null,
            startTime,
            requestId,
            userId,
            userEmail,
            workspaceId,
            true,
            error,
          );
        },
      }),
    );
  }

  private async logAuditEvent(
    auditOptions: AuditLogOptions,
    request: Request,
    response: Response,
    responseData: any,
    startTime: number,
    requestId: string,
    userId?: string,
    userEmail?: string,
    workspaceId?: string,
    isError: boolean = false,
    error?: any,
  ): Promise<void> {
    try {
      const duration = Date.now() - startTime;
      const resourceId = this.extractResourceId(request, responseData);
      
      let description = auditOptions.description;
      if (isError) {
        description += ` (실패: ${error?.message || 'Unknown error'})`;
      }

      const metadata: Record<string, any> = {
        method: request.method,
        url: request.url,
        statusCode: response.statusCode,
        duration,
        requestId,
      };

      if (auditOptions.includeRequestBody && request.body) {
        metadata.requestBody = this.sanitizeData(request.body);
      }

      if (auditOptions.includeResponseBody && responseData) {
        metadata.responseBody = this.sanitizeData(responseData);
      }

      if (auditOptions.includeUserInfo) {
        metadata.userInfo = {
          userId,
          userEmail,
          workspaceId,
        };
      }

      if (isError) {
        metadata.error = {
          message: error?.message,
          stack: error?.stack,
        };
      }

      await this.auditLogService.logEvent(
        auditOptions.eventType,
        auditOptions.severity,
        auditOptions.resourceType,
        resourceId,
        auditOptions.action,
        description,
        {
          userId,
          userEmail,
          workspaceId,
          metadata,
          ipAddress: request.ip || request.connection.remoteAddress,
          userAgent: request.get('User-Agent'),
          requestId,
        },
      );
    } catch (error) {
      this.logger.error('Failed to log audit event', error);
    }
  }

  private extractResourceId(request: Request, responseData: any): string {
    // URL 파라미터에서 ID 추출
    const params = request.params;
    if (params.id) {
      return params.id;
    }
    if (params.workspaceId) {
      return params.workspaceId;
    }
    if (params.postId) {
      return params.postId;
    }

    // 응답 데이터에서 ID 추출
    if (responseData?.id) {
      return responseData.id;
    }

    // 기본값
    return 'unknown';
  }

  private sanitizeData(data: any): any {
    if (!data || typeof data !== 'object') {
      return data;
    }

    const sanitized = { ...data };
    
    // 민감한 정보 제거
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'auth'];
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    });

    // 중첩 객체도 처리
    Object.keys(sanitized).forEach(key => {
      if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.sanitizeData(sanitized[key]);
      }
    });

    return sanitized;
  }
}
