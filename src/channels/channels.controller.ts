import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ChannelsService } from './channels.service';
import { CreateChannelDto, UpdateChannelDto, ChannelResponseDto, ChannelListResponseDto } from './dto/channel.dto';
import { SupabaseJwtGuard } from '../infrastructure/auth/supabase-jwt.guard';
import { CurrentUser } from '../infrastructure/decorators/current-user.decorator';
import { ApiResponseDto } from '../common/dto/api-response.dto';

@ApiTags('channels')
@ApiBearerAuth()
@UseGuards(SupabaseJwtGuard)
@Controller('channels')
export class ChannelsController {
  private readonly logger = new Logger(ChannelsController.name);

  constructor(private readonly channelsService: ChannelsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: '새 채널 생성' })
  @ApiResponse({
    status: 201,
    description: '채널이 성공적으로 생성되었습니다.',
    type: ApiResponseDto<ChannelResponseDto>,
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 데이터입니다.',
  })
  @ApiResponse({
    status: 401,
    description: '인증이 필요합니다.',
  })
  async createChannel(
    @Body() createChannelDto: CreateChannelDto,
    @CurrentUser('id') userId: string
  ): Promise<ChannelResponseDto> {
    this.logger.log(`Creating channel: ${createChannelDto.name} for user: ${userId}`);
    return this.channelsService.createChannel(createChannelDto, userId);
  }

  @Get()
  @ApiOperation({ summary: '워크스페이스별 채널 목록 조회' })
  @ApiQuery({
    name: 'workspaceId',
    required: true,
    type: String,
    description: '워크스페이스 ID'
  })
  @ApiResponse({
    status: 200,
    description: '채널 목록을 성공적으로 조회했습니다.',
    type: ApiResponseDto<ChannelListResponseDto>,
  })
  @ApiResponse({
    status: 401,
    description: '인증이 필요합니다.',
  })
  async getChannelsByWorkspace(
    @Query('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string
  ): Promise<ChannelListResponseDto> {
    this.logger.log(`Getting channels for workspace: ${workspaceId} by user: ${userId}`);
    
    if (!workspaceId) {
      throw new BadRequestException('워크스페이스 ID가 필요합니다.');
    }
    
    return this.channelsService.getChannelsByWorkspace(workspaceId, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: '특정 채널 조회' })
  @ApiParam({
    name: 'id',
    type: String,
    description: '채널 ID'
  })
  @ApiResponse({
    status: 200,
    description: '채널을 성공적으로 조회했습니다.',
    type: ApiResponseDto<ChannelResponseDto>,
  })
  @ApiResponse({
    status: 404,
    description: '채널을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 401,
    description: '인증이 필요합니다.',
  })
  async getChannelById(
    @Param('id') channelId: string,
    @CurrentUser('id') userId: string
  ): Promise<ChannelResponseDto> {
    this.logger.log(`Getting channel: ${channelId} by user: ${userId}`);
    return this.channelsService.getChannelById(channelId, userId);
  }

  @Put(':id')
  @ApiOperation({ summary: '채널 정보 수정' })
  @ApiParam({
    name: 'id',
    type: String,
    description: '채널 ID'
  })
  @ApiResponse({
    status: 200,
    description: '채널이 성공적으로 수정되었습니다.',
    type: ApiResponseDto<ChannelResponseDto>,
  })
  @ApiResponse({
    status: 404,
    description: '채널을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 400,
    description: '잘못된 요청 데이터입니다.',
  })
  @ApiResponse({
    status: 401,
    description: '인증이 필요합니다.',
  })
  async updateChannel(
    @Param('id') channelId: string,
    @Body() updateChannelDto: UpdateChannelDto,
    @CurrentUser('id') userId: string
  ): Promise<ChannelResponseDto> {
    this.logger.log(`Updating channel: ${channelId} by user: ${userId}`);
    return this.channelsService.updateChannel(channelId, updateChannelDto, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '채널 삭제' })
  @ApiParam({
    name: 'id',
    type: String,
    description: '채널 ID'
  })
  @ApiResponse({
    status: 204,
    description: '채널이 성공적으로 삭제되었습니다.',
  })
  @ApiResponse({
    status: 404,
    description: '채널을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 401,
    description: '인증이 필요합니다.',
  })
  async deleteChannel(
    @Param('id') channelId: string,
    @CurrentUser('id') userId: string
  ): Promise<void> {
    this.logger.log(`Deleting channel: ${channelId} by user: ${userId}`);
    return this.channelsService.deleteChannel(channelId, userId);
  }

  @Post(':id/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '채널 연결 테스트' })
  @ApiParam({
    name: 'id',
    type: String,
    description: '채널 ID'
  })
  @ApiResponse({
    status: 200,
    description: '채널 연결 테스트 결과',
    type: ApiResponseDto<{ success: boolean; message: string }>,
  })
  @ApiResponse({
    status: 404,
    description: '채널을 찾을 수 없습니다.',
  })
  @ApiResponse({
    status: 401,
    description: '인증이 필요합니다.',
  })
  async testChannelConnection(
    @Param('id') channelId: string,
    @CurrentUser('id') userId: string
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(`Testing channel connection: ${channelId} by user: ${userId}`);
    return this.channelsService.testChannelConnection(channelId, userId);
  }
}
