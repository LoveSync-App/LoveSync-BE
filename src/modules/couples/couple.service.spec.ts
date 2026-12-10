jest.mock('../notifications/notification_service', () => ({
  NotificationService: jest.fn(),
}));

import { BadRequestException, ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { InvitationStatus } from './enum/invitation-status.enum';
import { CoupleService } from './couple.service';

describe('CoupleService (LSV2-11)', () => {
  const createService = (mocks: {
    invitationModel?: Record<string, unknown>;
    coupleModel?: Record<string, unknown>;
    connection?: Record<string, unknown>;
  }) => {
    return new CoupleService(
      {} as never,
      (mocks.coupleModel ?? {}) as never,
      {} as never,
      (mocks.invitationModel ?? {}) as never,
      {} as never,
      {} as never,
      (mocks.connection ?? {}) as never,
      {} as never,
    );
  };

  it('rejects rejectInvitation when invitation is not PENDING', async () => {
    const userId = new Types.ObjectId().toString();
    const invitationModel = {
      findById: jest.fn().mockResolvedValue({
        receiver: new Types.ObjectId(userId),
        status: InvitationStatus.ACCEPTED,
        save: jest.fn(),
      }),
    };
    const service = createService({ invitationModel });

    await expect(
      service.rejectInvitation(new Types.ObjectId().toString(), userId),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('persists REJECTED outside aborted transaction when user is already in an active couple', async () => {
    const invitationId = new Types.ObjectId();
    const senderId = new Types.ObjectId();
    const receiverId = new Types.ObjectId();

    let inTx = true;
    const session = {
      startTransaction: jest.fn(),
      inTransaction: jest.fn(() => inTx),
      abortTransaction: jest.fn().mockImplementation(async () => {
        inTx = false;
      }),
      commitTransaction: jest.fn(),
      endSession: jest.fn(),
    };
    const invitationModel = {
      findById: jest.fn().mockReturnValue({
        session: jest.fn().mockResolvedValue({
          _id: invitationId,
          sender: senderId,
          receiver: receiverId,
          status: InvitationStatus.PENDING,
        }),
      }),
      updateOne: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
    };
    const coupleModel = {
      findOne: jest.fn().mockReturnValue({
        session: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
      }),
    };
    const connection = {
      startSession: jest.fn().mockResolvedValue(session),
    };

    const service = createService({ invitationModel, coupleModel, connection });

    await expect(
      service.acceptInvitation(invitationId.toString(), receiverId.toString()),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(session.abortTransaction).toHaveBeenCalledTimes(1);
    expect(invitationModel.updateOne).toHaveBeenCalledWith(
      { _id: invitationId, status: InvitationStatus.PENDING },
      { $set: { status: InvitationStatus.REJECTED } },
    );
  });

  it('populates phone field in getMyCouple', async () => {
    const userId = new Types.ObjectId();
    const partnerId = new Types.ObjectId();
    const coupleId = new Types.ObjectId();

    const populateMock = jest.fn();
    const queryChain = {
      populate: populateMock,
    };
    populateMock
      .mockReturnValueOnce(queryChain)
      .mockResolvedValueOnce({
        _id: coupleId,
        user_1: {
          _id: userId,
          name: 'A',
          email: 'a@test.com',
          phone: '0901111111',
          avatar: 'a.png',
        },
        user_2: {
          _id: partnerId,
          name: 'B',
          email: 'b@test.com',
          phone: '0902222222',
          avatar: 'b.png',
        },
      });

    const coupleModel = {
      findOne: jest.fn().mockReturnValue(queryChain),
    };
    const service = createService({ coupleModel });
    const result = (await service.getMyCouple(userId.toString())) as Record<
      string,
      unknown
    >;

    expect(populateMock).toHaveBeenNthCalledWith(
      1,
      'user_1',
      'name email phone avatar',
    );
    expect(populateMock).toHaveBeenNthCalledWith(
      2,
      'user_2',
      'name email phone avatar',
    );
    expect(result.userPhone).toBe('0901111111');
    expect(result.partnerPhone).toBe('0902222222');
  });
});
