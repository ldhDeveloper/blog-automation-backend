import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../../application/auth/auth.service';
import { AuthPayload, UserRole } from '../../domain/auth/auth.types';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET이 설정되지 않았습니다.');
    }
    
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      algorithms: ['HS256'],
    });
  }

  async validate(payload: AuthPayload): Promise<AuthPayload> {
    try {
      // JWT 페이로드 검증
      if (!payload.sub || !payload.email) {
        throw new UnauthorizedException('유효하지 않은 토큰입니다.');
      }

      // 사용자 정보 검증
      const user = await this.authService.validateUser(payload);
      
      if (!user) {
        throw new UnauthorizedException('사용자를 찾을 수 없습니다.');
      }

      // 검증된 사용자 정보를 반환
      return {
        sub: user.id,
        email: user.email,
        role: user.role,
        workspaceId: user.workspaceId,
        iat: payload.iat,
        exp: payload.exp,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('토큰 검증에 실패했습니다.');
    }
  }
}
