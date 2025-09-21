import { Injectable, Logger } from '@nestjs/common';
import { ChannelCredentials } from '../../domain/entities/channel.entity';

@Injectable()
export class WordPressValidationService {
  private readonly logger = new Logger(WordPressValidationService.name);

  async validateCredentials(credentials: ChannelCredentials): Promise<boolean> {
    try {
      this.logger.debug('Validating WordPress credentials', credentials);

      // 필수 필드 확인
      if (!credentials.siteUrl) {
        this.logger.warn('WordPress siteUrl is required');
        return false;
      }

      // 사용자명/비밀번호 방식 또는 애플리케이션 패스워드 방식 확인
      const hasUsernamePassword = credentials.username && credentials.password;
      const hasApplicationPassword = credentials.username && credentials.apiKey;

      if (!hasUsernamePassword && !hasApplicationPassword) {
        this.logger.warn('WordPress credentials must include either username/password or username/apiKey');
        return false;
      }

      // 사이트 URL 유효성 검사
      if (!this.isValidUrl(credentials.siteUrl)) {
        this.logger.warn('Invalid WordPress site URL format');
        return false;
      }

      // WordPress API 연결 테스트
      const isValid = await this.testWordPressConnection(credentials);
      
      if (isValid) {
        this.logger.debug('WordPress credentials validation successful');
      } else {
        this.logger.warn('WordPress credentials validation failed');
      }

      return isValid;
    } catch (error) {
      this.logger.error('WordPress credentials validation error:', error);
      return false;
    }
  }

  private async testWordPressConnection(credentials: ChannelCredentials): Promise<boolean> {
    try {
      const { siteUrl, username, password, apiKey } = credentials;
      
      if (!siteUrl) {
        return false;
      }
      
      // WordPress REST API 엔드포인트 URL 구성
      const apiUrl = `${siteUrl.replace(/\/$/, '')}/wp-json`;
      
      // 인증 헤더 구성
      let authHeader: string;
      if (apiKey) {
        // 애플리케이션 패스워드 방식
        authHeader = `Basic ${Buffer.from(`${username}:${apiKey}`).toString('base64')}`;
      } else {
        // 일반 사용자명/비밀번호 방식
        authHeader = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
      }

      console.log('authHeader', authHeader);

      // HTTP 요청 옵션
      const requestOptions: RequestInit = {
        method: 'GET',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/json',
          'User-Agent': 'Blog-Automation-Backend/1.0',
        },
        // 타임아웃 설정 (5초)
        signal: AbortSignal.timeout(5000),
      };

      this.logger.debug(`Testing WordPress connection to: ${apiUrl}`);

      // WordPress API 호출
      const response = await fetch(apiUrl, requestOptions);
      
      if (response.ok) {
        const userData = await response.json();
        this.logger.debug(`WordPress connection successful. User: ${userData.name || userData.slug}`);
        return true;
      } else {
        this.logger.warn(`WordPress API returned status: ${response.status} ${response.statusText}`);
        return false;
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        this.logger.warn('WordPress connection timeout');
      } else {
        this.logger.error('WordPress connection test failed:', error);
      }
      return false;
    }
  }

  private isValidUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }

  async getWordPressSiteInfo(credentials: ChannelCredentials): Promise<{
    name: string;
    description: string;
    url: string;
    version: string;
  } | null> {
    try {
      const { siteUrl, username, password, apiKey } = credentials;
      
      if (!siteUrl || !this.isValidUrl(siteUrl)) {
        return null;
      }

      // WordPress 사이트 정보 API 엔드포인트
      const apiUrl = `${siteUrl.replace(/\/$/, '')}/wp-json/wp/v2`;
      
      let authHeader: string;
      if (apiKey) {
        authHeader = `Basic ${Buffer.from(`${username}:${apiKey}`).toString('base64')}`;
      } else {
        authHeader = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
      }

      const requestOptions: RequestInit = {
        method: 'GET',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/json',
          'User-Agent': 'Blog-Automation-Backend/1.0',
        },
        signal: AbortSignal.timeout(5000),
      };

      const response = await fetch(apiUrl, requestOptions);
      
      if (response.ok) {
        const siteInfo = await response.json();
        return {
          name: siteInfo.name || 'Unknown',
          description: siteInfo.description || '',
          url: siteInfo.url || siteUrl,
          version: siteInfo.version || 'Unknown',
        };
      }

      return null;
    } catch (error) {
      this.logger.error('Failed to get WordPress site info:', error);
      return null;
    }
  }

  async testPostCreation(credentials: ChannelCredentials): Promise<boolean> {
    try {
      const { siteUrl, username, password, apiKey } = credentials;
      
      if (!siteUrl) {
        return false;
      }
      
      // WordPress 포스트 생성 API 엔드포인트
      const apiUrl = `${siteUrl.replace(/\/$/, '')}/wp-json/wp/v2/posts`;
      
      let authHeader: string;
      if (apiKey) {
        authHeader = `Basic ${Buffer.from(`${username}:${apiKey}`).toString('base64')}`;
      } else {
        authHeader = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
      }

      // 테스트용 포스트 데이터
      const testPost = {
        title: 'Test Post - Blog Automation',
        content: 'This is a test post created by Blog Automation Backend.',
        status: 'draft', // 초안으로 생성
        excerpt: 'Test post for connection validation',
      };

      const requestOptions: RequestInit = {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/json',
          'User-Agent': 'Blog-Automation-Backend/1.0',
        },
        body: JSON.stringify(testPost),
        signal: AbortSignal.timeout(10000), // 포스트 생성은 더 오래 걸릴 수 있음
      };

      this.logger.debug('Testing WordPress post creation capability');

      const response = await fetch(apiUrl, requestOptions);
      
      if (response.ok) {
        const postData = await response.json();
        this.logger.debug(`Test post created successfully: ${postData.id}`);
        
        // 테스트 포스트 삭제
        await this.deleteTestPost(credentials, postData.id);
        return true;
      } else {
        this.logger.warn(`WordPress post creation failed: ${response.status} ${response.statusText}`);
        return false;
      }
    } catch (error) {
      this.logger.error('WordPress post creation test failed:', error);
      return false;
    }
  }

  private async deleteTestPost(credentials: ChannelCredentials, postId: number): Promise<void> {
    try {
      const { siteUrl, username, password, apiKey } = credentials;
      
      if (!siteUrl) {
        return;
      }
      
      const apiUrl = `${siteUrl.replace(/\/$/, '')}/wp-json/wp/v2/posts/${postId}?force=true`;
      
      let authHeader: string;
      if (apiKey) {
        authHeader = `Basic ${Buffer.from(`${username}:${apiKey}`).toString('base64')}`;
      } else {
        authHeader = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
      }

      const requestOptions: RequestInit = {
        method: 'DELETE',
        headers: {
          'Authorization': authHeader,
          'User-Agent': 'Blog-Automation-Backend/1.0',
        },
        signal: AbortSignal.timeout(5000),
      };

      await fetch(apiUrl, requestOptions);
      this.logger.debug(`Test post ${postId} deleted successfully`);
    } catch (error) {
      this.logger.warn(`Failed to delete test post ${postId}:`, error);
    }
  }
}
