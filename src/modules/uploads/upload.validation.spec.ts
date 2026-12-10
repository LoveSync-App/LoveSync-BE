import { BadRequestException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadController } from './upload.controller';
import {
  attachmentUploadMulterOptions,
  avatarUploadMulterOptions,
  imageUploadMulterOptions,
} from './upload.validation';

describe('Upload security & validation (LSV2-2)', () => {
  it('protects UploadController with JwtAuthGuard', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      UploadController,
    ) as unknown[];
    expect(guards).toContain(JwtAuthGuard);
  });

  it('accepts allowed image MIME types and rejects executable/HTML files', () => {
    const okCb = jest.fn<void, [Error | null, boolean]>();
    imageUploadMulterOptions.fileFilter?.(
      {},
      { mimetype: 'image/jpeg' } as never,
      okCb,
    );
    expect(okCb).toHaveBeenCalledWith(null, true);

    const badCb = jest.fn<void, [Error | null, boolean]>();
    imageUploadMulterOptions.fileFilter?.(
      {},
      { mimetype: 'text/html' } as never,
      badCb,
    );
    expect(badCb.mock.calls[0][0]).toBeInstanceOf(BadRequestException);
    expect(badCb.mock.calls[0][1]).toBe(false);
  });

  it('enforces fileSize limits on image, avatar and attachment upload options', () => {
    expect(imageUploadMulterOptions.limits?.fileSize).toBe(5 * 1024 * 1024);
    expect(avatarUploadMulterOptions.limits?.fileSize).toBe(3 * 1024 * 1024);
    expect(attachmentUploadMulterOptions.limits?.fileSize).toBe(
      3 * 1024 * 1024,
    );
  });
});
