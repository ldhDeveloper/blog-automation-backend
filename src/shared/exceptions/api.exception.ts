import { HttpException, HttpStatus } from '@nestjs/common';

export interface ApiError {
  code: string;
  description: string;
}

export class ApiException extends HttpException {
  public readonly error: ApiError;

  constructor(
    message: string,
    status: HttpStatus,
    error: ApiError
  ) {
    super(message, status);
    this.error = error;
  }

  static userNotFound(userId?: string): ApiException {
    return new ApiException(
      '사용자를 찾을 수 없습니다.',
      HttpStatus.NOT_FOUND,
      {
        code: 'USER_NOT_FOUND',
        description: userId 
          ? `사용자 ID ${userId}에 해당하는 사용자를 찾을 수 없습니다.`
          : '요청한 사용자 정보를 찾을 수 없습니다.'
      }
    );
  }

  static workspaceNotFound(workspaceId?: string): ApiException {
    return new ApiException(
      '워크스페이스를 찾을 수 없습니다.',
      HttpStatus.NOT_FOUND,
      {
        code: 'WORKSPACE_NOT_FOUND',
        description: workspaceId 
          ? `워크스페이스 ID ${workspaceId}에 해당하는 워크스페이스를 찾을 수 없습니다.`
          : '요청한 워크스페이스를 찾을 수 없습니다.'
      }
    );
  }

  static channelNotFound(channelId?: string): ApiException {
    return new ApiException(
      '채널을 찾을 수 없습니다.',
      HttpStatus.NOT_FOUND,
      {
        code: 'CHANNEL_NOT_FOUND',
        description: channelId 
          ? `채널 ID ${channelId}에 해당하는 채널을 찾을 수 없습니다.`
          : '요청한 채널을 찾을 수 없습니다.'
      }
    );
  }

  static unauthorized(message: string = '인증이 필요합니다.'): ApiException {
    return new ApiException(
      message,
      HttpStatus.UNAUTHORIZED,
      {
        code: 'UNAUTHORIZED',
        description: '유효한 인증 토큰이 필요합니다.'
      }
    );
  }

  static forbidden(message: string = '접근 권한이 없습니다.'): ApiException {
    return new ApiException(
      message,
      HttpStatus.FORBIDDEN,
      {
        code: 'FORBIDDEN',
        description: '이 리소스에 접근할 권한이 없습니다.'
      }
    );
  }

  static validationError(message: string = '입력 데이터 유효성 검사에 실패했습니다.'): ApiException {
    return new ApiException(
      message,
      HttpStatus.BAD_REQUEST,
      {
        code: 'VALIDATION_ERROR',
        description: '요청 데이터의 형식이 올바르지 않습니다.'
      }
    );
  }

  static conflict(message: string, code: string = 'CONFLICT'): ApiException {
    return new ApiException(
      message,
      HttpStatus.CONFLICT,
      {
        code,
        description: '리소스 충돌이 발생했습니다.'
      }
    );
  }

  static internalError(message: string = '서버 내부 오류가 발생했습니다.'): ApiException {
    return new ApiException(
      message,
      HttpStatus.INTERNAL_SERVER_ERROR,
      {
        code: 'INTERNAL_SERVER_ERROR',
        description: '예상치 못한 서버 오류가 발생했습니다.'
      }
    );
  }
}
