import { 
  Controller, 
  Post, 
  Body, 
  Get, 
  Query, 
  HttpCode, 
  HttpStatus,
  Logger 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { WordPressOAuthService } from './services/wordpress-oauth.service';
import { 
  WordPressOAuthUrlDto, 
  WordPressCallbackDto, 
  WordPressTokenResponseDto,
  WordPressTestConnectionDto 
} from './dto/wordpress-oauth.dto';
import { ApiResponseDto } from '../../shared/dto/api-response.dto';

@ApiTags('WordPress OAuth')
@Controller('auth/wordpress')
export class WordPressOAuthController {
  private readonly logger = new Logger(WordPressOAuthController.name);

  constructor(private readonly wordpressOAuthService: WordPressOAuthService) {}

  @Post('oauth-url')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'WordPress OAuth 인증 URL 생성',
    description: 'WordPress.com OAuth 인증을 위한 URL을 생성합니다.'
  })
  @ApiResponse({
    status: 200,
    description: 'OAuth 인증 URL이 성공적으로 생성되었습니다.',
    type: ApiResponseDto<WordPressOAuthUrlDto>,
  })
  @ApiResponse({
    status: 500,
    description: 'OAuth URL 생성에 실패했습니다.',
  })
  async generateAuthUrl(): Promise<WordPressOAuthUrlDto> {
    this.logger.log('WordPress OAuth URL 생성 요청');
    
    try {
      const authUrl = await this.wordpressOAuthService.generateAuthUrl();
      this.logger.log(`생성된 OAuth URL: ${authUrl}`);
      
      return { authUrl };
    } catch (error) {
      this.logger.error('OAuth URL 생성 실패:', error);
      throw error;
    }
  }

  @Post('callback')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'WordPress OAuth 콜백 처리',
    description: 'WordPress.com OAuth 인증 후 받은 코드를 토큰으로 교환하고 사이트 정보를 조회합니다.'
  })
  @ApiResponse({
    status: 200,
    description: '토큰 교환 및 사이트 정보 조회가 성공적으로 완료되었습니다.',
    type: ApiResponseDto<WordPressTokenResponseDto>,
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 인증 코드입니다.',
  })
  @ApiResponse({
    status: 404,
    description: 'WordPress 사이트를 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 500,
    description: '토큰 교환 처리 중 오류가 발생했습니다.',
  })
  async handleCallback(@Body() callbackDto: WordPressCallbackDto): Promise<WordPressTokenResponseDto> {
    this.logger.log('WordPress OAuth 콜백 처리:', {
      code: callbackDto.code ? 'present' : 'missing',
      state: callbackDto.state ? 'present' : 'missing',
    });
    
    try {
      const result = await this.wordpressOAuthService.handleCallback(callbackDto);
      
      this.logger.log('WordPress OAuth 콜백 처리 성공:', {
        siteUrl: result.siteInfo.siteUrl,
        siteId: result.siteInfo.siteId,
        hasAccessToken: !!result.accessToken,
        hasRefreshToken: !!result.refreshToken,
      });
      
      return result;
    } catch (error) {
      this.logger.error('WordPress OAuth 콜백 처리 실패:', error);
      throw error;
    }
  }

  @Get('test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'WordPress 연결 테스트',
    description: '제공된 토큰으로 WordPress.com 연결을 테스트합니다.'
  })
  @ApiQuery({
    name: 'token',
    description: '테스트할 WordPress 액세스 토큰',
    required: true,
    example: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...'
  })
  @ApiResponse({
    status: 200,
    description: '연결 테스트가 완료되었습니다.',
    type: ApiResponseDto<WordPressTestConnectionDto>,
  })
  async testConnection(@Query('token') token: string): Promise<WordPressTestConnectionDto> {
    this.logger.log(`WordPress 연결 테스트: ${token ? '토큰 제공됨' : '토큰 없음'}`);
    
    try {
      const result = await this.wordpressOAuthService.testConnection(token);
      this.logger.log(`연결 테스트 결과: ${result.success ? '성공' : '실패'}`);
      
      return result;
    } catch (error) {
      this.logger.error('연결 테스트 실패:', error);
      return {
        success: false,
        message: '연결 테스트 중 오류가 발생했습니다',
        error: error.message,
      };
    }
  }

  @Post('refresh-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'WordPress 토큰 갱신',
    description: '리프레시 토큰을 사용하여 액세스 토큰을 갱신합니다.'
  })
  @ApiResponse({
    status: 200,
    description: '토큰 갱신이 성공적으로 완료되었습니다.',
    type: ApiResponseDto<{ accessToken: string; refreshToken: string }>,
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 리프레시 토큰입니다.',
  })
  @ApiResponse({
    status: 500,
    description: '토큰 갱신 처리 중 오류가 발생했습니다.',
  })
  async refreshToken(@Body() body: { refreshToken: string }): Promise<{ accessToken: string; refreshToken: string }> {
    this.logger.log('WordPress 토큰 갱신 요청');
    
    try {
      const result = await this.wordpressOAuthService.refreshAccessToken(body.refreshToken);
      this.logger.log('토큰 갱신 완료');
      
      return result;
    } catch (error) {
      this.logger.error('토큰 갱신 실패:', error);
      throw error;
    }
  }
}
