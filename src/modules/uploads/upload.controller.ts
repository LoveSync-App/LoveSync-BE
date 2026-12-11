import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadService } from './upload.service';
import type { UploadedFilePayload } from './upload.service';
import {
  attachmentUploadMulterOptions,
  imageUploadMulterOptions,
} from './upload.validation';

@UseGuards(JwtAuthGuard)
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('image')
  @UseInterceptors(FileInterceptor('image', imageUploadMulterOptions))
  async uploadImage(@UploadedFile() file?: UploadedFilePayload) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const result = await this.uploadService.uploadImage(file, 'memories');

    return {
      success: true,
      statusCode: 201,
      data: {
        url: result.url,
        publicId: result.key,
      },
    };
  }

  @Post('file')
  @UseInterceptors(FileInterceptor('file', attachmentUploadMulterOptions))
  async uploadFile(@UploadedFile() file?: UploadedFilePayload) {
    if (!file) {
      throw new BadRequestException(
        'File is required and must not exceed 3 MB',
      );
    }

    const result = await this.uploadService.uploadFile(file, 'chat');

    return {
      success: true,
      statusCode: 201,
      data: {
        url: result.url,
        publicId: result.key,
      },
    };
  }
}
