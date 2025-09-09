import { Controller, Get, HttpStatus, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthCheckService, HealthCheck, MemoryHealthIndicator, DiskHealthIndicator } from '@nestjs/terminus';
import { MetricsService } from './metrics.service';

@ApiTags('monitoring')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    private readonly metricsService: MetricsService,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({ summary: '애플리케이션 헬스 체크' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '애플리케이션의 상태를 반환합니다.',
    schema: {
      example: {
        status: 'ok',
        info: {
          memory_heap: { status: 'up' },
          memory_rss: { status: 'up' },
          storage: { status: 'up' },
        },
        error: {},
        details: {
          memory_heap: { status: 'up' },
          memory_rss: { status: 'up' },
          storage: { status: 'up' },
        },
      },
    },
  })
  @HttpCode(HttpStatus.OK)
  check() {
    return this.health.check([
      // 메모리 사용량 체크 (150MB 제한)
      () => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024),
      () => this.memory.checkRSS('memory_rss', 150 * 1024 * 1024),
      // 디스크 사용량 체크 (90% 제한)
      () => this.disk.checkStorage('storage', { path: '/', thresholdPercent: 0.9 }),
    ]);
  }

  @Get('ready')
  @ApiOperation({ summary: '애플리케이션 준비 상태 체크' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '애플리케이션이 요청을 처리할 준비가 되었는지 확인합니다.',
    schema: {
      example: {
        status: 'ready',
        timestamp: '2023-10-27T10:00:00.000Z',
        uptime: 3600,
        version: '1.0.0',
      },
    },
  })
  @HttpCode(HttpStatus.OK)
  ready() {
    return {
      status: 'ready',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
    };
  }

  @Get('live')
  @ApiOperation({ summary: '애플리케이션 생존 상태 체크' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '애플리케이션이 살아있는지 확인합니다.',
    schema: {
      example: {
        status: 'alive',
        timestamp: '2023-10-27T10:00:00.000Z',
      },
    },
  })
  @HttpCode(HttpStatus.OK)
  live() {
    return {
      status: 'alive',
      timestamp: new Date().toISOString(),
    };
  }
}
