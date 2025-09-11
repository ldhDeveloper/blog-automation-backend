import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './infrastructure/filters/global-exception.filter';
import { LoggingMiddleware } from './infrastructure/logging/logging.middleware';
import { LoggerService } from './infrastructure/logging/logger.service';
import { ErrorClassificationService } from './infrastructure/filters/error-classification.service';
import { ErrorStatisticsService } from './infrastructure/filters/error-statistics.service';
import { ErrorNotificationService } from './infrastructure/filters/error-notification.service';
import { MetricsMiddleware } from './infrastructure/monitoring/metrics.middleware';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // app.setGlobalPrefix('api');
  
  // 전역 유효성 검사 파이프 적용
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));
  
  // 전역 예외 필터 적용
  const loggerService = app.get(LoggerService);
  const errorClassificationService = app.get(ErrorClassificationService);
  const errorStatisticsService = app.get(ErrorStatisticsService);
  const errorNotificationService = app.get(ErrorNotificationService);
  
  app.useGlobalFilters(new GlobalExceptionFilter(
    loggerService,
    errorClassificationService,
    errorStatisticsService,
    errorNotificationService,
  ));
  
  // 로깅 미들웨어 적용
  app.use(new LoggingMiddleware().use.bind(new LoggingMiddleware()));
  
  // 메트릭 미들웨어 적용
  const metricsMiddleware = app.get(MetricsMiddleware);
  app.use(metricsMiddleware.use.bind(metricsMiddleware));
  
  // CORS 설정
  app.enableCors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  
  // Swagger 설정
  if (process.env.NODE_ENV !== 'production') {
    const { SwaggerModule, DocumentBuilder } = await import('@nestjs/swagger');
    const config = new DocumentBuilder()
      .setTitle('Blog Automation API')
      .setDescription('블로그 자동화 백엔드 API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
  }
  
  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  if (process.env.NODE_ENV !== 'production') {
    console.log(`📚 Swagger documentation: http://localhost:${port}/docs`);
  }
}
bootstrap();
