import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CreateSwipeDto,
  SendMatchMessageDto,
  UpdateDiscoveryLocationDto,
  UpdatePreferencesDto,
  UpsertDiscoveryProfileDto,
} from './dto/discovery.dto';
import { DiscoveryService } from './discovery.service';

interface AuthenticatedRequest {
  user: { id: string };
}

@UseGuards(JwtAuthGuard)
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Get('quiz-questions')
  @HttpCode(200)
  getQuizQuestions() {
    return {
      success: true,
      statusCode: 200,
      data: this.discoveryService.getQuizQuestions(),
    };
  }

  @Get('profile/me')
  @HttpCode(200)
  async getMyProfile(@Req() req: AuthenticatedRequest) {
    const data = await this.discoveryService.getMyProfile(req.user.id);
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Put('profile')
  @HttpCode(200)
  async upsertMyProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpsertDiscoveryProfileDto,
  ) {
    const data = await this.discoveryService.upsertMyProfile(req.user.id, dto);
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Patch('preferences')
  @HttpCode(200)
  async updatePreferences(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdatePreferencesDto,
  ) {
    const data = await this.discoveryService.updatePreferences(
      req.user.id,
      dto,
    );
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Patch('location')
  @HttpCode(200)
  async updateLocation(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateDiscoveryLocationDto,
  ) {
    const data = await this.discoveryService.updateLocation(req.user.id, dto);
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Get('feed')
  @HttpCode(200)
  async getFeed(
    @Req() req: AuthenticatedRequest,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = limit ? Number.parseInt(limit, 10) : 15;
    const data = await this.discoveryService.getFeed(
      req.user.id,
      Number.isFinite(parsedLimit) ? parsedLimit : 15,
    );
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Post('swipes')
  @HttpCode(201)
  async swipe(@Req() req: AuthenticatedRequest, @Body() dto: CreateSwipeDto) {
    const data = await this.discoveryService.swipe(req.user.id, dto);
    return {
      success: true,
      statusCode: 201,
      data,
    };
  }

  @Get('likes-received')
  @HttpCode(200)
  async getLikesReceived(@Req() req: AuthenticatedRequest) {
    const data = await this.discoveryService.getLikesReceived(req.user.id);
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Get('matches')
  @HttpCode(200)
  async getMatches(@Req() req: AuthenticatedRequest) {
    const data = await this.discoveryService.getMatches(req.user.id);
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Get('matches/:matchId/messages')
  @HttpCode(200)
  async getMatchMessages(
    @Req() req: AuthenticatedRequest,
    @Param('matchId') matchId: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = limit ? Number.parseInt(limit, 10) : 50;
    const data = await this.discoveryService.getMatchMessages(
      req.user.id,
      matchId,
      Number.isFinite(parsedLimit) ? parsedLimit : 50,
    );
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Post('matches/:matchId/messages')
  @HttpCode(201)
  async sendMatchMessage(
    @Req() req: AuthenticatedRequest,
    @Param('matchId') matchId: string,
    @Body() dto: SendMatchMessageDto,
  ) {
    const data = await this.discoveryService.sendMatchMessage(
      req.user.id,
      matchId,
      dto,
    );
    return {
      success: true,
      statusCode: 201,
      data,
    };
  }

  @Delete('matches/:matchId')
  @HttpCode(200)
  async unmatch(
    @Req() req: AuthenticatedRequest,
    @Param('matchId') matchId: string,
  ) {
    const data = await this.discoveryService.unmatch(req.user.id, matchId);
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }

  @Post('matches/:matchId/couple-request')
  @HttpCode(200)
  async requestOfficialCouple(
    @Req() req: AuthenticatedRequest,
    @Param('matchId') matchId: string,
  ) {
    const data = await this.discoveryService.requestOfficialCouple(
      req.user.id,
      matchId,
    );
    return {
      success: true,
      statusCode: 200,
      data,
    };
  }
}
