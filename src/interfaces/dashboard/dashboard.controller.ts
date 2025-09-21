import { 
  Controller, 
  Get, 
  UseGuards, 
  HttpCode, 
  HttpStatus 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SupabaseJwtGuard } from '../../infrastructure/auth/supabase-jwt.guard';
import { CurrentUser } from '../../infrastructure/auth/current-user.decorator';
import { WorkspacesService } from '../../workspaces/workspaces.service';
import { WorkspaceResponseDto } from '../../application/workspaces/dto';
import { ApiResponseDto } from '../../common/dto/api-response.dto';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(SupabaseJwtGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  @ApiOperation({ summary: '대시보드 접근 - 워크스페이스 자동 생성' })
  @ApiResponse({ 
    status: 200, 
    description: '대시보드에 성공적으로 접근했습니다. 워크스페이스가 없으면 자동으로 생성됩니다.',
    type: ApiResponseDto<WorkspaceResponseDto>
  })
  @HttpCode(HttpStatus.OK)
  async getDashboard(
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceResponseDto> {
    // 현재 워크스페이스를 조회하거나 자동 생성
    return this.workspacesService.getCurrentWorkspace(userId);
  }

  @Get('workspaces')
  @ApiOperation({ summary: '사용자의 워크스페이스 목록 조회 - 자동 생성' })
  @ApiResponse({ 
    status: 200, 
    description: '워크스페이스 목록을 성공적으로 조회했습니다. 워크스페이스가 없으면 자동으로 생성됩니다.',
    type: ApiResponseDto<WorkspaceResponseDto[]>
  })
  async getWorkspaces(
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceResponseDto[]> {
    // 워크스페이스 목록을 조회하거나 자동 생성
    return this.workspacesService.findAllWorkspaces(userId);
  }
}
