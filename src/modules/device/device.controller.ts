import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { DeviceService } from './device.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RegisterDeviceDto } from './dto/register-device.dto';

@UseGuards(JwtAuthGuard)
@Controller('device')
export class DeviceController {
  constructor(private readonly deviceService: DeviceService) {}

  @Post()
  async registerDevice(
    @Req() req: { user: { id: string } },
    @Body() body: RegisterDeviceDto,
  ) {
    const userId = req.user.id;
    const response = await this.deviceService.registerDevice(
      userId,
      body.token,
    );
    return {
      success: true,
      statusCode: 201,
      data: response,
    };
  }
}
