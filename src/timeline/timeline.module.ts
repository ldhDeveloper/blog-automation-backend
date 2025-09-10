import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { TimelineController } from './timeline.controller';
import { TimelineService } from './timeline.service';
import { DrizzleModule } from '../infrastructure/database/drizzle.module';
import { AuthModule } from '../application/auth/auth.module';

@Module({
  imports: [
    DrizzleModule,
    AuthModule,
    EventEmitterModule.forRoot({
      // 글로벌 이벤트 리스너 활성화
      global: true,
      // 이벤트 네임스페이스 설정
      delimiter: '.',
      // 최대 리스너 수
      maxListeners: 20,
      // 새 리스너 추가 시 경고
      verboseMemoryLeak: false,
      // 무시할 이벤트 패턴
      ignoreErrors: false,
    }),
  ],
  controllers: [TimelineController],
  providers: [TimelineService],
  exports: [TimelineService],
})
export class TimelineModule {}