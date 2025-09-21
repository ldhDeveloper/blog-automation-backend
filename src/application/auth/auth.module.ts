import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { PermissionService } from './permission.service';
import { WordPressOAuthService } from './services/wordpress-oauth.service';
import { JwtStrategy } from '../../infrastructure/auth/jwt.strategy';
import { SupabaseJwtStrategy } from '../../infrastructure/auth/supabase-jwt.strategy';
import { JwtAuthGuard } from '../../infrastructure/auth/auth.guard';
import { SupabaseJwtGuard } from '../../infrastructure/auth/supabase-jwt.guard';
import { RoleGuard } from '../../infrastructure/auth/role.guard';
import { WorkspaceGuard } from '../../infrastructure/auth/workspace.guard';
import { PermissionGuard } from '../../infrastructure/auth/permission.guard';
import { AuthController, UsersController } from '../../interfaces/auth/auth.controller';
import { WordPressOAuthController } from '../../interfaces/auth/wordpress-oauth.controller';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '1d'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    AuthService, 
    PermissionService, 
    WordPressOAuthService,
    JwtStrategy,
    SupabaseJwtStrategy,
    JwtAuthGuard,
    SupabaseJwtGuard,
    RoleGuard, 
    WorkspaceGuard, 
    PermissionGuard
  ],
  controllers: [AuthController, UsersController, WordPressOAuthController],
  exports: [
    AuthService, 
    PermissionService, 
    WordPressOAuthService,
    JwtAuthGuard,
    SupabaseJwtGuard,
    RoleGuard, 
    WorkspaceGuard, 
    PermissionGuard
  ],
})
export class AuthModule {}
