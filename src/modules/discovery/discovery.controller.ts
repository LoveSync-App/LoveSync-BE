import {
  Body,
  Controller,
  Get,
  HttpCode,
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
}
