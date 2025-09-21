import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Delete, 
  Body, 
  Param, 
  UseGuards, 
  HttpCode, 
  HttpStatus,
  Req,
  UseInterceptors
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SupabaseJwtGuard } from '../infrastructure/auth/supabase-jwt.guard';
import { CurrentUser } from '../infrastructure/auth/current-user.decorator';
import { WorkspacePermissionGuard } from '../infrastructure/auth/guards/workspace-permission.guard';
import { WorkspaceOwnerGuard } from '../infrastructure/auth/guards/workspace-owner.guard';
import { WorkspaceAdminGuard } from '../infrastructure/auth/guards/workspace-admin.guard';
import { RequireWorkspaceManage, RequireWorkspaceEdit, RequireWorkspaceView, RequireWorkspaceOwner, RequireWorkspaceAdmin } from '../infrastructure/auth/decorators/workspace-permissions.decorator';
import { WorkspacesService } from './workspaces.service';
import { AuditLogInterceptor } from '../infrastructure/audit/audit-log.interceptor';
import { AuditLog } from '../infrastructure/audit/audit-log.decorator';
import { AuditEventType, AuditSeverity } from '../infrastructure/audit/audit-log.types';
import { 
  CreateWorkspaceDto, 
  UpdateWorkspaceDto, 
  WorkspaceResponseDto, 
  AddMemberDto, 
  UpdateMemberRoleDto, 
  WorkspaceMemberResponseDto 
} from '../application/workspaces/dto';
import { ApiResponseDto } from '../common/dto/api-response.dto';

