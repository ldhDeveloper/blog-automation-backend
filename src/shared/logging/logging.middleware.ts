import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger(LoggingMiddleware.name);

  use(req: Request, res: Response, next: NextFunction) {
    const requestId = uuidv4();
    const startTime = Date.now();
    
    // POST 요청의 경우 Raw Body 확인
    if (req.method === 'POST' && req.url === '/posts') {
      this.logger.log('=== LoggingMiddleware POST /posts ===');
      this.logger.log('Raw Body:', JSON.stringify(req.body, null, 2));
      this.logger.log('Body Type:', typeof req.body);
      this.logger.log('Body Keys:', Object.keys(req.body || {}));
      this.logger.log('Content-Type:', req.get('Content-Type'));
      this.logger.log('=====================================');
    }
    
    // 요청 정보 로깅
    this.logger.log({
      requestId,
      method: req.method,
      url: req.url,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      timestamp: new Date().toISOString(),
      type: 'REQUEST',
      headers: req.headers,
      body: req.body,
    });

    // 응답 완료 시 로깅
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      
      this.logger.log({
        requestId,
        method: req.method,
        url: req.url,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
        type: 'RESPONSE',
      });
    });

    next();
  }
}
