import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { PermissionService } from './permission.service';
import { JwtStrategy } from '../../infrastructure/auth/jwt.strategy';
import { SupabaseJwtStrategy } from '../../infrastructure/auth/supabase-jwt.strategy';
import { JwtAuthGuard } from '../../infrastructure/auth/auth.guard';
import { SupabaseJwtGuard } from '../../infrastructure/auth/supabase-jwt.guard';
import { RoleGuard } from '../../infrastructure/auth/role.guard';
import { WorkspaceGuard } from '../../infrastructure/auth/workspace.guard';
import { PermissionGuard } from '../../infrastructure/auth/permission.guard';
import { AuthController, UsersController } from '../../interfaces/auth/auth.controller';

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
    JwtStrategy,
    SupabaseJwtStrategy,
    JwtAuthGuard,
    SupabaseJwtGuard,
    RoleGuard, 
    WorkspaceGuard, 
    PermissionGuard
  ],
  controllers: [AuthController, UsersController],
  exports: [
    AuthService, 
    PermissionService, 
    JwtAuthGuard,
    SupabaseJwtGuard,
    RoleGuard, 
    WorkspaceGuard, 
    PermissionGuard
  ],
})
export class AuthModule {}
