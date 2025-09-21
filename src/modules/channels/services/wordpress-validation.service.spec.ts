import { Test, TestingModule } from '@nestjs/testing';
import { WordPressValidationService } from './wordpress-validation.service';

// fetch 모킹
global.fetch = jest.fn();

describe('WordPressValidationService', () => {
  let service: WordPressValidationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WordPressValidationService],
    }).compile();

    service = module.get<WordPressValidationService>(WordPressValidationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateCredentials', () => {
    it('유효한 자격 증명을 검증한다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ name: 'Test User' }),
      });

      const result = await service.validateCredentials(credentials);

      expect(result).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        'https://example.com/wp-json/wp/v2/users/me',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': expect.stringContaining('Basic'),
          }),
        })
      );
    });

    it('애플리케이션 패스워드 방식으로 검증한다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        apiKey: 'app-password',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ name: 'Test User' }),
      });

      const result = await service.validateCredentials(credentials);

      expect(result).toBe(true);
    });

    it('siteUrl이 없으면 false를 반환한다', async () => {
      const credentials = {
        username: 'testuser',
        password: 'testpass',
      };

      const result = await service.validateCredentials(credentials);

      expect(result).toBe(false);
    });

    it('사용자명이나 비밀번호가 없으면 false를 반환한다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
      };

      const result = await service.validateCredentials(credentials);

      expect(result).toBe(false);
    });

    it('잘못된 URL 형식이면 false를 반환한다', async () => {
      const credentials = {
        siteUrl: 'invalid-url',
        username: 'testuser',
        password: 'testpass',
      };

      const result = await service.validateCredentials(credentials);

      expect(result).toBe(false);
    });

    it('WordPress API 오류 시 false를 반환한다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
      });

      const result = await service.validateCredentials(credentials);

      expect(result).toBe(false);
    });

    it('네트워크 오류 시 false를 반환한다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      };

      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const result = await service.validateCredentials(credentials);

      expect(result).toBe(false);
    });
  });

  describe('getWordPressSiteInfo', () => {
    it('WordPress 사이트 정보를 가져온다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      };

      const siteInfo = {
        name: 'Test Site',
        description: 'A test WordPress site',
        url: 'https://example.com',
        version: '6.0',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => siteInfo,
      });

      const result = await service.getWordPressSiteInfo(credentials);

      expect(result).toEqual(siteInfo);
    });

    it('잘못된 URL이면 null을 반환한다', async () => {
      const credentials = {
        siteUrl: 'invalid-url',
        username: 'testuser',
        password: 'testpass',
      };

      const result = await service.getWordPressSiteInfo(credentials);

      expect(result).toBeNull();
    });

    it('API 오류 시 null을 반환한다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
      });

      const result = await service.getWordPressSiteInfo(credentials);

      expect(result).toBeNull();
    });
  });

  describe('testPostCreation', () => {
    it('포스트 생성 테스트를 수행한다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      };

      const mockPost = {
        id: 123,
        title: 'Test Post - Blog Automation',
        status: 'draft',
      };

      (fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockPost,
        })
        .mockResolvedValueOnce({
          ok: true,
        });

      const result = await service.testPostCreation(credentials);

      expect(result).toBe(true);
      expect(fetch).toHaveBeenCalledTimes(2); // 포스트 생성 + 삭제
    });

    it('siteUrl이 없으면 false를 반환한다', async () => {
      const credentials = {
        username: 'testuser',
        password: 'testpass',
      };

      const result = await service.testPostCreation(credentials);

      expect(result).toBe(false);
    });

    it('포스트 생성 실패 시 false를 반환한다', async () => {
      const credentials = {
        siteUrl: 'https://example.com',
        username: 'testuser',
        password: 'testpass',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
      });

      const result = await service.testPostCreation(credentials);

      expect(result).toBe(false);
    });
  });
});
