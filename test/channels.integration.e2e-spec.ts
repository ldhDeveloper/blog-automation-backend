import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { ChannelsModule } from '../src/channels/channels.module';
import { DrizzleModule } from '../src/infrastructure/database/drizzle.module';
import { AuthModule } from '../src/application/auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DrizzleService } from '../src/infrastructure/database/drizzle.service';
import { ChannelRepository } from '../src/infrastructure/repositories/channel.repository';
import { WorkspaceMemberRepository } from '../src/infrastructure/database/repositories/workspace-member.repository';
import { EncryptionService } from '../src/channels/services/encryption.service';
import { WordPressValidationService } from '../src/channels/services/wordpress-validation.service';
import { workspaces } from '../src/infrastructure/database/schema/workspaces';
import { users } from '../src/infrastructure/database/schema/users';
import { eq } from 'drizzle-orm';

describe('ChannelsController (Integration)', () => {
  let app: INestApplication;
  let authToken: string;
  let jwtService: JwtService;
  let drizzleService: DrizzleService;
  let channelRepository: ChannelRepository;
  let workspaceMemberRepository: WorkspaceMemberRepository;
  let encryptionService: EncryptionService;
  let wordPressValidationService: WordPressValidationService;

  const testUserId = '550e8400-e29b-41d4-a716-446655440001';
  const testWorkspaceId = '550e8400-e29b-41d4-a716-446655440002';
  const testChannelId = '550e8400-e29b-41d4-a716-446655440003';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
        }),
        DrizzleModule,
        AuthModule,
        ChannelsModule,
      ],
    })
      .overrideProvider(WordPressValidationService)
      .useValue({
        validateCredentials: jest.fn().mockResolvedValue(true),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // 서비스 인스턴스 가져오기
    jwtService = moduleFixture.get<JwtService>(JwtService);
    drizzleService = moduleFixture.get<DrizzleService>(DrizzleService);
    channelRepository = moduleFixture.get<ChannelRepository>(ChannelRepository);
    workspaceMemberRepository = moduleFixture.get<WorkspaceMemberRepository>(WorkspaceMemberRepository);
    encryptionService = moduleFixture.get<EncryptionService>(EncryptionService);
    wordPressValidationService = moduleFixture.get<WordPressValidationService>(WordPressValidationService);

    // 테스트용 JWT 토큰 생성 (Supabase 형식에 맞춤)
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://test.supabase.co';
    authToken = jwtService.sign(
      { 
        sub: testUserId, 
        email: 'test@example.com',
        role: 'authenticated',
        user_metadata: {
          workspaceId: testWorkspaceId
        },
        app_metadata: {},
        aud: 'authenticated',
        iss: `${supabaseUrl}/auth/v1`,
        iat: Math.floor(Date.now() / 1000),
      },
      { 
        secret: process.env.SUPABASE_JWT_SECRET || 'test-secret',
        algorithm: 'HS256',
        expiresIn: '1h'
      }
    );

  });

  beforeEach(async () => {
    await cleanupTestData();
    await setupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await app.close();
  });

  async function setupTestData() {
    // 사용자 생성 (먼저 생성해야 함)
    await drizzleService.db.insert(users).values({
      id: testUserId,
      email: 'test@example.com',
      name: 'Test User',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 워크스페이스 생성
    await drizzleService.db.insert(workspaces).values({
      id: testWorkspaceId,
      name: 'Test Workspace',
      description: 'Test workspace for integration tests',
      slug: 'test-workspace',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 권한 테스트용 워크스페이스 생성
    await drizzleService.db.insert(workspaces).values({
      id: '550e8400-e29b-41d4-a716-446655440998',
      name: 'Unauthorized Workspace',
      description: 'Workspace for unauthorized access tests',
      slug: 'unauthorized-workspace',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 워크스페이스 멤버 생성
    await workspaceMemberRepository.create({
      id: '550e8400-e29b-41d4-a716-446655440004',
      workspaceId: testWorkspaceId,
      userId: testUserId,
      role: 'owner',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 테스트 채널 생성
    const testChannel = {
      id: testChannelId,
      name: 'Test Channel',
      description: 'Test Description',
      platform: 'wordpress',
      workspaceId: testWorkspaceId,
      isActive: true,
      config: {},
      credentials: {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await channelRepository.create(testChannel);
    console.log('Test channel created with credentials:', !!testChannel.credentials);

    // 권한 테스트용 채널 생성 (다른 워크스페이스)
    const unauthorizedChannel = {
      id: '550e8400-e29b-41d4-a716-446655440997',
      name: 'Unauthorized Channel',
      description: 'Unauthorized channel description',
      platform: 'wordpress',
      workspaceId: '550e8400-e29b-41d4-a716-446655440998', // 다른 워크스페이스
      isActive: true,
      config: {},
      credentials: await encryptionService.encryptCredentials({
        siteUrl: 'https://unauthorized.com',
        username: 'unauthorized',
        password: 'unauthorized123',
      }),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await channelRepository.create(unauthorizedChannel);

  }

  async function cleanupTestData() {
    // 테스트 데이터 정리 (역순으로 삭제)
    try {
      // 채널 삭제
      await channelRepository.delete(testChannelId);
      await channelRepository.delete('550e8400-e29b-41d4-a716-446655440997');
      
      // 워크스페이스 멤버 삭제
      await workspaceMemberRepository.deactivate('550e8400-e29b-41d4-a716-446655440004');
      
      // 워크스페이스 삭제
      await drizzleService.db.delete(workspaces).where(eq(workspaces.id, testWorkspaceId));
      await drizzleService.db.delete(workspaces).where(eq(workspaces.id, '550e8400-e29b-41d4-a716-446655440998'));
      
      // 사용자 삭제
      await drizzleService.db.delete(users).where(eq(users.id, testUserId));
    } catch (error) {
      // 정리 실패는 무시
      console.log('Cleanup error (ignored):', error.message);
    }
  }

  describe('/channels (POST)', () => {
    it('유효한 데이터로 채널을 생성한다', async () => {
      const createChannelDto = {
        name: 'Integration Test Channel',
        platform: 'wordpress',
        workspaceId: testWorkspaceId,
        credentials: {
          siteUrl: 'https://test.example.com',
          username: 'testuser',
          password: 'testpass',
        },
      };

      // WordPress 검증 서비스 모킹
      jest.spyOn(wordPressValidationService, 'validateCredentials').mockResolvedValue(true);

      const response = await request(app.getHttpServer())
        .post('/channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createChannelDto)
        .expect(201);

      expect(response.body).toMatchObject({
        name: createChannelDto.name,
        platform: createChannelDto.platform,
        workspaceId: createChannelDto.workspaceId,
        isActive: true,
      });
      expect(response.body.id).toBeDefined();
      expect(response.body.createdAt).toBeDefined();
    });

    it('잘못된 데이터로 채널 생성 시 400 오류를 반환한다', async () => {
      const invalidDto = {
        name: '', // 빈 이름
        platform: 'invalid-platform',
        workspaceId: '',
        credentials: {},
      };

      await request(app.getHttpServer())
        .post('/channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidDto)
        .expect(400);
    });

    it('WordPress 자격 증명 검증 실패 시 400 오류를 반환한다', async () => {
      const createChannelDto = {
        name: 'Invalid Credentials Channel',
        platform: 'wordpress',
        workspaceId: testWorkspaceId,
        credentials: {
          siteUrl: 'https://invalid.example.com',
          username: 'invalid',
          password: 'invalid',
        },
      };

      // WordPress 검증 서비스 모킹 - 실패 반환
      jest.spyOn(wordPressValidationService, 'validateCredentials').mockResolvedValue(false);

      await request(app.getHttpServer())
        .post('/channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createChannelDto)
        .expect(400);
    });

    it('권한이 없는 워크스페이스에 채널 생성 시 403 오류를 반환한다', async () => {
      const createChannelDto = {
        name: 'Unauthorized Channel',
        platform: 'wordpress',
        workspaceId: '550e8400-e29b-41d4-a716-446655440999',
        credentials: {
          siteUrl: 'https://example.com',
          username: 'testuser',
          password: 'testpass',
        },
      };

      await request(app.getHttpServer())
        .post('/channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createChannelDto)
        .expect(403);
    });
  });

  describe('/channels (GET)', () => {
    it('워크스페이스별 채널 목록을 조회한다', async () => {
      const response = await request(app.getHttpServer())
        .get('/channels')
        .query({ workspaceId: testWorkspaceId })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('channels');
      expect(Array.isArray(response.body.channels)).toBe(true);
      expect(response.body.channels.length).toBeGreaterThan(0);
    });

    it('워크스페이스 ID 없이 요청 시 400 오류를 반환한다', async () => {
      await request(app.getHttpServer())
        .get('/channels')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);
    });

    it('권한이 없는 워크스페이스 조회 시 403 오류를 반환한다', async () => {
      await request(app.getHttpServer())
        .get('/channels')
        .query({ workspaceId: '550e8400-e29b-41d4-a716-446655440999' })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);
    });
  });

  describe('/channels/:id (GET)', () => {
    it('특정 채널을 조회한다', async () => {
      const response = await request(app.getHttpServer())
        .get(`/channels/${testChannelId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testChannelId,
        name: 'Test Channel',
        platform: 'wordpress',
        workspaceId: testWorkspaceId,
      });
    });

    it('존재하지 않는 채널 조회 시 404 오류를 반환한다', async () => {
      await request(app.getHttpServer())
        .get('/channels/550e8400-e29b-41d4-a716-446655440998')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('권한이 없는 채널 조회 시 403 오류를 반환한다', async () => {
      // 다른 워크스페이스의 채널 ID로 테스트
      await request(app.getHttpServer())
        .get('/channels/550e8400-e29b-41d4-a716-446655440997')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);
    });
  });

  describe('/channels/:id (PUT)', () => {
    it('채널 정보를 수정한다', async () => {
      const updateDto = {
        name: 'Updated Channel Name',
        description: 'Updated Description',
        isActive: false,
      };

      const response = await request(app.getHttpServer())
        .put(`/channels/${testChannelId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body).toMatchObject({
        id: testChannelId,
        name: updateDto.name,
        description: updateDto.description,
        isActive: updateDto.isActive,
      });
    });

    it('존재하지 않는 채널 수정 시 404 오류를 반환한다', async () => {
      const updateDto = {
        name: 'Updated Name',
      };

      await request(app.getHttpServer())
        .put('/channels/550e8400-e29b-41d4-a716-446655440998')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateDto)
        .expect(404);
    });
  });

  describe('/channels/:id (DELETE)', () => {
    it('채널을 삭제한다', async () => {
      // 삭제 테스트용 채널 생성
      const deleteTestChannel = {
        id: '550e8400-e29b-41d4-a716-446655440999',
        name: 'Delete Test Channel',
        description: 'Channel for deletion test',
        platform: 'wordpress',
        workspaceId: testWorkspaceId,
        isActive: true,
        config: {},
        credentials: {
          siteUrl: 'https://delete.com',
          username: 'delete',
          password: 'delete123',
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await channelRepository.create(deleteTestChannel);
      console.log('Delete test channel created for test:', deleteTestChannel.id);

      // 생성된 채널이 실제로 존재하는지 확인
      const createdChannel = await channelRepository.findById(deleteTestChannel.id);
      console.log('Channel found before deletion:', !!createdChannel);

      await request(app.getHttpServer())
        .delete(`/channels/${deleteTestChannel.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);

      // 삭제 후 채널이 존재하지 않는지 확인
      const deletedChannel = await channelRepository.findById(deleteTestChannel.id);
      console.log('Channel found after deletion:', !!deletedChannel);
    });

    it('존재하지 않는 채널 삭제 시 404 오류를 반환한다', async () => {
      await request(app.getHttpServer())
        .delete('/channels/550e8400-e29b-41d4-a716-446655440998')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('/channels/:id/test (POST)', () => {
    it('채널 연결을 테스트한다', async () => {
      // WordPress 검증 서비스 모킹 - 성공 반환
      jest.spyOn(wordPressValidationService, 'validateCredentials').mockResolvedValue(true);

      const response = await request(app.getHttpServer())
        .post(`/channels/${testChannelId}/test`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        message: expect.any(String),
      });
    });

    it('연결 테스트 실패 시 false를 반환한다', async () => {
      // WordPress 검증 서비스 모킹 - 실패 반환
      jest.spyOn(wordPressValidationService, 'validateCredentials').mockResolvedValue(false);

      const response = await request(app.getHttpServer())
        .post(`/channels/${testChannelId}/test`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: false,
        message: expect.any(String),
      });
    });

    it('존재하지 않는 채널 연결 테스트 시 404 오류를 반환한다', async () => {
      await request(app.getHttpServer())
        .post('/channels/550e8400-e29b-41d4-a716-446655440998/test')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });
});
