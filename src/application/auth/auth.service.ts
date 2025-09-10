import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { User, AuthPayload, UserRole } from '../../domain/auth/auth.types';

@Injectable()
export class AuthService {
  private supabase: SupabaseClient;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.supabase = createClient(
      this.configService.get<string>('NEXT_PUBLIC_SUPABASE_URL')!,
      this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY')!,
    );
  }

  async validateUser(payload: AuthPayload): Promise<User | null> {
    try {
      // Supabase에서 사용자 정보 조회
      const { data: userData, error } = await this.supabase.auth.admin.getUserById(payload.sub);
      
      if (error || !userData.user) {
        throw new UnauthorizedException('사용자를 찾을 수 없습니다.');
      }

      // 사용자 메타데이터에서 역할 정보 추출
      const userMetadata = userData.user.user_metadata || {};
      const role = userMetadata.role || UserRole.MEMBER;

      return {
        id: userData.user.id,
        email: userData.user.email!,
        name: userData.user.user_metadata?.name || userData.user.email!.split('@')[0],
        role: role as UserRole,
        workspaceId: userMetadata.workspaceId,
        createdAt: new Date(userData.user.created_at),
        updatedAt: new Date(userData.user.updated_at || userData.user.created_at),
      };
    } catch (error) {
      throw new UnauthorizedException('사용자 검증에 실패했습니다.');
    }
  }

  async validateUserFromSupabase(payload: any): Promise<User | null> {
    try {
      // Supabase JWT 페이로드에서 직접 사용자 정보 추출
      const userMetadata = payload.user_metadata || {};
      const appMetadata = payload.app_metadata || {};
      
      // 역할 정보 추출 (기본값: MEMBER)
      const role = userMetadata.role || UserRole.MEMBER;

      return {
        id: payload.sub,
        email: payload.email,
        name: userMetadata.full_name || userMetadata.name || payload.email.split('@')[0],
        role: role as UserRole,
        workspaceId: userMetadata.workspaceId,
        createdAt: new Date(payload.iat * 1000), // JWT iat는 초 단위
        updatedAt: new Date(payload.iat * 1000),
      };
    } catch (error) {
      throw new UnauthorizedException('사용자 검증에 실패했습니다.');
    }
  }

  async generateToken(user: User): Promise<string> {
    const payload: AuthPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      workspaceId: user.workspaceId,
    };

    return this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '1d'),
    });
  }

  async verifyToken(token: string): Promise<AuthPayload> {
    try {
      return this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
    } catch (error) {
      throw new UnauthorizedException('유효하지 않은 토큰입니다.');
    }
  }

  async loginWithSupabase(email: string, password: string) {
    try {
      const { data, error } = await this.supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw new UnauthorizedException('로그인에 실패했습니다.');
      }

      if (!data.user) {
        throw new UnauthorizedException('사용자 정보를 찾을 수 없습니다.');
      }

      const userMetadata = data.user.user_metadata || {};
      const role = userMetadata.role || UserRole.MEMBER;

      const user: User = {
        id: data.user.id,
        email: data.user.email!,
        name: data.user.user_metadata?.name || data.user.email!.split('@')[0],
        role: role as UserRole,
        workspaceId: userMetadata.workspaceId,
        createdAt: new Date(data.user.created_at),
        updatedAt: new Date(data.user.updated_at || data.user.created_at),
      };

      const token = await this.generateToken(user);

      return {
        access_token: token,
        user,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('로그인 처리 중 오류가 발생했습니다.');
    }
  }
}
