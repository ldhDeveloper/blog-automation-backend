import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WordPressTokenResponseDto, WordPressTestConnectionDto, WordPressCallbackDto, WordPressTokenResponse, WordPressSiteInfo } from '../dto/wordpress-oauth.dto';

@Injectable()
export class WordPressOAuthService {
  private readonly logger = new Logger(WordPressOAuthService.name);

  constructor(private configService: ConfigService) {}

  /**
   * WordPress OAuth 인증 URL 생성
   */
  async generateAuthUrl(): Promise<string> {
    try {
      const clientId = this.configService.get('WORDPRESS_CLIENT_ID');
      const redirectUri = this.configService.get('WORDPRESS_REDIRECT_URI');
      
      if (!clientId || !redirectUri) {
        this.logger.error('WordPress OAuth 설정이 누락되었습니다');
        throw new HttpException('WordPress OAuth 설정이 누락되었습니다', HttpStatus.INTERNAL_SERVER_ERROR);
      }

      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'global',
      });

      const authUrl = `https://public-api.wordpress.com/oauth2/authorize?${params.toString()}`;
      this.logger.log(`WordPress OAuth URL 생성: ${authUrl}`);
      
      return authUrl;
    } catch (error) {
      this.logger.error('WordPress OAuth URL 생성 실패:', error);
      throw new HttpException('OAuth URL 생성에 실패했습니다', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 인증 코드를 액세스 토큰으로 교환 (WordPress API 응답 형식)
   */
  async exchangeCodeForTokensRaw(code: string): Promise<WordPressTokenResponse> {
    try {
      const clientId = this.configService.get('WORDPRESS_CLIENT_ID');
      const clientSecret = this.configService.get('WORDPRESS_CLIENT_SECRET');
      const redirectUri = this.configService.get('WORDPRESS_REDIRECT_URI');

      if (!clientId || !clientSecret || !redirectUri) {
        throw new HttpException('WordPress OAuth 설정이 누락되었습니다', HttpStatus.INTERNAL_SERVER_ERROR);
      }

      this.logger.log('WordPress 토큰 교환 시작');

      const response = await fetch('https://public-api.wordpress.com/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
          code,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error('WordPress 토큰 교환 실패:', errorText);
        throw new HttpException('WordPress 토큰 교환 실패', HttpStatus.BAD_REQUEST);
      }

      const tokens = await response.json();
      this.logger.log('WordPress 토큰 교환 성공');

      return tokens;
    } catch (error) {
      this.logger.error('WordPress OAuth 처리 실패:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('WordPress OAuth 처리 실패', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 사용자의 WordPress 사이트 목록 조회
   */
  async getUserSites(accessToken: string): Promise<WordPressSiteInfo[]> {
    try {
      this.logger.log('WordPress 사이트 목록 조회 시작');

      const response = await fetch('https://public-api.wordpress.com/rest/v1.1/me/sites', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error('WordPress 사이트 목록 조회 실패:', errorText);
        throw new HttpException('WordPress 사이트 정보 조회에 실패했습니다', HttpStatus.BAD_REQUEST);
      }

      const data = await response.json();
      this.logger.log('WordPress 사이트 목록 조회 성공');
      
      return data.sites || [];
    } catch (error) {
      this.logger.error('WordPress 사이트 목록 조회 실패:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('WordPress 사이트 정보 조회 중 오류가 발생했습니다', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * WordPress 콜백 처리 메인 메서드
   */
  async handleCallback(callbackDto: WordPressCallbackDto): Promise<WordPressTokenResponseDto> {
    try {
      this.logger.log('WordPress OAuth 콜백 처리 시작');

      // 1. 인증 코드를 액세스 토큰으로 교환
      const tokens = await this.exchangeCodeForTokensRaw(callbackDto.code);
      
      // 2. 사용자 사이트 정보 조회
      const sites = await this.getUserSites(tokens.access_token);
      
      if (sites.length === 0) {
        throw new HttpException('WordPress 사이트를 찾을 수 없습니다', HttpStatus.NOT_FOUND);
      }

      // 3. 첫 번째 사이트 정보 사용 (또는 사용자가 선택하도록 할 수 있음)
      const primarySite = sites[0];
      
      // 4. 응답 데이터 구성
      const result = {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        siteInfo: {
          siteUrl: primarySite.URL,
          siteId: primarySite.ID.toString(),
          siteName: primarySite.name,
        },
      };

      this.logger.log('WordPress OAuth 콜백 처리 성공');
      return result;
    } catch (error) {
      this.logger.error('WordPress 콜백 처리 오류:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('WordPress OAuth 콜백 처리 중 오류가 발생했습니다', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 인증 코드를 액세스 토큰으로 교환 (기존 메서드 - 호환성 유지)
   */
  async exchangeCodeForTokens(code: string): Promise<WordPressTokenResponseDto> {
    try {
      const clientId = this.configService.get('WORDPRESS_CLIENT_ID');
      const clientSecret = this.configService.get('WORDPRESS_CLIENT_SECRET');
      const redirectUri = this.configService.get('WORDPRESS_REDIRECT_URI');

      if (!clientId || !clientSecret || !redirectUri) {
        throw new HttpException('WordPress OAuth 설정이 누락되었습니다', HttpStatus.INTERNAL_SERVER_ERROR);
      }

      this.logger.log('WordPress 토큰 교환 시작');

      // WordPress.com API로 토큰 교환
      const tokenResponse = await fetch('https://public-api.wordpress.com/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
          code,
        }),
      });

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        this.logger.error('WordPress 토큰 교환 실패:', errorText);
        throw new HttpException('WordPress 토큰 교환 실패', HttpStatus.BAD_REQUEST);
      }

      const tokens = await tokenResponse.json();
      this.logger.log('WordPress 토큰 교환 성공');

      // 사이트 정보 조회
      const siteInfo = await this.getSiteInfo(tokens.access_token);

      return {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        siteInfo,
      };
    } catch (error) {
      this.logger.error('WordPress OAuth 처리 실패:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('WordPress OAuth 처리 실패', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 액세스 토큰으로 사이트 정보 조회
   */
  private async getSiteInfo(accessToken: string) {
    try {
      this.logger.log('WordPress 사이트 정보 조회 시작');

      const response = await fetch('https://public-api.wordpress.com/rest/v1.1/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        this.logger.warn('WordPress 사이트 정보 조회 실패');
        throw new Error('사이트 정보 조회 실패');
      }

      const userInfo = await response.json();
      this.logger.log('WordPress 사이트 정보 조회 성공');
      
      return {
        siteUrl: userInfo.primary_blog_url || userInfo.URL,
        siteId: userInfo.primary_blog_id?.toString() || '',
        siteName: userInfo.display_name || userInfo.username || 'WordPress Site',
      };
    } catch (error) {
      this.logger.error('WordPress 사이트 정보 조회 실패:', error);
      // 사이트 정보 조회 실패 시 기본값 반환
      return {
        siteUrl: '',
        siteId: '',
        siteName: 'WordPress Site',
      };
    }
  }

  /**
   * 액세스 토큰 유효성 검증
   */
  async validateToken(accessToken: string): Promise<boolean> {
    try {
      this.logger.log('WordPress 토큰 유효성 검증 시작');

      const response = await fetch('https://public-api.wordpress.com/rest/v1.1/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const isValid = response.ok;
      this.logger.log(`WordPress 토큰 유효성 검증 결과: ${isValid ? '유효' : '무효'}`);
      
      return isValid;
    } catch (error) {
      this.logger.error('WordPress 토큰 검증 실패:', error);
      return false;
    }
  }

  /**
   * WordPress 연결 테스트
   */
  async testConnection(token: string): Promise<WordPressTestConnectionDto> {
    try {
      this.logger.log('WordPress 연결 테스트 시작');

      if (!token) {
        return {
          success: false,
          message: '토큰이 제공되지 않았습니다',
        };
      }

      const response = await fetch('https://public-api.wordpress.com/rest/v1.1/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const userInfo = await response.json();
        this.logger.log('WordPress 연결 테스트 성공');
        
        return {
          success: true,
          message: 'WordPress 연결 성공',
          userInfo: {
            username: userInfo.username,
            displayName: userInfo.display_name,
            primaryBlogUrl: userInfo.primary_blog_url,
          },
        };
      } else {
        this.logger.warn(`WordPress 연결 테스트 실패: ${response.status}`);
        return {
          success: false,
          message: 'WordPress 연결 실패',
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }
    } catch (error) {
      this.logger.error('WordPress 연결 테스트 오류:', error);
      return {
        success: false,
        message: 'WordPress 연결 오류',
        error: error.message,
      };
    }
  }

  /**
   * 리프레시 토큰으로 액세스 토큰 갱신
   */
  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const clientId = this.configService.get('WORDPRESS_CLIENT_ID');
      const clientSecret = this.configService.get('WORDPRESS_CLIENT_SECRET');

      if (!clientId || !clientSecret) {
        throw new HttpException('WordPress OAuth 설정이 누락되었습니다', HttpStatus.INTERNAL_SERVER_ERROR);
      }

      this.logger.log('WordPress 토큰 갱신 시작');

      const response = await fetch('https://public-api.wordpress.com/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error('WordPress 토큰 갱신 실패:', errorText);
        throw new HttpException('토큰 갱신 실패', HttpStatus.BAD_REQUEST);
      }

      const tokens = await response.json();
      this.logger.log('WordPress 토큰 갱신 성공');

      return {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
      };
    } catch (error) {
      this.logger.error('WordPress 토큰 갱신 실패:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('토큰 갱신 처리 중 오류가 발생했습니다', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
