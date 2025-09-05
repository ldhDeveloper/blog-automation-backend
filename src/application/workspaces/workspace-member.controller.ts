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
  HttpStatus
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../infrastructure/auth/auth.guard';
import { CurrentUser } from '../../infrastructure/auth/current-user.decorator';
import { WorkspaceMemberService } from './workspace-member.service';
import { 
  AddMemberDto, 
  UpdateMemberRoleDto, 
  WorkspaceMemberResponseDto 
} from './dto';

@ApiTags('workspace-members')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('workspaces/:workspaceId/members')
export class WorkspaceMemberController {
  constructor(private readonly workspaceMemberService: WorkspaceMemberService) {}

  @Post()
  @ApiOperation({ summary: '워크스페이스에 멤버 추가' })
  @ApiResponse({ 
    status: 201, 
    description: '멤버가 성공적으로 추가되었습니다.',
    type: WorkspaceMemberResponseDto
  })
  @ApiResponse({ status: 404, description: '사용자를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '멤버를 추가할 권한이 없습니다.' })
  @ApiResponse({ status: 409, description: '이미 워크스페이스 멤버이거나 소유자가 이미 존재합니다.' })
  @HttpCode(HttpStatus.CREATED)
  async addMember(
    @Param('workspaceId') workspaceId: string,
    @Body() addMemberDto: AddMemberDto,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto> {
    return this.workspaceMemberService.addMember(workspaceId, addMemberDto, userId);
  }

  @Get()
  @ApiOperation({ summary: '워크스페이스 멤버 목록 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '멤버 목록을 성공적으로 조회했습니다.',
    type: [WorkspaceMemberResponseDto]
  })
  @ApiResponse({ status: 404, description: '워크스페이스를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '워크스페이스에 접근할 권한이 없습니다.' })
  async getWorkspaceMembers(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto[]> {
    return this.workspaceMemberService.getWorkspaceMembers(workspaceId, userId);
  }

  @Get(':memberId')
  @ApiOperation({ summary: '워크스페이스 멤버 상세 조회' })
  @ApiResponse({ 
    status: 200, 
    description: '멤버 정보를 성공적으로 조회했습니다.',
    type: WorkspaceMemberResponseDto
  })
  @ApiResponse({ status: 404, description: '멤버를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '워크스페이스에 접근할 권한이 없습니다.' })
  async getMember(
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto> {
    return this.workspaceMemberService.getMember(workspaceId, memberId, userId);
  }

  @Put(':memberId/role')
  @ApiOperation({ summary: '워크스페이스 멤버 역할 변경' })
  @ApiResponse({ 
    status: 200, 
    description: '멤버 역할이 성공적으로 변경되었습니다.',
    type: WorkspaceMemberResponseDto
  })
  @ApiResponse({ status: 404, description: '멤버를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '멤버 역할을 변경할 권한이 없습니다.' })
  @ApiResponse({ status: 409, description: '소유자는 한 명만 존재할 수 있습니다.' })
  async updateMemberRole(
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @Body() updateMemberRoleDto: UpdateMemberRoleDto,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto> {
    return this.workspaceMemberService.updateMemberRole(workspaceId, memberId, updateMemberRoleDto, userId);
  }

  @Put(':memberId/deactivate')
  @ApiOperation({ summary: '워크스페이스 멤버 비활성화' })
  @ApiResponse({ 
    status: 200, 
    description: '멤버가 성공적으로 비활성화되었습니다.',
    type: WorkspaceMemberResponseDto
  })
  @ApiResponse({ status: 404, description: '멤버를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '멤버를 비활성화할 권한이 없습니다.' })
  async deactivateMember(
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto> {
    return this.workspaceMemberService.deactivateMember(workspaceId, memberId, userId);
  }

  @Put(':memberId/activate')
  @ApiOperation({ summary: '워크스페이스 멤버 활성화' })
  @ApiResponse({ 
    status: 200, 
    description: '멤버가 성공적으로 활성화되었습니다.',
    type: WorkspaceMemberResponseDto
  })
  @ApiResponse({ status: 404, description: '멤버를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '멤버를 활성화할 권한이 없습니다.' })
  async activateMember(
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @CurrentUser('id') userId: string
  ): Promise<WorkspaceMemberResponseDto> {
    return this.workspaceMemberService.activateMember(workspaceId, memberId, userId);
  }

  @Delete(':memberId')
  @ApiOperation({ summary: '워크스페이스 멤버 제거' })
  @ApiResponse({ status: 200, description: '멤버가 성공적으로 제거되었습니다.' })
  @ApiResponse({ status: 404, description: '멤버를 찾을 수 없습니다.' })
  @ApiResponse({ status: 403, description: '멤버를 제거할 권한이 없습니다.' })
  @HttpCode(HttpStatus.OK)
  async removeMember(
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @CurrentUser('id') userId: string
  ): Promise<void> {
    return this.workspaceMemberService.removeMember(workspaceId, memberId, userId);
  }
}
