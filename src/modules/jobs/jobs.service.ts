import { Injectable, NotFoundException } from '@nestjs/common';
import { DrizzleService } from '../../shared/database/drizzle.service';
import { jobs, Job, NewJob, jobStatusEnum, jobTypeEnum } from '../../shared/database/schema/jobs';
import { eq, desc, and } from 'drizzle-orm';
import { CreateJobDto } from './dto';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class JobsService {
  constructor(
    private readonly drizzle: DrizzleService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService
  ) {}

  /**
   * 모든 작업 목록 조회
   */
  async findAll(workspaceId?: string, limit: number = 20, offset: number = 0): Promise<Job[]> {
    let query = this.drizzle.db
      .select()
      .from(jobs)
      .orderBy(desc(jobs.createdAt));

    if (workspaceId) {
      query = query.where(eq(jobs.workspaceId, workspaceId)) as any;
    }

    if (limit) {
      query = query.limit(limit) as any;
    }

    if (offset) {
      query = query.offset(offset) as any;
    }

    return await this.drizzle.executeQuery(
      () => query,
      `findAll(${workspaceId}, ${limit}, ${offset})`
    );
  }

  /**
   * 특정 작업 조회
   */
  async findOne(id: string): Promise<Job | null> {
    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(jobs)
        .where(eq(jobs.id, id))
        .limit(1),
      `findOne(${id})`
    );

    return result[0] || null;
  }

  /**
   * 작업 생성 (n8n 콜백용)
   */
  async create(jobData: CreateJobDto): Promise<Job> {
    const newJobData: NewJob = {
      ...jobData,
      status: 'pending',
      progress: 0,
      priority: jobData.priority || 0,
      scheduledAt: jobData.scheduledAt ? new Date(jobData.scheduledAt) : undefined,
    };

    const result = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .insert(jobs)
        .values(newJobData)
        .returning(),
      `create(${jobData.title})`
    );

    return result[0];
  }

  /**
   * 작업 상태 업데이트 (n8n 콜백용)
   */
  async updateStatus(
    id: string, 
    status: typeof jobStatusEnum.enumValues[number],
    result?: any,
    error?: string,
    progress?: number
  ): Promise<Job> {
    const updateData: Partial<Job> = {
      status,
      updatedAt: new Date(),
    };

    if (result !== undefined) {
      updateData.result = result;
    }

    if (error !== undefined) {
      updateData.error = error;
    }

    if (progress !== undefined) {
      updateData.progress = progress;
    }

    if (status === 'running' && !updateData.startedAt) {
      updateData.startedAt = new Date();
    }

    if (status === 'completed' || status === 'failed' || status === 'cancelled') {
      updateData.completedAt = new Date();
    }

    const queryResult = await this.drizzle.executeQuery(
      () => this.drizzle.db
        .update(jobs)
        .set(updateData)
        .where(eq(jobs.id, id))
        .returning(),
      `updateStatus(${id}, ${status})`
    );

    if (!queryResult[0]) {
      throw new NotFoundException(`Job with ID ${id} not found`);
    }

    return queryResult[0];
  }

  /**
   * 워크스페이스별 작업 조회
   */
  async findByWorkspaceId(workspaceId: string, limit: number = 20, offset: number = 0): Promise<Job[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(jobs)
        .where(eq(jobs.workspaceId, workspaceId))
        .orderBy(desc(jobs.createdAt))
        .limit(limit)
        .offset(offset),
      `findByWorkspaceId(${workspaceId}, ${limit}, ${offset})`
    );
  }

  /**
   * 사용자별 작업 조회
   */
  async findByUserId(userId: string, limit: number = 20, offset: number = 0): Promise<Job[]> {
    return await this.drizzle.executeQuery(
      () => this.drizzle.db
        .select()
        .from(jobs)
        .where(eq(jobs.userId, userId))
        .orderBy(desc(jobs.createdAt))
        .limit(limit)
        .offset(offset),
      `findByUserId(${userId}, ${limit}, ${offset})`
    );
  }

  /**
   * 작업 생성 및 n8n 워크플로우 트리거
   */
  async createAndTrigger(jobData: CreateJobDto): Promise<Job> {
    // 1. 데이터베이스에 작업 생성
    const job = await this.create(jobData);
    
    // 2. n8n 워크플로우 트리거
    try {
      await this.triggerN8nWorkflow(job);
      console.log(`[n8n 트리거] 작업 ${job.id}에 대한 워크플로우 트리거 성공`);
    } catch (error) {
      console.error(`[n8n 트리거] 작업 ${job.id}에 대한 워크플로우 트리거 실패:`, error.message);
      // 트리거 실패해도 작업은 생성된 상태로 유지
    }
    
    return job;
  }

  /**
   * n8n 워크플로우 트리거
   */
  private async triggerN8nWorkflow(job: Job): Promise<void> {
    const n8nWebhookUrl = this.configService.get<string>('N8N_WEBHOOK_URL');
    
    if (!n8nWebhookUrl) {
      console.warn('[n8n 트리거] N8N_WEBHOOK_URL이 설정되지 않았습니다');
      return;
    }

    const triggerData = {
      jobId: job.id,
      type: job.type,
      title: job.title,
      workspaceId: job.workspaceId,
      userId: job.userId,
      payload: job.payload,
      priority: job.priority,
      scheduledAt: job.scheduledAt,
      timestamp: new Date().toISOString()
    };

    try {
      const response = await firstValueFrom(
        this.httpService.post(n8nWebhookUrl, triggerData, {
          timeout: 10000, // 10초 타임아웃
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'BlogAutomation-Backend/1.0'
          }
        })
      );

      console.log(`[n8n 트리거] 워크플로우 트리거 응답:`, {
        jobId: job.id,
        status: (response as any).status,
        statusText: (response as any).statusText
      });
    } catch (error) {
      console.error(`[n8n 트리거] 워크플로우 트리거 실패:`, {
        jobId: job.id,
        error: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      throw error;
    }
  }
}
