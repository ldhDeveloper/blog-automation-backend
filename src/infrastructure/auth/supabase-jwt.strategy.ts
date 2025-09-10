import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../../application/auth/auth.service';
import { AuthPayload, UserRole } from '../../domain/auth/auth.types';

@Injectable()
export class SupabaseJwtStrategy extends PassportStrategy(Strategy, 'supabase-jwt') {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    const supabaseUrl = configService.get<string>('NEXT_PUBLIC_SUPABASE_URL');
    const supabaseJwtSecret = configService.get<string>('SUPABASE_JWT_SECRET');
    
    if (!supabaseUrl || !supabaseJwtSecret) {
      throw new Error('Supabase URL 또는 JWT Secret이 설정되지 않았습니다.');
    }
    
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: supabaseJwtSecret,
      algorithms: ['HS256'],
      issuer: `${supabaseUrl}/auth/v1`,
      audience: 'authenticated',
    });
  }

  async validate(payload: any): Promise<any> {
    try {
      // Supabase JWT 페이로드 검증
      if (!payload.sub || !payload.email) {
        throw new UnauthorizedException('유효하지 않은 토큰입니다.');
      }

      console.log('SupabaseJwtStrategy - JWT payload:', payload);

      // 사용자 정보를 직접 구성 (Supabase JWT에서 직접 추출)
      const user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role || 'authenticated',
        metadata: payload.user_metadata || {},
        app_metadata: payload.app_metadata || {},
        workspaceId: payload.user_metadata?.workspaceId,
      };

      console.log('SupabaseJwtStrategy - Validated user:', user);
      return user;
    } catch (error) {
      console.error('SupabaseJwtStrategy - Validation error:', error);
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('토큰 검증에 실패했습니다.');
    }
  }
}
