import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Param, 
  Body, 
  Query, 
  HttpStatus, 
  HttpCode,
  UseGuards,
  ParseUUIDPipe,
  NotFoundException
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { JobsService } from './jobs.service';
import { Job, NewJob } from '../../shared/database/schema/jobs';
import { SupabaseJwtGuard } from '../../shared/guards/supabase-jwt.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { Public } from '../../shared/decorators/public.decorator';
import { JobResponseDto, CreateJobDto, UpdateJobStatusDto } from './dto';

@ApiTags('Jobs')
@Controller('jobs')
@UseGuards(SupabaseJwtGuard)
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  @ApiOperation({ summary: '작업 목록 조회' })
  @ApiResponse({ status: 200, description: '작업 목록 조회 성공', type: [JobResponseDto] })
  @ApiQuery({ name: 'workspaceId', required: false, description: '워크스페이스 ID' })
  @ApiQuery({ name: 'limit', required: false, description: '조회할 개수 (기본값: 20)' })
  @ApiQuery({ name: 'offset', required: false, description: '오프셋 (기본값: 0)' })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query('workspaceId') workspaceId?: string,
    @Query('limit') limit: number = 20,
    @Query('offset') offset: number = 0,
  ): Promise<JobResponseDto[]> {
    // 사용자별 작업 조회 (워크스페이스 필터링 포함)
    const jobs = await this.jobsService.findByUserId(userId, limit, offset);
    
    // 워크스페이스 필터링이 요청된 경우 추가 필터링
    const filteredJobs = workspaceId 
      ? jobs.filter(job => job.workspaceId === workspaceId)
      : jobs;
    
    return filteredJobs.map(job => new JobResponseDto(job));
  }

  @Get(':id')
  @ApiOperation({ summary: '작업 상세 조회' })
  @ApiResponse({ status: 200, description: '작업 상세 조회 성공', type: JobResponseDto })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string
  ): Promise<JobResponseDto> {
    const job = await this.jobsService.findOne(id);
    if (!job) {
      throw new NotFoundException(`Job with ID ${id} not found`);
    }
    
    // 사용자 권한 확인: 작업의 소유자인지 확인
    if (job.userId !== userId) {
      throw new NotFoundException(`Job with ID ${id} not found`);
    }
    
    return new JobResponseDto(job);
  }

  @Post('internal')
  @Public()
  @ApiOperation({ summary: '작업 생성 (n8n 콜백용)' })
  @ApiResponse({ status: 201, description: '작업 생성 성공', type: JobResponseDto })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  @HttpCode(HttpStatus.CREATED)
  async createInternal(@Body() jobData: CreateJobDto): Promise<JobResponseDto> {
    try {
      console.log('[n8n 콜백] 작업 생성 요청:', {
        title: jobData.title,
        type: jobData.type,
        workspaceId: jobData.workspaceId,
        userId: jobData.userId,
        timestamp: new Date().toISOString()
      });

      const job = await this.jobsService.create(jobData);
      
      console.log('[n8n 콜백] 작업 생성 완료:', {
        jobId: job.id,
        status: job.status,
        timestamp: new Date().toISOString()
      });

      return new JobResponseDto(job);
    } catch (error) {
      console.error('[n8n 콜백] 작업 생성 실패:', {
        error: error.message,
        jobData: jobData,
        timestamp: new Date().toISOString()
      });
      throw error;
    }
  }

  @Post('trigger')
  @ApiOperation({ summary: '작업 생성 및 n8n 워크플로우 트리거' })
  @ApiResponse({ status: 201, description: '작업 생성 및 트리거 성공', type: JobResponseDto })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  @HttpCode(HttpStatus.CREATED)
  async createAndTrigger(
    @Body() jobData: CreateJobDto,
    @CurrentUser('id') userId: string
  ): Promise<JobResponseDto> {
    try {
      console.log('[작업 트리거] 작업 생성 및 n8n 트리거 요청:', {
        title: jobData.title,
        type: jobData.type,
        workspaceId: jobData.workspaceId,
        userId: userId,
        timestamp: new Date().toISOString()
      });

      // 사용자 ID를 jobData에 설정
      const jobDataWithUser = { ...jobData, userId };

      const job = await this.jobsService.createAndTrigger(jobDataWithUser);
      
      console.log('[작업 트리거] 작업 생성 및 트리거 완료:', {
        jobId: job.id,
        status: job.status,
        timestamp: new Date().toISOString()
      });

      return new JobResponseDto(job);
    } catch (error) {
      console.error('[작업 트리거] 작업 생성 및 트리거 실패:', {
        error: error.message,
        jobData: jobData,
        userId: userId,
        timestamp: new Date().toISOString()
      });
      throw error;
    }
  }

  @Put('internal/:id/status')
  @Public()
  @ApiOperation({ summary: '작업 상태 업데이트 (n8n 콜백용)' })
  @ApiResponse({ status: 200, description: '작업 상태 업데이트 성공', type: JobResponseDto })
  @ApiResponse({ status: 404, description: '작업을 찾을 수 없음' })
  @ApiResponse({ status: 400, description: '잘못된 요청 데이터' })
  @ApiParam({ name: 'id', description: '작업 ID' })
  @HttpCode(HttpStatus.OK)
  async updateStatusInternal(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateData: UpdateJobStatusDto
  ): Promise<JobResponseDto> {
    try {
      console.log('[n8n 콜백] 작업 상태 업데이트 요청:', {
        jobId: id,
        status: updateData.status,
        progress: updateData.progress,
        hasResult: !!updateData.result,
        hasError: !!updateData.error,
        timestamp: new Date().toISOString()
      });

      const job = await this.jobsService.updateStatus(
        id,
        updateData.status,
        updateData.result,
        updateData.error,
        updateData.progress
      );

      console.log('[n8n 콜백] 작업 상태 업데이트 완료:', {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        timestamp: new Date().toISOString()
      });

      return new JobResponseDto(job);
    } catch (error) {
      console.error('[n8n 콜백] 작업 상태 업데이트 실패:', {
        jobId: id,
        error: error.message,
        updateData: updateData,
        timestamp: new Date().toISOString()
      });
      throw error;
    }
  }
}
