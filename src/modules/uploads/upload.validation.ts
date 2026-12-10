import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';

export const IMAGE_MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const AVATAR_MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB
export const ATTACHMENT_MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

export const ALLOWED_IMAGE_MIME_TYPES = new Set<string>([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set<string>([
  ...ALLOWED_IMAGE_MIME_TYPES,
  'application/pdf',
  'text/plain',
  'video/mp4',
  'video/quicktime',
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
  'audio/wav',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
]);

/**
 * Tạo cấu hình Multer giới hạn dung lượng và kiểm tra MIME allowlist cho tệp tải lên.
 */
export function createMulterValidationOptions(
  allowedMimeTypes: ReadonlySet<string>,
  maxFileSizeBytes: number,
): MulterOptions {
  return {
    limits: {
      fileSize: maxFileSizeBytes,
      files: 1,
    },
    fileFilter: (_req, file, callback) => {
      const mime = (file?.mimetype || '').toLowerCase();
      if (!allowedMimeTypes.has(mime)) {
        return callback(
          new BadRequestException(
            `Unsupported file type: ${mime || 'unknown'}`,
          ),
          false,
        );
      }
      return callback(null, true);
    },
  };
}

export const imageUploadMulterOptions = createMulterValidationOptions(
  ALLOWED_IMAGE_MIME_TYPES,
  IMAGE_MAX_SIZE_BYTES,
);

export const avatarUploadMulterOptions = createMulterValidationOptions(
  ALLOWED_IMAGE_MIME_TYPES,
  AVATAR_MAX_SIZE_BYTES,
);

export const attachmentUploadMulterOptions = createMulterValidationOptions(
  ALLOWED_ATTACHMENT_MIME_TYPES,
  ATTACHMENT_MAX_SIZE_BYTES,
);