@ApiTags('workspaces')
@ApiBearerAuth()
@UseGuards(SupabaseJwtGuard)
@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  @UseInterceptors(AuditLogInterceptor)
  @AuditLog({
    eventType: AuditEventType.WORKSPACE_CREATED,
    severity: AuditSeverity.MEDIUM,
    resourceType: 'workspace',
    action: 'create',
    description: '워크스페이스 생성',
    includeRequestBody: true,
    includeResponseBody: true,
    includeUserInfo: true,
  })
  @ApiOperation({ summary: '워크스페이스 생성' })
  @ApiResponse({ 
    status: 201, 
    description: '워크스페이스가 성공적으로 생성되었습니다.',
    type: ApiResponseDto<WorkspaceResponseDto>
  })
  @ApiResponse({ status: 409, description: '이미 사용 중인 슬러그입니다.' })
  @HttpCode(HttpStatus.CREATED)
  async createWorkspace(
    @Body() createWorkspaceDto: CreateWorkspaceDto,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceResponseDto> {
    return this.workspacesService.createWorkspace(createWorkspaceDto, userId);
  }

  @Get()
  @ApiOperation({ summary: '사용자의 워크스페이스 목록 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '워크스페이스 목록을 성공적으로 조회했습니다.',
    type: ApiResponseDto<WorkspaceResponseDto[]>
  })
  async findAllWorkspaces(
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceResponseDto[]> {
    return this.workspacesService.findAllWorkspaces(userId);
  }

  @Get('current')
  @ApiOperation({ summary: '현재 사용자의 기본 워크스페이스 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '현재 사용자의 기본 워크스페이스를 성공적으로 조회했습니다.',
    type: ApiResponseDto<WorkspaceResponseDto>
  })
  @ApiResponse({ status: 404, description: '기본 워크스페이스를 찾을 수 없습니다.' })
  async getCurrentWorkspace(
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceResponseDto> {
    return this.workspacesService.getCurrentWorkspace(userId);
  }

  @Get(':id')
  @RequireWorkspaceView('workspace')
  @ApiOperation({ summary: '워크스페이스 상세 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '워크스페이스를 성공적으로 조회했습니다.',
    type: ApiResponseDto<WorkspaceResponseDto>
  })
  @ApiResponse({ status: 404, description: '워크스페이스를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '워크스페이스에 접근할 권한이 없습니다.' })
  async findWorkspaceById(
    @Param('id') id: string,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceResponseDto> {
    return this.workspacesService.findWorkspaceById(id, userId);
  }

  @Put(':id')
  @RequireWorkspaceManage('workspace')
  @ApiOperation({ summary: '워크스페이스 수정' })
  @ApiResponse({ 
    status: 200, 
    description: '워크스페이스가 성공적으로 수정되었습니다.',
    type: ApiResponseDto<WorkspaceResponseDto>
  })
  @ApiResponse({ status: 404, description: '워크스페이스를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '워크스페이스를 수정할 권한이 없습니다.' })
  @ApiResponse({ status: 409, description: '이미 사용 중인 슬러그입니다.' })
  async updateWorkspace(
    @Param('id') id: string,
    @Body() updateWorkspaceDto: UpdateWorkspaceDto,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceResponseDto> {
    return this.workspacesService.updateWorkspace(id, updateWorkspaceDto, userId);
  }

  @Delete(':id')
  @RequireWorkspaceOwner()
  @ApiOperation({ summary: '워크스페이스 삭제' })
  @ApiResponse({ status: 200, description: '워크스페이스가 성공적으로 삭제되었습니다.' })
  @ApiResponse({ status: 404, description: '워크스페이스를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '워크스페이스를 삭제할 권한이 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async deleteWorkspace(
    @Param('id') id: string,
    @CurrentUser('id') userId: string
  ): Promise<void> {
    return this.workspacesService.deleteWorkspace(id, userId);
  }

  @Post(':id/members')
  @RequireWorkspaceManage('members')
  @ApiOperation({ summary: '워크스페이스 멤버 추가' })
  @ApiResponse({ 
    status: 201, 
    description: '멤버가 성공적으로 추가되었습니다.',
    type: ApiResponseDto<WorkspaceMemberResponseDto>
  })
  @ApiResponse({ status: 404, description: '워크스페이스 또는 사용자를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '멤버를 추가할 권한이 없습니다.' })
  @ApiResponse({ status: 409, description: '이미 워크스페이스 멤버입니다.' })
  @HttpCode(HttpStatus.CREATED)
  async addMember(
    @Param('id') workspaceId: string,
    @Body() addMemberDto: AddMemberDto,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto> {
    return this.workspacesService.addMember(workspaceId, addMemberDto, userId);
  }

  @Get(':id/members')
  @RequireWorkspaceView('members')
  @ApiOperation({ summary: '워크스페이스 멤버 목록 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '멤버 목록을 성공적으로 조회했습니다.',
    type: ApiResponseDto<WorkspaceMemberResponseDto[]>
  })
  @ApiResponse({ status: 404, description: '워크스페이스를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '워크스페이스에 접근할 권한이 없습니다.' })
  async getWorkspaceMembers(
    @Param('id') workspaceId: string,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto[]> {
    return this.workspacesService.getWorkspaceMembers(workspaceId, userId);
  }

  @Put(':id/members/:userId')
  @RequireWorkspaceManage('members')
  @ApiOperation({ summary: '워크스페이스 멤버 역할 수정' })
  @ApiResponse({ 
    status: 200, 
    description: '멤버 역할이 성공적으로 수정되었습니다.',
    type: ApiResponseDto<WorkspaceMemberResponseDto>
  })
  @ApiResponse({ status: 404, description: '워크스페이스 또는 멤버를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '멤버 역할을 변경할 권한이 없습니다.' })
  async updateMemberRole(
    @Param('id') workspaceId: string,
    @Param('userId') memberUserId: string,
    @Body() updateMemberRoleDto: UpdateMemberRoleDto,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto> {
    return this.workspacesService.updateMemberRole(workspaceId, memberUserId, updateMemberRoleDto, userId);
  }

  @Delete(':id/members/:userId')
  @RequireWorkspaceManage('members')
  @ApiOperation({ summary: '워크스페이스 멤버 제거' })
  @ApiResponse({ status: 200, description: '멤버가 성공적으로 제거되었습니다.' })
  @ApiResponse({ status: 404, description: '워크스페이스 또는 멤버를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '멤버를 제거할 권한이 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async removeMember(
    @Param('id') workspaceId: string,
    @Param('userId') memberUserId: string,
    @CurrentUser('id') userId: string
  ): Promise<void> {
    return this.workspacesService.removeMember(workspaceId, memberUserId, userId);
  }
}
