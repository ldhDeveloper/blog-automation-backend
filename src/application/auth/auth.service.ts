import { Injectable, UnauthorizedException, ConflictException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { User, AuthPayload, UserRole } from '../../domain/auth/auth.types';
import { SignupRequestDto, UpdateProfileRequestDto } from '../../interfaces/auth/dto/user.dto';
import { SupabaseService } from 'src/infrastructure/database/supabase.service';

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
      const userId = payload.sub;
      
      // Supabase에서 사용자 정보 조회
      const { data: userData, error } = await this.supabase.auth.admin.getUserById(userId);
      
      if (error || !userData.user) {
        console.log('Supabase user not found, using payload data');
        // Supabase에서 사용자를 찾을 수 없는 경우 payload에서 정보 추출
        const userMetadata = payload as any;
        return {
          id: payload.sub,
          email: payload.email,
          name: userMetadata.metadata?.name || userMetadata.metadata?.full_name || payload.email.split('@')[0],
          avatar: userMetadata.metadata?.avatar_url,
          role: UserRole.OWNER, // 기본값
          workspaceId: userMetadata.workspaceId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }

      // 사용자 메타데이터에서 역할 정보 추출
      const userMetadata = userData.user.user_metadata || {};
      const role = userMetadata.role || UserRole.OWNER;

      // 데이터베이스에서 사용자 존재 여부 확인 및 자동 생성
      const { data: dbData, error: dbError } = await this.supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      // 사용자가 데이터베이스에 없는 경우 자동 생성
      if (dbError && dbError.code === 'PGRST116') {
        console.log(`사용자 ${userId}가 데이터베이스에 없습니다. 자동 생성 중...`);
        
        const { error: insertError } = await this.supabase
          .from('users')
          .insert({
            id: userId,
            email: userData.user.email!,
            name: userMetadata.name || userData.user.email!.split('@')[0],
            avatar: userMetadata.avatar_url,
            role: role as UserRole,
            workspaceId: userMetadata.workspaceId,
          });

        if (insertError) {
          console.error('사용자 생성 실패:', insertError);
          throw new NotFoundException('사용자 등록에 실패했습니다.');
        }

        console.log(`사용자 ${userId}가 성공적으로 생성되었습니다.`);

        // 생성된 사용자 정보 조회
        const { data: createdUser, error: fetchError } = await this.supabase
          .from('users')
          .select('*')
          .eq('id', userId)
          .single();

        if (fetchError || !createdUser) {
          console.error('생성된 사용자 조회 실패:', fetchError);
          throw new NotFoundException('사용자 등록에 실패했습니다.');
        }

        return {
          id: createdUser.id,
          email: createdUser.email,
          name: createdUser.name,
          avatar: createdUser.avatar,
          role: createdUser.role as UserRole,
          workspaceId: createdUser.workspaceId,
          createdAt: new Date(createdUser.created_at),
          updatedAt: new Date(createdUser.updated_at),
        };
      } else if (dbError) {
        // 다른 종류의 데이터베이스 오류
        console.error('사용자 조회 중 오류 발생:', dbError);
        throw new NotFoundException('사용자 정보를 조회할 수 없습니다.');
      }

      // 기존 사용자 정보 반환
      return {
        id: userData.user.id,
        email: userData.user.email!,
        name: userData.user.user_metadata?.name || userData.user.user_metadata?.full_name || userData.user.email!.split('@')[0],
        avatar: userData.user.user_metadata?.avatar_url,
        role: role as UserRole,
        workspaceId: userMetadata.workspaceId,
        createdAt: new Date(userData.user.created_at),
        updatedAt: new Date(userData.user.updated_at || userData.user.created_at),
      };
    } catch (error) {
      console.log('Error in validateUser:', error);
      throw new UnauthorizedException('사용자 검증에 실패했습니다.');
    }
  }

  async validateUserFromSupabase(payload: any): Promise<User | null> {
    try {
      // Supabase JWT 페이로드에서 직접 사용자 정보 추출
      const userMetadata = payload.user_metadata || {};
      const appMetadata = payload.app_metadata || {};
      
      // 역할 정보 추출 (기본값: MEMBER)
      const role = userMetadata.role || UserRole.OWNER;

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
      const role = userMetadata.role || UserRole.OWNER;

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

  private async createDBUser(userData: User): Promise<{ user: User, error: Error | null }> {
    try {
      const { error } = await this.supabase.from('users').insert(userData);
      if (error) {
        throw new Error('사용자 생성 중 오류가 발생했습니다.');
      }
      return { user: userData, error: null };
    } catch (error) {
      throw new Error('사용자 생성 중 오류가 발생했습니다.');
    }
  }
  /**
   * 사용자 회원 가입
   */
  async signup(signupDto: SignupRequestDto): Promise<User> {
    try {
      // Supabase에서 사용자 정보 조회
      const { data: userData, error } = await this.supabase.auth.admin.getUserById(signupDto.id);
      
      if (error || !userData.user) {
        throw new NotFoundException('Supabase에서 사용자를 찾을 수 없습니다.');
      }

      // 이미 시스템에 등록된 사용자인지 확인
      const existingUser = await this.validateUser({
        sub: signupDto.id,
        email: signupDto.email,
        role: UserRole.OWNER,
      });

      if (existingUser) {
        throw new ConflictException('이미 등록된 사용자입니다.');
      }

      // 사용자 메타데이터 업데이트
      const { error: updateError } = await this.supabase.auth.admin.updateUserById(signupDto.id, {
        user_metadata: {
          name: signupDto.name,
          avatar: signupDto.avatar,
          role: UserRole.OWNER, // 첫 가입자는 OWNER 역할
        },
      });

      if (updateError) {
        throw new Error('사용자 정보 업데이트에 실패했습니다.');
      }

      const { user, error: createError } = await this.createDBUser({
        id: signupDto.id,
        email: signupDto.email,
        name: signupDto.name,
        avatar: signupDto.avatar,
        role: UserRole.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      if (createError) {
        throw new Error('사용자 생성 중 오류가 발생했습니다.');
      }

      // 사용자 정보 반환
      return {
        id: signupDto.id,
        email: signupDto.email,
        name: signupDto.name,
        avatar: signupDto.avatar,
        role: UserRole.OWNER,
        workspaceId: undefined, // 워크스페이스는 별도로 생성
        createdAt: new Date(userData.user.created_at),
        updatedAt: new Date(),
      };
    } catch (error) {
      if (error instanceof ConflictException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error('회원 가입 처리 중 오류가 발생했습니다.');
    }
  }

  /**
   * 사용자 프로필 조회
   */
  async getProfile(userId: string): Promise<User> {
    try {
      const { data: userData, error } = await this.supabase.auth.admin.getUserById(userId);
      
      if (error || !userData.user) {
        throw new NotFoundException('사용자를 찾을 수 없습니다.');
      }

      const userMetadata = userData.user.user_metadata || {};
      const role = UserRole.OWNER;

      const { data: dbData, error: dbError } = await this.supabase.from('users').select('*').eq('id', userId).single();
      let currentUser = dbData;
      if (dbError) {
        throw new Error('사용자 조회 중 오류가 발생했습니다.');
      }
      if (!dbData) {
        const { user: createdUser, error: createError } = await this.createDBUser({
          id: userId,
          email: userData.user.email!,
          name: userMetadata.name || userData.user.email!.split('@')[0],
          avatar: userMetadata.avatar,
          role: role as UserRole,
          workspaceId: userMetadata.workspaceId,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        if (createError) {
          throw new Error('사용자 생성 중 오류가 발생했습니다.');
        }
        currentUser = createdUser;
      }
      return {
        id: userData.user.id,
        email: userData.user.email!,
        name: userMetadata.name || userData.user.email!.split('@')[0],
        avatar: userMetadata.avatar,
        role: currentUser.role as UserRole,
        workspaceId: userMetadata.workspaceId,
        createdAt: new Date(userData.user.created_at),
        updatedAt: new Date(userData.user.updated_at || userData.user.created_at),
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new Error('사용자 프로필 조회 중 오류가 발생했습니다.');
    }
  }

  /**
   * 사용자 프로필 수정
   */
  async updateProfile(userId: string, updateDto: UpdateProfileRequestDto): Promise<User> {
    try {
      // 현재 사용자 정보 조회
      const currentUser = await this.getProfile(userId);

      // 사용자 메타데이터 업데이트
      const updatedMetadata = {
        ...currentUser,
        name: updateDto.name ?? currentUser.name,
        avatar: updateDto.avatar ?? currentUser.avatar,
      };

      const { error: updateError } = await this.supabase.auth.admin.updateUserById(userId, {
        user_metadata: {
          name: updatedMetadata.name,
          avatar: updatedMetadata.avatar,
          role: currentUser.role,
          workspaceId: currentUser.workspaceId,
        },
      });

      if (updateError) {
        throw new Error('사용자 프로필 업데이트에 실패했습니다.');
      }

      // 업데이트된 사용자 정보 반환
      return {
        ...currentUser,
        name: updatedMetadata.name,
        avatar: updatedMetadata.avatar,
        updatedAt: new Date(),
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new Error('사용자 프로필 수정 중 오류가 발생했습니다.');
    }
  }
}
