import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { UserStatus } from './enum/user-role.enum';
import { UserService } from './user.service';

describe('UserService.deleteMe (LSV2-5)', () => {
  it('revokes sessions, disconnects sockets, and clears FCM devices on account deletion', async () => {
    const userId = new Types.ObjectId().toString();
    const userModel = {
      findByIdAndUpdate: jest.fn().mockResolvedValue({
        _id: userId,
        email: 'user@example.com',
        name: 'User',
        status: UserStatus.INACTIVE,
      }),
    };
    const authSessionService = {
      revokeUserSessions: jest.fn().mockResolvedValue({ revoked: true }),
    };

    const service = new UserService(
      userModel as never,
      authSessionService as never,
    );

    const response = await service.deleteMe(userId);
    expect(response).toMatchObject({
      id: userId,
      status: UserStatus.INACTIVE,
    });
    expect(authSessionService.revokeUserSessions).toHaveBeenCalledWith(
      userId,
      'ACCOUNT_DELETED',
      'Tài khoản đã bị vô hiệu hóa',
      { clearDevices: true },
    );
  });

  it('throws NotFoundException and does not revoke sessions when user does not exist', async () => {
    const userModel = {
      findByIdAndUpdate: jest.fn().mockResolvedValue(null),
    };
    const authSessionService = {
      revokeUserSessions: jest.fn(),
    };
    const service = new UserService(
      userModel as never,
      authSessionService as never,
    );

    await expect(service.deleteMe('missing-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(authSessionService.revokeUserSessions).not.toHaveBeenCalled();
  });
});
