import { Injectable, OnModuleInit } from '@nestjs/common';
import { register, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client';

@Injectable()
export class MetricsService implements OnModuleInit {
  private httpRequestTotal: Counter<string>;
  private httpRequestDuration: Histogram<string>;
  private httpRequestErrors: Counter<string>;
  private activeConnections: Gauge<string>;
  private memoryUsage: Gauge<string>;
  private cpuUsage: Gauge<string>;

  onModuleInit() {
    // 기본 메트릭 수집 활성화
    collectDefaultMetrics({ register });

    // HTTP 요청 총 수
    this.httpRequestTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      registers: [register],
    });

    // HTTP 요청 지속 시간
    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10],
      registers: [register],
    });

    // HTTP 요청 오류 수
    this.httpRequestErrors = new Counter({
      name: 'http_request_errors_total',
      help: 'Total number of HTTP request errors',
      labelNames: ['method', 'route', 'error_type'],
      registers: [register],
    });

    // 활성 연결 수
    this.activeConnections = new Gauge({
      name: 'active_connections',
      help: 'Number of active connections',
      registers: [register],
    });

    // 메모리 사용량
    this.memoryUsage = new Gauge({
      name: 'memory_usage_bytes',
      help: 'Memory usage in bytes',
      labelNames: ['type'],
      registers: [register],
    });

    // CPU 사용량
    this.cpuUsage = new Gauge({
      name: 'cpu_usage_percent',
      help: 'CPU usage percentage',
      registers: [register],
    });

    // 주기적으로 시스템 메트릭 업데이트
    this.startSystemMetricsCollection();
  }

  // HTTP 요청 메트릭 기록
  recordHttpRequest(method: string, route: string, statusCode: number, duration: number) {
    this.httpRequestTotal.inc({ method, route, status_code: statusCode.toString() });
    this.httpRequestDuration.observe({ method, route, status_code: statusCode.toString() }, duration);
  }

  // HTTP 오류 메트릭 기록
  recordHttpError(method: string, route: string, errorType: string) {
    this.httpRequestErrors.inc({ method, route, error_type: errorType });
  }

  // 활성 연결 수 설정
  setActiveConnections(count: number) {
    this.activeConnections.set(count);
  }

  // 메모리 사용량 업데이트
  updateMemoryUsage() {
    const memUsage = process.memoryUsage();
    this.memoryUsage.set({ type: 'rss' }, memUsage.rss);
    this.memoryUsage.set({ type: 'heapTotal' }, memUsage.heapTotal);
    this.memoryUsage.set({ type: 'heapUsed' }, memUsage.heapUsed);
    this.memoryUsage.set({ type: 'external' }, memUsage.external);
  }

  // CPU 사용량 업데이트
  updateCpuUsage() {
    const cpuUsage = process.cpuUsage();
    const totalCpuUsage = (cpuUsage.user + cpuUsage.system) / 1000000; // 마이크로초를 초로 변환
    this.cpuUsage.set(totalCpuUsage);
  }

  // 시스템 메트릭 수집 시작
  private startSystemMetricsCollection() {
    setInterval(() => {
      this.updateMemoryUsage();
      this.updateCpuUsage();
    }, 5000); // 5초마다 업데이트
  }

  // 메트릭 데이터 가져오기
  async getMetrics(): Promise<string> {
    return register.metrics();
  }

  // 메트릭 레지스트리 초기화
  clearMetrics() {
    register.clear();
  }
}
