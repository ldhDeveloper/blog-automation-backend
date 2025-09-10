import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import * as request from 'supertest';
import { TimelineModule } from './timeline.module';
import { DrizzleModule } from '../infrastructure/database/drizzle.module';
import { AuthModule } from '../application/auth/auth.module';

describe('Timeline Integration Tests', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
        }),
        EventEmitterModule.forRoot({
          global: true,
          delimiter: '.',
          maxListeners: 20,
          verboseMemoryLeak: false,
          ignoreErrors: false,
        }),
        DrizzleModule,
        AuthModule,
        TimelineModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /posts/:postId/timeline', () => {
    it('인증 없이 접근 시 401 오류를 반환한다', () => {
      return request(app.getHttpServer())
        .get('/posts/test-post/timeline')
        .expect(401);
    });

    it('유효한 JWT 토큰으로 타임라인 이벤트를 조회한다', async () => {
      const mockJwtToken = 'eyJhbGciOiJIUzI1NiIsImtpZCI6Ik9TZktoKzBBS3g2bDVzSVciLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL29vZGx1b2N2YmdxdWFra3Bqc2p0LnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiJhZWViNTU3Ny1jMzAzLTQ3MjgtOTI3YS01MDllMWY3MGJkNjkiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzU3NTAzMzUwLCJpYXQiOjE3NTc0OTk3NTAsImVtYWlsIjoibGRoODIwNkBnbWFpbC5jb20iLCJwaG9uZSI6IiIsImFwcF9tZXRhZGF0YSI6eyJwcm92aWRlciI6ImVtYWlsIiwicHJvdmlkZXJzIjpbImVtYWlsIiwiZ2l0aHViIl19LCJ1c2VyX21ldGFkYXRhIjp7ImF2YXRhcl91cmwiOiJodHRwczovL2F2YXRhcnMuZ2l0aHVidXNlcmNvbnRlbnQuY29tL3UvMjQ4NjgwOTM_dj00IiwiZW1haWwiOiJsZGg4MjA2QGdtYWlsLmNvbSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJmdWxsX25hbWUiOiLsnbTrj5ntm4giLCJpc3MiOiJodHRwczovL2FwaS5naXRodWIuY29tIiwibmFtZSI6IuydtOuPme2biCIsInBob25lX3ZlcmlmaWVkIjpmYWxzZSwicHJlZmVycmVkX3VzZXJuYW1lIjoibGRoRGV2ZWxvcGVyIiwicHJvdmlkZXJfaWQiOiIyNDg2ODA5MyIsInN1YiI6IjI0ODY4MDkzIiwidXNlcl9uYW1lIjoibGRoRGV2ZWxvcGVyIn0sInJvbGUiOiJhdXRoZW50aWNhdGVkIiwiYWFsIjoiYWFsMSIsImFtciI6W3sibWV0aG9kIjoib2F1dGgiLCJ0aW1lc3RhbXAiOjE3NTc0OTk3NTB9XSwic2Vzc2lvbl9pZCI6IjM4ZDM5M2Y1LWI3YzAtNGM2Ny1hY2QxLWFhNzNjZTlhOTM1YyIsImlzX2Fub255bW91cyI6ZmFsc2V9.l0UB89uAh8k8oC36oCAjN928MtUob1qSHqQHLESFUYM';

      return request(app.getHttpServer())
        .get('/posts/test-post/timeline')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('events');
          expect(res.body).toHaveProperty('total');
          expect(res.body).toHaveProperty('postId');
          expect(Array.isArray(res.body.events)).toBe(true);
        });
    });

    it('limit 쿼리 파라미터를 처리한다', async () => {
      const mockJwtToken = 'eyJhbGciOiJIUzI1NiIsImtpZCI6Ik9TZktoKzBBS3g2bDVzSVciLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL29vZGx1b2N2YmdxdWFra3Bqc2p0LnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiJhZWViNTU3Ny1jMzAzLTQ3MjgtOTI3YS01MDllMWY3MGJkNjkiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzU3NTAzMzUwLCJpYXQiOjE3NTc0OTk3NTAsImVtYWlsIjoibGRoODIwNkBnbWFpbC5jb20iLCJwaG9uZSI6IiIsImFwcF9tZXRhZGF0YSI6eyJwcm92aWRlciI6ImVtYWlsIiwicHJvdmlkZXJzIjpbImVtYWlsIiwiZ2l0aHViIl19LCJ1c2VyX21ldGFkYXRhIjp7ImF2YXRhcl91cmwiOiJodHRwczovL2F2YXRhcnMuZ2l0aHVidXNlcmNvbnRlbnQuY29tL3UvMjQ4NjgwOTM_dj00IiwiZW1haWwiOiJsZGg4MjA2QGdtYWlsLmNvbSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJmdWxsX25hbWUiOiLsnbTrj5ntm4giLCJpc3MiOiJodHRwczovL2FwaS5naXRodWIuY29tIiwibmFtZSI6IuydtOuPme2biCIsInBob25lX3ZlcmlmaWVkIjpmYWxzZSwicHJlZmVycmVkX3VzZXJuYW1lIjoibGRoRGV2ZWxvcGVyIiwicHJvdmlkZXJfaWQiOiIyNDg2ODA5MyIsInN1YiI6IjI0ODY4MDkzIiwidXNlcl9uYW1lIjoibGRoRGV2ZWxvcGVyIn0sInJvbGUiOiJhdXRoZW50aWNhdGVkIiwiYWFsIjoiYWFsMSIsImFtciI6W3sibWV0aG9kIjoib2F1dGgiLCJ0aW1lc3RhbXAiOjE3NTc0OTk3NTB9XSwic2Vzc2lvbl9pZCI6IjM4ZDM5M2Y1LWI3YzAtNGM2Ny1hY2QxLWFhNzNjZTlhOTM1YyIsImlzX2Fub255bW91cyI6ZmFsc2V9.l0UB89uAh8k8oC36oCAjN928MtUob1qSHqQHLESFUYM';

      return request(app.getHttpServer())
        .get('/posts/test-post/timeline?limit=10')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);
    });
  });

  describe('GET /posts/:postId/timeline/stream', () => {
    it('인증 없이 접근 시 401 오류를 반환한다', () => {
      return request(app.getHttpServer())
        .get('/posts/test-post/timeline/stream')
        .expect(401);
    });

    it('유효한 JWT 토큰으로 SSE 스트림을 시작한다', async () => {
      const mockJwtToken = 'eyJhbGciOiJIUzI1NiIsImtpZCI6Ik9TZktoKzBBS3g2bDVzSVciLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL29vZGx1b2N2YmdxdWFra3Bqc2p0LnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiJhZWViNTU3Ny1jMzAzLTQ3MjgtOTI3YS01MDllMWY3MGJkNjkiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzU3NTAzMzUwLCJpYXQiOjE3NTc0OTk3NTAsImVtYWlsIjoibGRoODIwNkBnbWFpbC5jb20iLCJwaG9uZSI6IiIsImFwcF9tZXRhZGF0YSI6eyJwcm92aWRlciI6ImVtYWlsIiwicHJvdmlkZXJzIjpbImVtYWlsIiwiZ2l0aHViIl19LCJ1c2VyX21ldGFkYXRhIjp7ImF2YXRhcl91cmwiOiJodHRwczovL2F2YXRhcnMuZ2l0aHVidXNlcmNvbnRlbnQuY29tL3UvMjQ4NjgwOTM_dj00IiwiZW1haWwiOiJsZGg4MjA2QGdtYWlsLmNvbSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJmdWxsX25hbWUiOiLsnbTrj5ntm4giLCJpc3MiOiJodHRwczovL2FwaS5naXRodWIuY29tIiwibmFtZSI6IuydtOuPme2biCIsInBob25lX3ZlcmlmaWVkIjpmYWxzZSwicHJlZmVycmVkX3VzZXJuYW1lIjoibGRoRGV2ZWxvcGVyIiwicHJvdmlkZXJfaWQiOiIyNDg2ODA5MyIsInN1YiI6IjI0ODY4MDkzIiwidXNlcl9uYW1lIjoibGRoRGV2ZWxvcGVyIn0sInJvbGUiOiJhdXRoZW50aWNhdGVkIiwiYWFsIjoiYWFsMSIsImFtciI6W3sibWV0aG9kIjoib2F1dGgiLCJ0aW1lc3RhbXAiOjE3NTc0OTk3NTB9XSwic2Vzc2lvbl9pZCI6IjM4ZDM5M2Y1LWI3YzAtNGM2Ny1hY2QxLWFhNzNjZTlhOTM1YyIsImlzX2Fub255bW91cyI6ZmFsc2V9.l0UB89uAh8k8oC36oCAjN928MtUob1qSHqQHLESFUYM';

      return request(app.getHttpServer())
        .get('/posts/test-post/timeline/stream')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200)
        .expect('Content-Type', 'text/event-stream')
        .expect('Cache-Control', 'no-cache')
        .expect('Connection', 'keep-alive');
    });

    it('Last-Event-ID 쿼리 파라미터를 처리한다', async () => {
      const mockJwtToken = 'eyJhbGciOiJIUzI1NiIsImtpZCI6Ik9TZktoKzBBS3g2bDVzSVciLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL29vZGx1b2N2YmdxdWFra3Bqc2p0LnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiJhZWViNTU3Ny1jMzAzLTQ3MjgtOTI3YS01MDllMWY3MGJkNjkiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzU3NTAzMzUwLCJpYXQiOjE3NTc0OTk3NTAsImVtYWlsIjoibGRoODIwNkBnbWFpbC5jb20iLCJwaG9uZSI6IiIsImFwcF9tZXRhZGF0YSI6eyJwcm92aWRlciI6ImVtYWlsIiwicHJvdmlkZXJzIjpbImVtYWlsIiwiZ2l0aHViIl19LCJ1c2VyX21ldGFkYXRhIjp7ImF2YXRhcl91cmwiOiJodHRwczovL2F2YXRhcnMuZ2l0aHVidXNlcmNvbnRlbnQuY29tL3UvMjQ4NjgwOTM_dj00IiwiZW1haWwiOiJsZGg4MjA2QGdtYWlsLmNvbSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJmdWxsX25hbWUiOiLsnbTrj5ntm4giLCJpc3MiOiJodHRwczovL2FwaS5naXRodWIuY29tIiwibmFtZSI6IuydtOuPme2biCIsInBob25lX3ZlcmlmaWVkIjpmYWxzZSwicHJlZmVycmVkX3VzZXJuYW1lIjoibGRoRGV2ZWxvcGVyIiwicHJvdmlkZXJfaWQiOiIyNDg2ODA5MyIsInN1YiI6IjI0ODY4MDkzIiwidXNlcl9uYW1lIjoibGRoRGV2ZWxvcGVyIn0sInJvbGUiOiJhdXRoZW50aWNhdGVkIiwiYWFsIjoiYWFsMSIsImFtciI6W3sibWV0aG9kIjoib2F1dGgiLCJ0aW1lc3RhbXAiOjE3NTc0OTk3NTB9XSwic2Vzc2lvbl9pZCI6IjM4ZDM5M2Y1LWI3YzAtNGM2Ny1hY2QxLWFhNzNjZTlhOTM1YyIsImlzX2Fub255bW91cyI6ZmFsc2V9.l0UB89uAh8k8oC36oCAjN928MtUob1qSHqQHLESFUYM';

      return request(app.getHttpServer())
        .get('/posts/test-post/timeline/stream?lastEventId=event-123')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200)
        .expect('Content-Type', 'text/event-stream');
    });
  });

  describe('GET /posts/:postId/timeline/stats', () => {
    it('인증 없이 접근 시 401 오류를 반환한다', () => {
      return request(app.getHttpServer())
        .get('/posts/test-post/timeline/stats')
        .expect(401);
    });

    it('유효한 JWT 토큰으로 연결 상태를 조회한다', async () => {
      const mockJwtToken = 'eyJhbGciOiJIUzI1NiIsImtpZCI6Ik9TZktoKzBBS3g2bDVzSVciLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL29vZGx1b2N2YmdxdWFra3Bqc2p0LnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiJhZWViNTU3Ny1jMzAzLTQ3MjgtOTI3YS01MDllMWY3MGJkNjkiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzU3NTAzMzUwLCJpYXQiOjE3NTc0OTk3NTAsImVtYWlsIjoibGRoODIwNkBnbWFpbC5jb20iLCJwaG9uZSI6IiIsImFwcF9tZXRhZGF0YSI6eyJwcm92aWRlciI6ImVtYWlsIiwicHJvdmlkZXJzIjpbImVtYWlsIiwiZ2l0aHViIl19LCJ1c2VyX21ldGFkYXRhIjp7ImF2YXRhcl91cmwiOiJodHRwczovL2F2YXRhcnMuZ2l0aHVidXNlcmNvbnRlbnQuY29tL3UvMjQ4NjgwOTM_dj00IiwiZW1haWwiOiJsZGg4MjA2QGdtYWlsLmNvbSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJmdWxsX25hbWUiOiLsnbTrj5ntm4giLCJpc3MiOiJodHRwczovL2FwaS5naXRodWIuY29tIiwibmFtZSI6IuydtOuPme2biCIsInBob25lX3ZlcmlmaWVkIjpmYWxzZSwicHJlZmVycmVkX3VzZXJuYW1lIjoibGRoRGV2ZWxvcGVyIiwicHJvdmlkZXJfaWQiOiIyNDg2ODA5MyIsInN1YiI6IjI0ODY4MDkzIiwidXNlcl9uYW1lIjoibGRoRGV2ZWxvcGVyIn0sInJvbGUiOiJhdXRoZW50aWNhdGVkIiwiYWFsIjoiYWFsMSIsImFtciI6W3sibWV0aG9kIjoib2F1dGgiLCJ0aW1lc3RhbXAiOjE3NTc0OTk3NTB9XSwic2Vzc2lvbl9pZCI6IjM4ZDM5M2Y1LWI3YzAtNGM2Ny1hY2QxLWFhNzNjZTlhOTM1YyIsImlzX2Fub255bW91cyI6ZmFsc2V9.l0UB89uAh8k8oC36oCAjN928MtUob1qSHqQHLESFUYM';

      return request(app.getHttpServer())
        .get('/posts/test-post/timeline/stats')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('total');
          expect(res.body).toHaveProperty('byPost');
          expect(typeof res.body.total).toBe('number');
          expect(typeof res.body.byPost).toBe('object');
        });
    });
  });
});
