import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { ApiResponse, SuccessResponse, ErrorResponse } from '../interfaces/api-response.interface';
import { ApiException } from '../exceptions/api.exception';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    const request = context.switchToHttp().getRequest();
    const url = request.url;
    
    console.log('🚀 ResponseInterceptor intercept 시작 - URL:', url);
    
    // WordPress OAuth URL 엔드포인트는 ResponseInterceptor에서 제외
    if (url === '/auth/wordpress/oauth-url') {
      console.log('🚫 WordPress OAuth URL 엔드포인트는 ResponseInterceptor에서 제외됨');
      return next.handle();
    }
    
    return next.handle().pipe(
      map((data): SuccessResponse<T> => {
        console.log('✅ ResponseInterceptor map 실행 - 데이터 변환 중');
        const result: SuccessResponse<T> = {
          success: true as const,
          data: data || null,
          message: this.getSuccessMessage(context),
        };
        console.log('📤 ResponseInterceptor 응답 변환 완료:', result);
        return result;
      }),
      catchError((error) => {
        console.log('=== ResponseInterceptor catchError 시작 ===');
        console.log('원본 에러:', error);
        console.log('에러 타입:', typeof error);
        console.log('에러 생성자:', error?.constructor?.name);
        console.log('에러 메시지:', error?.message);
        console.log('에러 스택:', error?.stack);
        console.log('에러 키들:', Object.keys(error || {}));
        
        // HttpException인 경우 상세 정보
        if (error instanceof HttpException) {
          console.log('HttpException 상세 정보:');
          console.log('- 상태 코드:', error.getStatus());
          console.log('- 응답:', error.getResponse());
          console.log('- 응답 타입:', typeof error.getResponse());
        }
        
        // ValidationPipe 에러인 경우
        if (error?.response?.message && Array.isArray(error.response.message)) {
          console.log('ValidationPipe 에러 감지:');
          console.log('- 검증 실패 필드들:', error.response.message);
        }
        
        console.log('formatErrorResponse 호출 전');
        const errorResponse = this.formatErrorResponse(error, context);
        console.log('formatErrorResponse 호출 후:', errorResponse);
        console.log('=== ResponseInterceptor catchError 종료 ===');
        
        // HttpException을 다시 던져서 상태 코드를 유지
        if (error instanceof HttpException) {
          return throwError(() => error);
        } else if (error instanceof ApiException) {
          return throwError(() => error);
        } else {
          // 기타 에러는 Internal Server Error로 처리
          return throwError(() => new HttpException(errorResponse, HttpStatus.INTERNAL_SERVER_ERROR));
        }
      }),
    );
  }

  private getSuccessMessage(context: ExecutionContext): string | undefined {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const url = request.url;

    // 기본 성공 메시지 매핑
    const successMessages: Record<string, string> = {
      'GET /users/me': '사용자 프로필을 성공적으로 조회했습니다',
      'POST /users/signup': '회원 가입이 완료되었습니다',
      'PUT /users/me': '프로필이 성공적으로 수정되었습니다',
      'GET /workspaces': '워크스페이스 목록을 성공적으로 조회했습니다',
      'POST /workspaces': '워크스페이스가 성공적으로 생성되었습니다',
      'GET /channels': '채널 목록을 성공적으로 조회했습니다',
      'POST /channels': '채널이 성공적으로 생성되었습니다',
      'GET /dashboard': '대시보드 데이터를 성공적으로 조회했습니다',
    };

    const key = `${method} ${url}`;
    return successMessages[key];
  }

  private analyzeValidationError(validationError: string): {
    fieldName: string;
    constraint: string;
    expectedValue?: string;
    actualValue?: string;
  } {
    console.log(`ValidationError 분석: "${validationError}"`);
    
    // 다양한 ValidationPipe 에러 패턴 분석
    const patterns = [
      // "status must be one of the following values: ideate, draft, image, seo, publish, published, failed, generating, ready"
      /^(\w+)\s+must\s+be\s+one\s+of\s+the\s+following\s+values:\s+(.+)$/,
      // "fieldName must be a valid enum value"
      /^(\w+)\s+must\s+be\s+a\s+valid\s+enum\s+value$/,
      // "fieldName should not be empty"
      /^(\w+)\s+should\s+not\s+be\s+empty$/,
      // "fieldName must be a string"
      /^(\w+)\s+must\s+be\s+a\s+string$/,
      // "fieldName must be a number"
      /^(\w+)\s+must\s+be\s+a\s+number$/,
      // "fieldName must be a valid UUID"
      /^(\w+)\s+must\s+be\s+a\s+valid\s+UUID$/,
      // "fieldName must be a valid email"
      /^(\w+)\s+must\s+be\s+a\s+valid\s+email$/,
      // "fieldName must be longer than or equal to X characters"
      /^(\w+)\s+must\s+be\s+longer\s+than\s+or\s+equal\s+to\s+(\d+)\s+characters$/,
      // "fieldName must be shorter than or equal to X characters"
      /^(\w+)\s+must\s+be\s+shorter\s+than\s+or\s+equal\s+to\s+(\d+)\s+characters$/,
    ];

    for (const pattern of patterns) {
      const match = validationError.match(pattern);
      if (match) {
        const [, fieldName, ...rest] = match;
        const constraint = rest.join(' ');
        
        console.log(`- 매칭된 패턴: ${pattern}`);
        console.log(`- 필드명: ${fieldName}`);
        console.log(`- 제약 조건: ${constraint}`);
        
        return {
          fieldName,
          constraint,
          expectedValue: constraint.includes('values:') ? constraint.split('values:')[1]?.trim() : undefined,
        };
      }
    }

    // 패턴이 매칭되지 않은 경우 기본 분석
    const parts = validationError.split(' ');
    const fieldName = parts[0] || 'unknown';
    const constraint = parts.slice(1).join(' ') || 'unknown constraint';
    
    console.log(`- 기본 분석 - 필드명: ${fieldName}, 제약 조건: ${constraint}`);
    
    return {
      fieldName,
      constraint,
    };
  }

  private formatErrorResponse(error: any, context?: ExecutionContext): ErrorResponse {
    console.log('=== formatErrorResponse 시작 ===');
    console.log('입력된 에러:', error);
    console.log('에러 타입:', typeof error);
    console.log('에러 생성자:', error?.constructor?.name);
    console.log('에러 프로토타입 체인:', Object.getPrototypeOf(error)?.constructor?.name);
    
    // 요청 정보 로깅
    if (context) {
      const request = context.switchToHttp().getRequest();
      console.log('요청 정보:');
      console.log('- URL:', request.url);
      console.log('- Method:', request.method);
      console.log('- Headers:', request.headers);
      console.log('- Query:', request.query);
      console.log('- Body:', request.body);
      console.log('- Params:', request.params);
    }
    
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = '서버 내부 오류가 발생했습니다';
    let code = 'INTERNAL_SERVER_ERROR';
    let description = 'An unexpected error occurred';

    if (error instanceof ApiException) {
      console.log('ApiException 처리 중');
      statusCode = error.getStatus();
      message = error.message;
      code = error.error.code;
      description = error.error.description;
      console.log(`ApiException 결과 - statusCode: ${statusCode}, message: ${message}, code: ${code}`);
    } else if (error instanceof HttpException) {
      console.log('HttpException 처리 중');
      statusCode = error.getStatus();
      const errorResponse = error.getResponse();
      console.log(`HttpException - statusCode: ${statusCode}, errorResponse:`, errorResponse);
      
      // ValidationPipe 에러 특별 처리
      if (statusCode === HttpStatus.BAD_REQUEST && 
          typeof errorResponse === 'object' && 
          errorResponse !== null && 
          Array.isArray((errorResponse as any).message)) {
        console.log('=== ValidationPipe 에러 감지 ===');
        const validationErrors = (errorResponse as any).message;
        console.log('- 검증 실패 필드들:', validationErrors);
        
        // 각 검증 에러를 분석
        validationErrors.forEach((validationError: string, index: number) => {
          console.log(`- 에러 ${index + 1}: ${validationError}`);
          
          // 상세 분석 수행
          const analysis = this.analyzeValidationError(validationError);
          console.log(`  - 분석 결과:`, analysis);
        });
        
        message = validationErrors.join('; ');
        code = 'VALIDATION_ERROR';
        description = '입력 데이터 유효성 검사에 실패했습니다';
      } else if (typeof errorResponse === 'string') {
        console.log('HttpException - string 응답 처리');
        message = errorResponse;
      } else if (typeof errorResponse === 'object' && errorResponse !== null) {
        console.log('HttpException - object 응답 처리');
        const responseObj = errorResponse as any;
        message = responseObj.message || responseObj.error || message;
        
        // NestJS 기본 에러 코드 매핑
        switch (statusCode) {
          case HttpStatus.BAD_REQUEST:
            code = 'BAD_REQUEST';
            description = '잘못된 요청입니다';
            break;
          case HttpStatus.UNAUTHORIZED:
            code = 'UNAUTHORIZED';
            description = '인증이 필요합니다';
            break;
          case HttpStatus.FORBIDDEN:
            code = 'FORBIDDEN';
            description = '접근 권한이 없습니다';
            break;
          case HttpStatus.NOT_FOUND:
            code = 'NOT_FOUND';
            description = '요청한 리소스를 찾을 수 없습니다';
            break;
          case HttpStatus.CONFLICT:
            code = 'CONFLICT';
            description = '리소스 충돌이 발생했습니다';
            break;
          case HttpStatus.UNPROCESSABLE_ENTITY:
            code = 'VALIDATION_ERROR';
            description = '입력 데이터 유효성 검사에 실패했습니다';
            break;
        }
      }
    } else if (error.name === 'ValidationError') {
      console.log('ValidationError 처리 중');
      statusCode = HttpStatus.BAD_REQUEST;
      code = 'VALIDATION_ERROR';
      description = '입력 데이터 유효성 검사에 실패했습니다';
      message = error.message || message;
      console.log(`ValidationError 결과 - message: ${message}`);
    } else if (error.name === 'CastError') {
      console.log('CastError 처리 중');
      statusCode = HttpStatus.BAD_REQUEST;
      code = 'INVALID_FORMAT';
      description = '잘못된 데이터 형식입니다';
      message = '잘못된 데이터 형식입니다';
    } else if (error?.constructor?.name === 'DrizzleQueryError' || error.message?.includes('DrizzleQueryError')) {
      console.log('DrizzleQueryError 처리 중');
      // DrizzleQueryError 특별 처리
      statusCode = HttpStatus.BAD_REQUEST;
      code = 'DATABASE_ERROR';
      description = '데이터베이스 쿼리 오류가 발생했습니다';
      
      // PostgreSQL 에러 코드별 상세 메시지
      const errorCode = error.code;
      const errorDetail = error.detail;
      const errorHint = error.hint;
      console.log(`DrizzleQueryError - code: ${errorCode}, detail: ${errorDetail}, hint: ${errorHint}`);
      
      console.log('🗄️ === DRIZZLE QUERY ERROR IN INTERCEPTOR ===');
      console.log('🔍 Error Code:', errorCode);
      console.log('📝 Error Detail:', errorDetail);
      console.log('🏷️ Error Hint:', errorHint);
      console.log('💬 Error Message:', error.message);
      console.log('===============================================');
      
      // 일반적인 PostgreSQL 에러 코드별 처리
      switch (errorCode) {
        case '23505': // unique_violation
          message = '중복된 데이터가 있습니다';
          description = '이미 존재하는 데이터입니다';
          statusCode = HttpStatus.CONFLICT;
          code = 'DUPLICATE_DATA';
          break;
        case '23503': // foreign_key_violation
          message = '참조 무결성 오류가 발생했습니다';
          description = '관련된 데이터가 존재하지 않습니다';
          statusCode = HttpStatus.BAD_REQUEST;
          code = 'FOREIGN_KEY_ERROR';
          break;
        case '23502': // not_null_violation
          message = '필수 필드가 누락되었습니다';
          description = '필수 데이터가 제공되지 않았습니다';
          statusCode = HttpStatus.BAD_REQUEST;
          code = 'REQUIRED_FIELD_MISSING';
          break;
        case '23514': // check_violation
          message = '데이터 제약 조건을 위반했습니다';
          description = '입력된 데이터가 유효하지 않습니다';
          statusCode = HttpStatus.BAD_REQUEST;
          code = 'CONSTRAINT_VIOLATION';
          break;
        case '42P01': // undefined_table
          message = '테이블을 찾을 수 없습니다';
          description = '요청한 테이블이 존재하지 않습니다';
          statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
          code = 'TABLE_NOT_FOUND';
          break;
        case '42703': // undefined_column
          message = '컬럼을 찾을 수 없습니다';
          description = '요청한 컬럼이 존재하지 않습니다';
          statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
          code = 'COLUMN_NOT_FOUND';
          break;
        case '42883': // undefined_function
          message = '함수를 찾을 수 없습니다';
          description = '요청한 함수가 존재하지 않습니다';
          statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
          code = 'FUNCTION_NOT_FOUND';
          break;
        case '42601': // syntax_error
          message = 'SQL 구문 오류가 발생했습니다';
          description = '데이터베이스 쿼리에 구문 오류가 있습니다';
          statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
          code = 'SQL_SYNTAX_ERROR';
          break;
        case '22001': // string_data_right_truncation
          message = '데이터가 너무 깁니다';
          description = '입력된 데이터가 허용된 길이를 초과했습니다';
          statusCode = HttpStatus.BAD_REQUEST;
          code = 'DATA_TOO_LONG';
          break;
        case '22P02': // invalid_text_representation
          message = '잘못된 데이터 형식입니다';
          description = '입력된 데이터 형식이 올바르지 않습니다';
          statusCode = HttpStatus.BAD_REQUEST;
          code = 'INVALID_DATA_FORMAT';
          break;
        default:
          message = errorDetail || error.message || '데이터베이스 오류가 발생했습니다';
          description = errorHint || '데이터베이스 작업 중 오류가 발생했습니다';
      }
    }

    return {
      success: false,
      data: null,
      message,
      error: {
        code,
        description,
      },
    };
  }
}
