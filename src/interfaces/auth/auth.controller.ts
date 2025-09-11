import { Controller, Post, Body, UseGuards, Get, Put, ValidationPipe, HttpStatus, HttpException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../infrastructure/auth/auth.guard';
import { SupabaseJwtGuard } from '../../infrastructure/auth/supabase-jwt.guard';
import { CurrentUser } from '../../infrastructure/decorators/current-user.decorator';
import * as authTypes from '../../domain/auth/auth.types';
import { AuthService } from '../../application/auth/auth.service';
import { Public } from '../../infrastructure/decorators/public.decorator';
import { SignupRequestDto, UpdateProfileRequestDto, UserResponseDto, ApiResponseDto } from './dto/user.dto';

export class LoginDto {
  email: string;
  password: string;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Public()
  @ApiOperation({ summary: '사용자 로그인' })
  @ApiResponse({ status: 200, description: '로그인 성공' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  async login(@Body(ValidationPipe) loginDto: LoginDto) {
    return await this.authService.loginWithSupabase(loginDto.email, loginDto.password);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '현재 사용자 프로필 조회 (기존)' })
  @ApiResponse({ status: 200, description: '프로필 조회 성공' })
  getProfile(@CurrentUser() user: authTypes.AuthPayload) {
    return {
      id: user.sub,
      email: user.email,
      role: user.role,
      workspaceId: user.workspaceId,
    };
  }

  @Post('refresh')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '토큰 갱신' })
  @ApiResponse({ status: 200, description: '토큰 갱신 성공' })
  async refreshToken(@CurrentUser() user: authTypes.AuthPayload) {
    // 사용자 정보를 다시 조회하여 새 토큰 생성
    const userInfo = await this.authService.validateUser(user);
    if (!userInfo) {
      throw new Error('사용자 정보를 찾을 수 없습니다.');
    }
    
    const token = await this.authService.generateToken(userInfo);
    return {
      access_token: token,
      user: userInfo,
    };
  }
}

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @UseGuards(SupabaseJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '현재 사용자 프로필 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '사용자 프로필을 성공적으로 조회했습니다.',
    type: ApiResponseDto<UserResponseDto>
  })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 404, description: '사용자를 찾을 수 없습니다' })
  async getCurrentUser(@CurrentUser('id') userId: string): Promise<ApiResponseDto<UserResponseDto>> {
    try {
      const user = await this.authService.getProfile(userId);
      
      return {
        success: true,
        data: {
          id: user.id,
          email: user.email,
          name: user.name || '',
          avatar: user.avatar,
          role: user.role,
          workspaceId: user.workspaceId,
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
        }
      };
    } catch (error) {
      throw new HttpException(
        '사용자 프로필 조회에 실패했습니다.',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('signup')
  @Public()
  @ApiOperation({ summary: '사용자 회원 가입' })
  @ApiBody({ type: SignupRequestDto })
  @ApiResponse({ 
    status: 201, 
    description: '회원 가입이 완료되었습니다.',
    type: ApiResponseDto<UserResponseDto>
  })
  @ApiResponse({ status: 400, description: '입력 데이터 유효성 검사 실패' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 409, description: '이미 등록된 사용자' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async signup(@Body(ValidationPipe) signupDto: SignupRequestDto): Promise<ApiResponseDto<UserResponseDto>> {
    try {
      const user = await this.authService.signup(signupDto);
      
      return {
        success: true,
        data: {
          id: user.id,
          email: user.email,
          name: user.name || '',
          avatar: user.avatar,
          role: user.role,
          workspaceId: user.workspaceId,
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
        },
        message: '회원 가입이 완료되었습니다'
      };
    } catch (error) {
      if (error.message.includes('이미 등록된 사용자')) {
        throw new HttpException('이미 등록된 사용자입니다.', HttpStatus.CONFLICT);
      }
      if (error.message.includes('사용자를 찾을 수 없습니다')) {
        throw new HttpException('사용자를 찾을 수 없습니다.', HttpStatus.NOT_FOUND);
      }
      throw new HttpException(
        '회원 가입 처리 중 오류가 발생했습니다.',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Put('me')
  @UseGuards(SupabaseJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '사용자 프로필 수정' })
  @ApiBody({ type: UpdateProfileRequestDto })
  @ApiResponse({ 
    status: 200, 
    description: '프로필이 성공적으로 수정되었습니다.',
    type: ApiResponseDto<UserResponseDto>
  })
  @ApiResponse({ status: 400, description: '입력 데이터 유효성 검사 실패' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 404, description: '사용자를 찾을 수 없습니다' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body(ValidationPipe) updateDto: UpdateProfileRequestDto
  ): Promise<ApiResponseDto<UserResponseDto>> {
    try {
      const user = await this.authService.updateProfile(userId, updateDto);
      
      return {
        success: true,
        data: {
          id: user.id,
          email: user.email,
          name: user.name || '',
          avatar: user.avatar,
          role: user.role,
          workspaceId: user.workspaceId,
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
        },
        message: '프로필이 성공적으로 수정되었습니다'
      };
    } catch (error) {
      if (error.message.includes('사용자를 찾을 수 없습니다')) {
        throw new HttpException('사용자를 찾을 수 없습니다.', HttpStatus.NOT_FOUND);
      }
      throw new HttpException(
        '프로필 수정 중 오류가 발생했습니다.',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
