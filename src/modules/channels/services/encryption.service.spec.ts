import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { EncryptionService } from './encryption.service';

describe('EncryptionService', () => {
  let service: EncryptionService;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EncryptionService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'CHANNEL_ENCRYPTION_KEY') {
                return 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2';
              }
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<EncryptionService>(EncryptionService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('encryptCredentials', () => {
    it('자격 증명을 암호화한다', async () => {
      const credentials = {
        username: 'testuser',
        password: 'testpass',
        siteUrl: 'https://example.com',
      };

      const encrypted = await service.encryptCredentials(credentials);

      expect(encrypted).toBeDefined();
      expect(encrypted.username).not.toBe(credentials.username);
      expect(encrypted.password).not.toBe(credentials.password);
      expect(encrypted.siteUrl).not.toBe(credentials.siteUrl);
    });

    it('빈 자격 증명을 처리한다', async () => {
      const credentials = {};

      const encrypted = await service.encryptCredentials(credentials);

      expect(encrypted).toEqual({});
    });

    it('null 값은 암호화하지 않는다', async () => {
      const credentials = {
        username: 'testuser',
        password: undefined,
        siteUrl: undefined,
      };

      const encrypted = await service.encryptCredentials(credentials);

      expect(encrypted.username).not.toBe(credentials.username);
      expect(encrypted.password).toBeUndefined();
      expect(encrypted.siteUrl).toBeUndefined();
    });
  });

  describe('decryptCredentials', () => {
    it('암호화된 자격 증명을 복호화한다', async () => {
      const originalCredentials = {
        username: 'testuser',
        password: 'testpass',
        siteUrl: 'https://example.com',
      };

      const encrypted = await service.encryptCredentials(originalCredentials);
      const decrypted = await service.decryptCredentials(encrypted);

      expect(decrypted).toEqual(originalCredentials);
    });

    it('암호화되지 않은 값은 그대로 반환한다', async () => {
      const credentials = {
        username: 'testuser',
        password: 'plaintext',
        siteUrl: 'https://example.com',
      };

      const decrypted = await service.decryptCredentials(credentials);

      expect(decrypted).toEqual(credentials);
    });
  });

  describe('getEncryptionStatus', () => {
    it('암호화 상태를 반환한다', async () => {
      const status = await service.getEncryptionStatus();

      expect(status).toEqual({
        algorithm: 'aes-256-gcm',
        keyLength: 32,
        isConfigured: true,
      });
    });
  });

  describe('error handling', () => {
    it('잘못된 암호화 데이터 복호화 시 오류를 던진다', async () => {
      // Create a value that looks like encrypted data but is invalid
      const invalidEncrypted = {
        username: 'encrypted:invalid-data-format',
        password: 'testpass',
      };

      // Mock the isEncryptedString method to return true for the invalid data
      const originalIsEncryptedString = service['isEncryptedString'];
      service['isEncryptedString'] = jest.fn().mockReturnValue(true);

      // Mock the decryptString method to throw an error
      const originalDecryptString = service['decryptString'];
      service['decryptString'] = jest.fn().mockRejectedValue(new Error('Invalid encrypted data'));

      await expect(service.decryptCredentials(invalidEncrypted)).rejects.toThrow(
        '자격 증명 복호화에 실패했습니다.'
      );

      // Restore the original methods
      service['isEncryptedString'] = originalIsEncryptedString;
      service['decryptString'] = originalDecryptString;
    });
  });
});
