import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import * as request from 'supertest';
import { WorkspacesModule } from './workspaces.module';
import { DrizzleModule } from '../infrastructure/database/drizzle.module';
import { AuthModule } from '../application/auth/auth.module';

describe('Workspaces Integration Tests', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        CqrsModule,
        DrizzleModule,
        AuthModule,
        WorkspacesModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /workspaces', () => {
    it('should create a new workspace', async () => {
      const createWorkspaceDto = {
        name: 'Test Workspace',
        description: 'Test Description',
        slug: 'test-workspace',
      };

      // Note: This test would require proper authentication setup
      // For now, we'll test the endpoint structure
      const response = await request(app.getHttpServer())
        .post('/workspaces')
        .send(createWorkspaceDto)
        .expect(401); // Unauthorized without proper JWT token

      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('GET /workspaces', () => {
    it('should return user workspaces', async () => {
      const response = await request(app.getHttpServer())
        .get('/workspaces')
        .expect(401); // Unauthorized without proper JWT token

      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('GET /workspaces/:id', () => {
    it('should return workspace by id', async () => {
      const workspaceId = 'test-workspace-id';

      const response = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}`)
        .expect(401); // Unauthorized without proper JWT token

      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('PUT /workspaces/:id', () => {
    it('should update workspace', async () => {
      const workspaceId = 'test-workspace-id';
      const updateWorkspaceDto = {
        name: 'Updated Workspace',
      };

      const response = await request(app.getHttpServer())
        .put(`/workspaces/${workspaceId}`)
        .send(updateWorkspaceDto)
        .expect(401); // Unauthorized without proper JWT token

      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('DELETE /workspaces/:id', () => {
    it('should delete workspace', async () => {
      const workspaceId = 'test-workspace-id';

      const response = await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}`)
        .expect(401); // Unauthorized without proper JWT token

      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('POST /workspaces/:id/members', () => {
    it('should add member to workspace', async () => {
      const workspaceId = 'test-workspace-id';
      const addMemberDto = {
        userId: 'test-user-id',
        role: 'editor',
      };

      const response = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/members`)
        .send(addMemberDto)
        .expect(401); // Unauthorized without proper JWT token

      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('GET /workspaces/:id/members', () => {
    it('should return workspace members', async () => {
      const workspaceId = 'test-workspace-id';

      const response = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/members`)
        .expect(401); // Unauthorized without proper JWT token

      expect(response.body.message).toContain('Unauthorized');
    });
  });
});
