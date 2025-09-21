import { Controller, Post, Body, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

interface ErrorWebhookPayload {
  timestamp: string;
  severity: string;
  category: string;
  message: string;
  path: string;
  requestId: string;
  userId?: string;
  classification: {
    severity: string;
    category: string;
    isRetryable: boolean;
    recoverySuggestion?: string;
  };
  environment: string;
  service: string;
}

@ApiTags('Webhooks')
@Controller('api/webhooks')
export class ErrorWebhookController {
  private readonly logger = new Logger(ErrorWebhookController.name);

  @Post('error')
  @ApiOperation({ summary: '오류 알림 웹훅 수신' })
  @ApiResponse({ status: 200, description: '웹훅 처리 완료' })
  async handleErrorWebhook(@Body() payload: ErrorWebhookPayload) {
    this.logger.log('Received error notification webhook', {
      severity: payload.severity,
      category: payload.category,
      message: payload.message,
      path: payload.path,
      requestId: payload.requestId,
      userId: payload.userId,
      environment: payload.environment,
      service: payload.service,
    });

    // 실제 구현에서는 여기서 알림을 처리합니다:
    // - 이메일 발송
    // - Slack 메시지 전송
    // - SMS 발송
    // - 데이터베이스 저장
    // - 외부 모니터링 시스템 연동

    return {
      success: true,
      message: 'Error notification processed successfully',
      timestamp: new Date().toISOString(),
    };
  }
}
