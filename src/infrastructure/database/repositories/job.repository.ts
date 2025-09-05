import { Injectable } from '@nestjs/common';
import { DrizzleService } from '../drizzle.service';
import { BaseRepository } from './base.repository';
import { jobs, Job, NewJob, jobStatusEnum, jobTypeEnum } from '../schema';
import { eq, and, or, desc, asc, sql } from 'drizzle-orm';

type JobStatus = typeof jobStatusEnum.enumValues[number];
type JobType = typeof jobTypeEnum.enumValues[number];

@Injectable()
export class JobRepository extends BaseRepository {
  constructor(drizzle: DrizzleService) {
    super(drizzle);
  }

  protected get table() {
    return jobs;
  }

  /**
   * 워크스페이스의 작업 조회
   */
  async findByWorkspaceId(workspaceId: string): Promise<Job[]> {
    return await this.drizzle.db
      .select()
      .from(jobs)
      .where(eq(jobs.workspaceId, workspaceId))
      .orderBy(desc(jobs.createdAt));
  }

  /**
   * 사용자의 작업 조회
   */
  async findByUserId(userId: string): Promise<Job[]> {
    return await this.drizzle.db
      .select()
      .from(jobs)
      .where(eq(jobs.userId, userId))
      .orderBy(desc(jobs.createdAt));
  }

  /**
   * 상태별 작업 조회
   */
  async findByStatus(status: JobStatus): Promise<Job[]> {
    return await this.drizzle.db
      .select()
      .from(jobs)
      .where(eq(jobs.status, status))
      .orderBy(desc(jobs.createdAt));
  }

  /**
   * 타입별 작업 조회
   */
  async findByType(type: JobType): Promise<Job[]> {
    return await this.drizzle.db
      .select()
      .from(jobs)
      .where(eq(jobs.type, type))
      .orderBy(desc(jobs.createdAt));
  }

  /**
   * 실행 대기 중인 작업 조회
   */
  async findPending(): Promise<Job[]> {
    return await this.drizzle.db
      .select()
      .from(jobs)
      .where(eq(jobs.status, 'pending'))
      .orderBy(asc(jobs.priority), asc(jobs.createdAt));
  }

  /**
   * 실행 중인 작업 조회
   */
  async findRunning(): Promise<Job[]> {
    return await this.drizzle.db
      .select()
      .from(jobs)
      .where(eq(jobs.status, 'running'))
      .orderBy(desc(jobs.startedAt));
  }

  /**
   * 예약된 작업 조회
   */
  async findScheduled(): Promise<Job[]> {
    return await this.drizzle.db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.status, 'pending'),
          sql`${jobs.scheduledAt} IS NOT NULL`,
          sql`${jobs.scheduledAt} <= NOW()`
        )
      )
      .orderBy(asc(jobs.scheduledAt));
  }

  /**
   * 작업 시작
   */
  async start(id: string): Promise<Job | null> {
    return await this.updateById(id, {
      status: 'running',
      startedAt: new Date(),
    });
  }

  /**
   * 작업 완료
   */
  async complete(id: string, result?: any): Promise<Job | null> {
    return await this.updateById(id, {
      status: 'completed',
      completedAt: new Date(),
      result,
    });
  }

  /**
   * 작업 실패
   */
  async fail(id: string, error: string): Promise<Job | null> {
    return await this.updateById(id, {
      status: 'failed',
      completedAt: new Date(),
      error,
    });
  }

  /**
   * 작업 취소
   */
  async cancel(id: string): Promise<Job | null> {
    return await this.updateById(id, {
      status: 'cancelled',
      completedAt: new Date(),
    });
  }

  /**
   * 진행률 업데이트
   */
  async updateProgress(id: string, progress: number): Promise<Job | null> {
    return await this.updateById(id, { progress });
  }

  /**
   * 워크스페이스별 작업 통계
   */
  async getStatsByWorkspace(workspaceId: string): Promise<{
    total: number;
    pending: number;
    running: number;
    completed: number;
    failed: number;
  }> {
    const result = await this.drizzle.db
      .select({
        status: jobs.status,
        count: sql<number>`count(*)`.as('count'),
      })
      .from(jobs)
      .where(eq(jobs.workspaceId, workspaceId))
      .groupBy(jobs.status);

    const stats = {
      total: 0,
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
    };

    result.forEach(row => {
      stats.total += row.count;
      if (row.status === 'pending') stats.pending = row.count;
      if (row.status === 'running') stats.running = row.count;
      if (row.status === 'completed') stats.completed = row.count;
      if (row.status === 'failed') stats.failed = row.count;
    });

    return stats;
  }

  /**
   * 오래된 완료된 작업 정리
   */
  async cleanupOldJobs(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.drizzle.db
      .delete(jobs)
      .where(
        and(
          or(eq(jobs.status, 'completed'), eq(jobs.status, 'failed')),
          sql`${jobs.completedAt} < ${cutoffDate}`
        )
      )
      .returning();

    return result.length;
  }
}
