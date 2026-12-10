import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateMeDto } from './dto/update-me.dto';
import { UploadService } from '../uploads/upload.service';
import type { UploadedFilePayload } from '../uploads/upload.service';
import { avatarUploadMulterOptions } from '../uploads/upload.validation';

interface AuthenticatedRequest {
  user: { id: string };
}

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly uploadService: UploadService,
  ) {}

  @Get('me')
  @HttpCode(200)
  async getMe(@Req() req: AuthenticatedRequest) {
    const id = req.user.id;
    const response = await this.userService.getById(id);
    return {
      success: true,
      statusCode: 200,
      data: response,
    };
  }

  @Patch('me')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('avatar', avatarUploadMulterOptions))
  async updateMe(
    @Req() req: AuthenticatedRequest,
    @Body() updateMeDto: UpdateMeDto,
    @UploadedFile() avatar?: UploadedFilePayload,
  ) {
    const id = req.user.id;

    if (avatar) {
      const uploadResult = await this.uploadService.uploadImage(
        avatar,
        'avatars',
      );
      updateMeDto.avatar = uploadResult.url;
    }

    const response = await this.userService.updateMe(id, updateMeDto);
    return {
      success: true,
      statusCode: 200,
      data: response,
    };
  }

  @Delete('me')
  @HttpCode(200)
  async deleteMe(@Req() req: AuthenticatedRequest) {
    const id = req.user.id;
    const response = await this.userService.deleteMe(id);
    return {
      success: true,
      statusCode: 200,
      data: response,
    };
  }
}
