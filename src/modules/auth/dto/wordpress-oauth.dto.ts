import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class WordPressOAuthUrlDto {
  @ApiProperty({ 
    description: 'WordPress OAuth 인증 URL',
    example: 'https://public-api.wordpress.com/oauth2/authorize?client_id=12345&redirect_uri=http://localhost:3001/auth/wpcom/callback&response_type=code&scope=global'
  })
  authUrl: string;
}

export class WordPressCallbackDto {
  @ApiProperty({ 
    description: 'WordPress OAuth 인증 코드',
    example: 'abc123def456'
  })
  @IsString()
  code: string;

  @ApiProperty({ 
    description: 'OAuth 상태 값 (선택사항)',
    example: 'random_state_string',
    required: false
  })
  @IsOptional()
  @IsString()
  state?: string;
}

export class WordPressTokenResponse {
  @ApiProperty({ 
    description: 'WordPress Access Token',
    example: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...'
  })
  access_token: string;

  @ApiProperty({ 
    description: 'WordPress Refresh Token',
    example: 'def456ghi789'
  })
  refresh_token: string;

  @ApiProperty({ 
    description: '토큰 타입',
    example: 'bearer'
  })
  token_type: string;

  @ApiProperty({ 
    description: '토큰 만료 시간 (초)',
    example: 3600
  })
  expires_in: number;
}

export class WordPressSiteInfo {
  @ApiProperty({ 
    description: '사이트 ID',
    example: 123456789
  })
  ID: number;

  @ApiProperty({ 
    description: '사이트 이름',
    example: 'My WordPress Site'
  })
  name: string;

  @ApiProperty({ 
    description: '사이트 설명',
    example: 'This is my WordPress site'
  })
  description: string;

  @ApiProperty({ 
    description: '사이트 URL',
    example: 'https://mysite.wordpress.com'
  })
  URL: string;

  @ApiProperty({ 
    description: 'Jetpack 활성화 여부',
    example: false
  })
  jetpack: boolean;

  @ApiProperty({ 
    description: '비공개 사이트 여부',
    example: false
  })
  is_private: boolean;

  @ApiProperty({ 
    description: '팔로우 중인지 여부',
    example: false
  })
  is_following: boolean;

  @ApiProperty({ 
    description: '사용자 권한',
    example: {
      edit_posts: true,
      edit_pages: true,
      edit_others_posts: false,
      edit_others_pages: false,
      delete_posts: true,
      delete_pages: true,
      delete_others_posts: false,
      delete_others_pages: false,
      publish_posts: true,
      publish_pages: true
    }
  })
  capabilities: {
    edit_posts: boolean;
    edit_pages: boolean;
    edit_others_posts: boolean;
    edit_others_pages: boolean;
    delete_posts: boolean;
    delete_pages: boolean;
    delete_others_posts: boolean;
    delete_others_pages: boolean;
    publish_posts: boolean;
    publish_pages: boolean;
  };
}

export class WordPressTokenResponseDto {
  @ApiProperty({ 
    description: 'WordPress Access Token',
    example: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...'
  })
  accessToken: string;

  @ApiProperty({ 
    description: 'WordPress Refresh Token',
    example: 'def456ghi789'
  })
  refreshToken: string;

  @ApiProperty({ 
    description: 'WordPress 사이트 정보',
    example: {
      siteUrl: 'https://mysite.wordpress.com',
      siteId: '12345678',
      siteName: 'My WordPress Site'
    }
  })
  siteInfo: {
    siteUrl: string;
    siteId: string;
    siteName: string;
  };
}

export class WordPressTestConnectionDto {
  @ApiProperty({ 
    description: '연결 테스트 결과',
    example: true
  })
  success: boolean;

  @ApiProperty({ 
    description: '연결 테스트 메시지',
    example: 'WordPress 연결 성공'
  })
  message: string;

  @ApiProperty({ 
    description: '사용자 정보 (성공 시)',
    required: false,
    example: {
      username: 'testuser',
      displayName: 'Test User',
      primaryBlogUrl: 'https://testuser.wordpress.com'
    }
  })
  userInfo?: {
    username: string;
    displayName: string;
    primaryBlogUrl: string;
  };

  @ApiProperty({ 
    description: '에러 메시지 (실패 시)',
    required: false,
    example: 'WordPress 연결 실패'
  })
  error?: string;
}
