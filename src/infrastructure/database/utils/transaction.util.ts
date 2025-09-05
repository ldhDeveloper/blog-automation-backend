import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';

/**
 * 데이터베이스 트랜잭션을 관리하는 유틸리티 클래스
 */
@Injectable()
export class TransactionUtil {
  constructor(private readonly drizzle: DrizzleService) {}

  /**
   * 트랜잭션을 실행합니다
   * @param callback 트랜잭션 내에서 실행할 함수
   * @returns 트랜잭션 결과
   */
  async execute<T>(callback: (tx: any) => Promise<T>): Promise<T> {
    return await this.drizzle.db.transaction(callback);
  }

  /**
   * 여러 작업을 하나의 트랜잭션으로 묶어서 실행합니다
   * @param operations 실행할 작업들의 배열
   * @returns 모든 작업의 결과
   */
  async executeBatch<T>(operations: Array<(tx: any) => Promise<T>>): Promise<T[]> {
    return await this.drizzle.db.transaction(async (tx) => {
      const results: T[] = [];
      
      for (const operation of operations) {
        const result = await operation(tx);
        results.push(result);
      }
      
      return results;
    });
  }

  /**
   * 조건부 트랜잭션을 실행합니다
   * @param condition 실행 조건
   * @param callback 조건이 true일 때 실행할 함수
   * @param fallback 조건이 false일 때 실행할 함수 (선택사항)
   * @returns 트랜잭션 결과
   */
  async executeConditional<T>(
    condition: boolean,
    callback: (tx: any) => Promise<T>,
    fallback?: () => Promise<T>
  ): Promise<T> {
    if (condition) {
      return await this.execute(callback);
    } else if (fallback) {
      return await fallback();
    } else {
      throw new Error('Condition is false and no fallback provided');
    }
  }

  /**
   * 재시도 로직이 포함된 트랜잭션을 실행합니다
   * @param callback 트랜잭션 내에서 실행할 함수
   * @param maxRetries 최대 재시도 횟수 (기본값: 3)
   * @param delay 재시도 간격 (밀리초, 기본값: 1000)
   * @returns 트랜잭션 결과
   */
  async executeWithRetry<T>(
    callback: (tx: any) => Promise<T>,
    maxRetries: number = 3,
    delay: number = 1000
  ): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.execute(callback);
      } catch (error) {
        lastError = error as Error;
        
        if (attempt === maxRetries) {
          throw lastError;
        }
        
        // 재시도 전 대기
        await new Promise(resolve => setTimeout(resolve, delay * attempt));
      }
    }
    
    throw lastError!;
  }

  /**
   * 읽기 전용 트랜잭션을 실행합니다
   * @param callback 읽기 전용 작업을 수행할 함수
   * @returns 트랜잭션 결과
   */
  async executeReadOnly<T>(callback: (tx: any) => Promise<T>): Promise<T> {
    return await this.drizzle.db.transaction(callback, {
      isolationLevel: 'read committed',
      accessMode: 'read only'
    });
  }

  /**
   * 쓰기 전용 트랜잭션을 실행합니다
   * @param callback 쓰기 작업을 수행할 함수
   * @returns 트랜잭션 결과
   */
  async executeWriteOnly<T>(callback: (tx: any) => Promise<T>): Promise<T> {
    return await this.drizzle.db.transaction(callback, {
      isolationLevel: 'serializable',
      accessMode: 'read write'
    });
  }
}
