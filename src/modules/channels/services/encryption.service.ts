import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { ChannelCredentials } from '../../../shared/types/channel.entity';

@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32; // 256 bits
  private readonly ivLength = 16; // 128 bits
  private readonly tagLength = 16; // 128 bits

  constructor(private readonly configService: ConfigService) {}

  async encryptCredentials(credentials: ChannelCredentials): Promise<ChannelCredentials> {
    try {
      this.logger.debug('Encrypting channel credentials');

      // 마스터 키 생성 (환경변수에서 가져오거나 새로 생성)
      const masterKey = this.getOrCreateMasterKey();
      
      // 각 자격 증명 필드를 개별적으로 암호화
      const encryptedCredentials: ChannelCredentials = {};

      for (const [key, value] of Object.entries(credentials)) {
        if (value && typeof value === 'string') {
          encryptedCredentials[key] = await this.encryptString(value, masterKey);
        } else {
          encryptedCredentials[key] = value;
        }
      }

      this.logger.debug('Channel credentials encrypted successfully');
      return encryptedCredentials;
    } catch (error) {
      this.logger.error('Failed to encrypt credentials:', error);
      throw new Error('자격 증명 암호화에 실패했습니다.');
    }
  }

  async decryptCredentials(encryptedCredentials: ChannelCredentials): Promise<ChannelCredentials> {
    try {
      this.logger.debug('Decrypting channel credentials');

      // 입력 검증
      if (!encryptedCredentials || typeof encryptedCredentials !== 'object') {
        throw new Error('유효하지 않은 자격 증명 데이터입니다.');
      }

      // 마스터 키 가져오기
      const masterKey = this.getOrCreateMasterKey();
      
      // 각 암호화된 필드를 개별적으로 복호화
      const decryptedCredentials: ChannelCredentials = {};

      for (const [key, value] of Object.entries(encryptedCredentials)) {
        if (value && typeof value === 'string' && this.isEncryptedString(value)) {
          decryptedCredentials[key] = await this.decryptString(value, masterKey);
        } else {
          decryptedCredentials[key] = value;
        }
      }

      this.logger.debug('Channel credentials decrypted successfully');
      return decryptedCredentials;
    } catch (error) {
      this.logger.error('Failed to decrypt credentials:', error);
      throw new Error('자격 증명 복호화에 실패했습니다.');
    }
  }

  private async encryptString(plaintext: string, masterKey: Buffer): Promise<string> {
    try {
      // IV 생성
      const iv = crypto.randomBytes(this.ivLength);
      
      // 암호화기 생성
      const cipher = crypto.createCipheriv(this.algorithm, masterKey, iv);
      cipher.setAAD(Buffer.from('channel-credentials', 'utf8'));

      // 암호화
      let encrypted = cipher.update(plaintext, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      // 인증 태그 가져오기
      const tag = cipher.getAuthTag();

      // IV + 태그 + 암호화된 데이터를 결합하여 Base64로 인코딩
      const combined = Buffer.concat([iv, tag, Buffer.from(encrypted, 'hex')]);
      return combined.toString('base64');
    } catch (error) {
      this.logger.error('String encryption failed:', error);
      throw new Error('문자열 암호화에 실패했습니다.');
    }
  }

  private async decryptString(encryptedData: string, masterKey: Buffer): Promise<string> {
    try {
      // Base64 디코딩
      const combined = Buffer.from(encryptedData, 'base64');
      
      // IV, 태그, 암호화된 데이터 분리
      const iv = combined.subarray(0, this.ivLength);
      const tag = combined.subarray(this.ivLength, this.ivLength + this.tagLength);
      const encrypted = combined.subarray(this.ivLength + this.tagLength);

      // 복호화기 생성
      const decipher = crypto.createDecipheriv(this.algorithm, masterKey, iv);
      decipher.setAAD(Buffer.from('channel-credentials', 'utf8'));
      decipher.setAuthTag(tag);

      // 복호화
      let decrypted = decipher.update(encrypted).toString('utf8');
      decrypted += decipher.final().toString('utf8');

      return decrypted;
    } catch (error) {
      this.logger.error('String decryption failed:', error);
      throw new Error('문자열 복호화에 실패했습니다.');
    }
  }

  private getOrCreateMasterKey(): Buffer {
    // 환경변수에서 마스터 키 가져오기
    let masterKeyHex = this.configService.get<string>('CHANNEL_ENCRYPTION_KEY');
    
    if (!masterKeyHex) {
      this.logger.warn('CHANNEL_ENCRYPTION_KEY not found, generating new key');
      // 개발 환경에서는 새 키 생성 (프로덕션에서는 환경변수 필수)
      masterKeyHex = crypto.randomBytes(this.keyLength).toString('hex');
      this.logger.warn(`Generated new encryption key: ${masterKeyHex}`);
    }

    return Buffer.from(masterKeyHex, 'hex');
  }

  private isEncryptedString(value: string): boolean {
    try {
      // Base64 디코딩 시도
      const decoded = Buffer.from(value, 'base64');
      // 최소 길이 확인 (IV + 태그 + 최소 암호화 데이터)
      return decoded.length >= this.ivLength + this.tagLength + 1;
    } catch {
      return false;
    }
  }

  // 키 로테이션을 위한 메서드 (향후 구현)
  async rotateEncryptionKey(): Promise<void> {
    this.logger.log('Key rotation not implemented yet');
    // TODO: 키 로테이션 로직 구현
  }

  // 암호화 상태 확인
  async getEncryptionStatus(): Promise<{
    algorithm: string;
    keyLength: number;
    isConfigured: boolean;
  }> {
    const masterKey = this.getOrCreateMasterKey();
    return {
      algorithm: this.algorithm,
      keyLength: this.keyLength,
      isConfigured: masterKey.length === this.keyLength,
    };
  }
}
