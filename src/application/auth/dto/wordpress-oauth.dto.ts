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
