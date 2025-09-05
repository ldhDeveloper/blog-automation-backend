import { Controller, Post, Body, UseGuards, Get, ValidationPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../../infrastructure/auth/auth.guard';
import { CurrentUser } from '../../infrastructure/decorators/current-user.decorator';
import * as authTypes from '../../domain/auth/auth.types';
import { AuthService } from '../../application/auth/auth.service';
import { Public } from '../../infrastructure/decorators/public.decorator';

export class LoginDto {
  email: string;
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Public()
  async login(@Body(ValidationPipe) loginDto: LoginDto) {
    return await this.authService.loginWithSupabase(loginDto.email, loginDto.password);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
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
