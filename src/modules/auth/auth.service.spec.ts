jest.mock('./firebase-identity.service', () => ({
  FirebaseIdentityService: jest.fn(),
}));

import { UnauthorizedException } from '@nestjs/common';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';

describe('AuthService.resetPassword atomic OTP attempts (LSV2-4)', () => {
  it('uses Redis INCR atomically and deletes OTP after reaching max attempts', async () => {
    const email = 'user@example.com';
    const pepper = 'test-otp-secret';
    const validHash = createHash('sha256')
      .update(`${email}:123456:${pepper}`)
      .digest('hex');

    let counter = 0;
    const redis = {
      get: jest
        .fn()
        .mockResolvedValue(JSON.stringify({ hash: validHash, attempts: 0 })),
      incr: jest.fn().mockImplementation(() => {
        counter += 1;
        return Promise.resolve(counter);
      }),
      ttl: jest.fn().mockResolvedValue(120),
      expire: jest.fn().mockResolvedValue(1),
      del: jest.fn().mockResolvedValue(1),
    };
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'PASSWORD_RESET_OTP_SECRET') return pepper;
        if (key === 'PASSWORD_RESET_OTP_MAX_ATTEMPTS') return '2';
        return undefined;
      }),
    };

    const service = new AuthService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      configService as never,
      {} as never,
      redis as never,
    );

    const dto = {
      email,
      otp: '000000',
      password: 'NewPassword123!',
      passwordConfirm: 'NewPassword123!',
    };

    await expect(service.resetPassword(dto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(redis.incr).toHaveBeenCalledWith(
      `auth:password-reset:attempts:${email}`,
    );
    expect(redis.expire).toHaveBeenCalledWith(
      `auth:password-reset:attempts:${email}`,
      120,
    );
    expect(redis.del).not.toHaveBeenCalled();

    await expect(service.resetPassword(dto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(redis.del).toHaveBeenCalledWith(
      `auth:password-reset:otp:${email}`,
      `auth:password-reset:attempts:${email}`,
    );
  });
});
