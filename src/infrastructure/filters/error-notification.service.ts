import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ErrorClassification, ErrorSeverity } from './error-classification.service';

export interface NotificationConfig {
  enabled: boolean;
  webhookUrl?: string;
  slackWebhookUrl?: string;
  emailRecipients?: string[];
  severityThreshold: ErrorSeverity;
  rateLimitMs: number;
}

export interface ErrorNotification {
  id: string;
  timestamp: Date;
  severity: ErrorSeverity;
  category: string;
  message: string;
  path: string;
  requestId?: string;
  userId?: string;
  stack?: string;
  classification: ErrorClassification;
}

@Injectable()
export class ErrorNotificationService {
  private readonly logger = new Logger(ErrorNotificationService.name);
  private readonly notificationHistory: Map<string, Date> = new Map();
  private config: NotificationConfig;

  constructor(private readonly configService: ConfigService) {
    this.config = {
      enabled: this.configService.get<boolean>('ERROR_NOTIFICATIONS_ENABLED', false),
      webhookUrl: this.configService.get<string>('ERROR_WEBHOOK_URL'),
      slackWebhookUrl: this.configService.get<string>('SLACK_WEBHOOK_URL'),
      emailRecipients: this.configService.get<string>('ERROR_EMAIL_RECIPIENTS')?.split(','),
      severityThreshold: this.configService.get<ErrorSeverity>('ERROR_SEVERITY_THRESHOLD', ErrorSeverity.HIGH),
      rateLimitMs: this.configService.get<number>('ERROR_RATE_LIMIT_MS', 60000), // 1분
    };
  }

  async sendNotification(notification: ErrorNotification): Promise<void> {
    if (!this.shouldSendNotification(notification)) {
      return;
    }

    const notificationKey = this.getNotificationKey(notification);
    const lastSent = this.notificationHistory.get(notificationKey);
    const now = new Date();

    // Rate limiting 체크
    if (lastSent && (now.getTime() - lastSent.getTime()) < this.config.rateLimitMs) {
      this.logger.debug(`Notification rate limited for key: ${notificationKey}`);
      return;
    }

    try {
      await this.sendToAllChannels(notification);
      this.notificationHistory.set(notificationKey, now);
    } catch (error) {
      this.logger.error('Failed to send error notification', error);
    }
  }

  private shouldSendNotification(notification: ErrorNotification): boolean {
    if (!this.config.enabled) {
      return false;
    }

    // 심각도 임계값 체크
    const severityOrder = {
      [ErrorSeverity.LOW]: 1,
      [ErrorSeverity.MEDIUM]: 2,
      [ErrorSeverity.HIGH]: 3,
      [ErrorSeverity.CRITICAL]: 4,
    };

    const notificationSeverity = severityOrder[notification.severity];
    const thresholdSeverity = severityOrder[this.config.severityThreshold];

    return notificationSeverity >= thresholdSeverity;
  }

  private getNotificationKey(notification: ErrorNotification): string {
    // 같은 경로의 같은 심각도 오류는 rate limit 적용
    return `${notification.path}:${notification.severity}:${notification.category}`;
  }

  private async sendToAllChannels(notification: ErrorNotification): Promise<void> {
    const promises: Promise<void>[] = [];

    if (this.config.webhookUrl) {
      promises.push(this.sendWebhookNotification(notification));
    }

    if (this.config.slackWebhookUrl) {
      promises.push(this.sendSlackNotification(notification));
    }

    if (this.config.emailRecipients?.length) {
      promises.push(this.sendEmailNotification(notification));
    }

    await Promise.allSettled(promises);
  }

  private async sendWebhookNotification(notification: ErrorNotification): Promise<void> {
    const payload = {
      timestamp: notification.timestamp.toISOString(),
      severity: notification.severity,
      category: notification.category,
      message: notification.message,
      path: notification.path,
      requestId: notification.requestId,
      userId: notification.userId,
      classification: notification.classification,
      environment: this.configService.get('NODE_ENV', 'development'),
      service: 'blog-automation-backend',
    };

    const response = await fetch(this.config.webhookUrl!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Webhook notification failed: ${response.statusText}`);
    }

    this.logger.log(`Webhook notification sent for error: ${notification.id}`);
  }

  private async sendSlackNotification(notification: ErrorNotification): Promise<void> {
    const color = this.getSeverityColor(notification.severity);
    const emoji = this.getSeverityEmoji(notification.severity);

    const payload = {
      attachments: [
        {
          color,
          title: `${emoji} ${notification.severity.toUpperCase()} Error Detected`,
          fields: [
            {
              title: 'Service',
              value: 'blog-automation-backend',
              short: true,
            },
            {
              title: 'Category',
              value: notification.category,
              short: true,
            },
            {
              title: 'Path',
              value: notification.path,
              short: true,
            },
            {
              title: 'Request ID',
              value: notification.requestId || 'N/A',
              short: true,
            },
            {
              title: 'Message',
              value: notification.message,
              short: false,
            },
            {
              title: 'Timestamp',
              value: notification.timestamp.toISOString(),
              short: true,
            },
            {
              title: 'Environment',
              value: this.configService.get('NODE_ENV', 'development'),
              short: true,
            },
          ],
          footer: 'Blog Automation Backend',
          ts: Math.floor(notification.timestamp.getTime() / 1000),
        },
      ],
    };

    const response = await fetch(this.config.slackWebhookUrl!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Slack notification failed: ${response.statusText}`);
    }

    this.logger.log(`Slack notification sent for error: ${notification.id}`);
  }

  private async sendEmailNotification(notification: ErrorNotification): Promise<void> {
    // 이메일 발송은 실제 구현에서는 nodemailer 등을 사용
    this.logger.log(`Email notification would be sent for error: ${notification.id}`);
    this.logger.log(`Recipients: ${this.config.emailRecipients?.join(', ')}`);
  }

  private getSeverityColor(severity: ErrorSeverity): string {
    const colors = {
      [ErrorSeverity.LOW]: '#36a64f',      // Green
      [ErrorSeverity.MEDIUM]: '#ff9500',   // Orange
      [ErrorSeverity.HIGH]: '#ff0000',     // Red
      [ErrorSeverity.CRITICAL]: '#8b0000', // Dark Red
    };
    return colors[severity];
  }

  private getSeverityEmoji(severity: ErrorSeverity): string {
    const emojis = {
      [ErrorSeverity.LOW]: '🟢',
      [ErrorSeverity.MEDIUM]: '🟡',
      [ErrorSeverity.HIGH]: '🔴',
      [ErrorSeverity.CRITICAL]: '🚨',
    };
    return emojis[severity];
  }

  // 알림 설정 업데이트
  updateConfig(newConfig: Partial<NotificationConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.logger.log('Error notification configuration updated');
  }

  // 알림 히스토리 초기화
  clearNotificationHistory(): void {
    this.notificationHistory.clear();
    this.logger.log('Error notification history cleared');
  }
}
