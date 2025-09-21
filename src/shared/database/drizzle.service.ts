import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { DrizzleQueryError } from 'drizzle-orm';

@Injectable()
export class DrizzleService implements OnModuleInit {
  private readonly logger = new Logger(DrizzleService.name);
  public db: ReturnType<typeof drizzle<typeof schema>>;
  private client: postgres.Sql;

  constructor(private configService: ConfigService) {
    const databaseUrl = this.configService.get<string>('DATABASE_URL');
    
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not configured');
    }

    this.client = postgres(databaseUrl);
    this.db = drizzle(this.client, { schema });
  }

  async onModuleInit() {
    try {
      // 데이터베이스 연결 테스트
      await this.client`SELECT 1`;
      this.logger.log('Database connection established successfully');
    } catch (error) {
      this.logger.error('Failed to connect to database:', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.client.end();
    this.logger.log('Database connection closed');
  }

  /**
   * 데이터베이스 쿼리 실행을 위한 에러 핸들링 래퍼
   */
  async executeQuery<T>(
    queryFn: () => Promise<T>,
    context: string = 'Unknown operation'
  ): Promise<T> {
    try {
      return await queryFn();
    } catch (error) {
      this.handleDatabaseError(error, context);
      throw error; // 에러를 다시 던져서 상위에서 처리할 수 있도록 함
    }
  }

  /**
   * 데이터베이스 에러를 상세하게 로깅하고 분석
   */
  private handleDatabaseError(error: any, context: string): void {
    console.log('\n🗄️ === DRIZZLE SERVICE ERROR ===');
    console.log('📍 Context:', context);
    console.log('⏰ Timestamp:', new Date().toISOString());
    
    if (error instanceof DrizzleQueryError) {
      console.log('🔍 Error Type: DrizzleQueryError');
      console.log('💬 Error Message:', error.message);
      
      // DrizzleQueryError의 실제 속성들만 사용
      if ('cause' in error && error.cause) {
        const cause = error.cause as any;
        console.log('🔢 Error Code:', cause.code);
        console.log('📝 Error Detail:', cause.detail);
        console.log('🏷️ Error Hint:', cause.hint);
        console.log('📍 Error Position:', cause.position);
        console.log('📋 Error Internal Query:', cause.internalQuery);
        console.log('🏗️ Error Schema:', cause.schema);
        console.log('📊 Error Table:', cause.table);
        console.log('🏷️ Error Column:', cause.column);
        console.log('🔑 Error Data Type:', cause.dataType);
        console.log('🔒 Error Constraint:', cause.constraint);
        console.log('📄 Error File:', cause.file);
        console.log('📍 Error Line:', cause.line);
        console.log('🔧 Error Routine:', cause.routine);
        console.log('🏷️ Error Severity:', cause.severity);
        console.log('📊 Error Where:', cause.where);
        
        // 에러 분류 및 권장사항
        this.logErrorRecommendations(cause);
      }
      
    } else if (error.name === 'PostgresError') {
      console.log('🔍 Error Type: PostgresError');
      console.log('💬 Error Message:', error.message);
      console.log('🔢 Error Code:', error.code);
      console.log('📝 Error Detail:', error.detail);
      console.log('🏷️ Error Hint:', error.hint);
      
    } else if (error.name === 'ConnectionError') {
      console.log('🔍 Error Type: ConnectionError');
      console.log('💬 Error Message:', error.message);
      console.log('🔌 Connection Issue Detected');
      
    } else {
      console.log('🔍 Error Type: Unknown');
      console.log('💬 Error Message:', error.message);
      console.log('📚 Error Stack:', error.stack);
    }
    
    console.log('=====================================\n');
    
    // 구조화된 로깅
    this.logger.error({
      context,
      errorType: error.constructor?.name || 'Unknown',
      errorCode: error.code,
      errorMessage: error.message,
      errorDetail: error.detail,
      errorHint: error.hint,
      timestamp: new Date().toISOString(),
    }, error.stack, 'DrizzleService');
  }

  /**
   * 에러 코드별 권장사항 로깅
   */
  private logErrorRecommendations(error: any): void {
    console.log('\n💡 === ERROR RECOMMENDATIONS ===');
    
    switch (error.code) {
      case '23505': // unique_violation
        console.log('🔧 Recommendation: 중복된 데이터를 확인하고 고유 제약 조건을 검토하세요');
        console.log('📋 Table:', error.table);
        console.log('🔒 Constraint:', error.constraint);
        break;
        
      case '23503': // foreign_key_violation
        console.log('🔧 Recommendation: 참조하는 데이터가 존재하는지 확인하세요');
        console.log('📋 Referenced Table:', error.table);
        console.log('🔒 Constraint:', error.constraint);
        break;
        
      case '23502': // not_null_violation
        console.log('🔧 Recommendation: 필수 필드에 값을 제공하세요');
        console.log('📋 Table:', error.table);
        console.log('🏷️ Column:', error.column);
        break;
        
      case '23514': // check_violation
        console.log('🔧 Recommendation: 데이터 제약 조건을 확인하세요');
        console.log('📋 Table:', error.table);
        console.log('🔒 Constraint:', error.constraint);
        break;
        
      case '42P01': // undefined_table
        console.log('🔧 Recommendation: 테이블명을 확인하고 마이그레이션을 실행하세요');
        console.log('📋 Missing Table:', error.table);
        break;
        
      case '42703': // undefined_column
        console.log('🔧 Recommendation: 컬럼명을 확인하고 스키마를 업데이트하세요');
        console.log('📋 Table:', error.table);
        console.log('🏷️ Missing Column:', error.column);
        break;
        
      case '42601': // syntax_error
        console.log('🔧 Recommendation: SQL 구문을 확인하세요');
        console.log('📋 Internal Query:', error.internalQuery);
        console.log('📍 Position:', error.position);
        break;
        
      default:
        console.log('🔧 Recommendation: 일반적인 데이터베이스 오류입니다. 로그를 확인하세요');
    }
    
    console.log('===================================\n');
  }

  /**
   * 트랜잭션 실행을 위한 에러 핸들링 래퍼
   */
  async executeTransaction<T>(
    transactionFn: (tx: any) => Promise<T>,
    context: string = 'Transaction operation'
  ): Promise<T> {
    return this.executeQuery(async () => {
      return await this.db.transaction(transactionFn);
    }, context);
  }
}
