import { BadRequestException, ConflictException } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
import type { CoupleService } from '../couples/couple.service';
import type { NotificationService } from '../notifications/notification_service';
import type { DiscoveryGateway } from './discovery.gateway';
import { DiscoveryService } from './discovery.service';
import { MatchStatus } from './schemas/match.schema';
import { SwipeAction } from './schemas/swipe.schema';
import type { AiMatchmakerService } from './services/ai-matchmaker.service';

describe('DiscoveryService', () => {
  const userAId = new Types.ObjectId().toString();
  const userBId = new Types.ObjectId().toString();

  const makeLeanQuery = <T>(value: T) => ({
    select: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    lean: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(value),
  });

  const makeSessionQuery = <T>(value: T) => ({
    session: jest.fn().mockResolvedValue(value),
  });

  const makeService = () => {
    const profileModel = {
      findOne: jest.fn(),
      find: jest.fn(),
      findOneAndUpdate: jest.fn(),
      updateMany: jest.fn().mockReturnValue(makeSessionQuery({})),
    };
    const swipeModel = {
      find: jest.fn(),
      findOne: jest.fn(),
      findOneAndUpdate: jest.fn(),
    };
    const matchModel = {
      findOne: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateOne: jest.fn().mockReturnValue(makeSessionQuery({})),
      updateMany: jest.fn().mockReturnValue(makeSessionQuery({})),
    };
    const matchMessageModel = {
      find: jest.fn(),
      create: jest.fn(),
    };
    const userModel = {
      findById: jest.fn(),
      find: jest.fn(),
    };
    const coupleModel = {
      findOne: jest.fn(),
      find: jest.fn(),
    };
    const deviceModel = {
      findOne: jest.fn().mockResolvedValue(null),
    };
    const mockSession = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn().mockResolvedValue(undefined),
      abortTransaction: jest.fn().mockResolvedValue(undefined),
      endSession: jest.fn().mockResolvedValue(undefined),
    };
    const connection = {
      startSession: jest.fn().mockResolvedValue(mockSession),
    } as unknown as Connection;

    const aiMatchmaker = {
      generateVibePersona: jest.fn(),
      scoreCandidates: jest
        .fn()
        .mockResolvedValue(
          new Map([[userBId, { score: 89, reason: 'Rất hợp gu!' }]]),
        ),
      generateIcebreakers: jest
        .fn()
        .mockResolvedValue(['Chào bạn!', 'Hôm nay thế nào?', 'Cà phê nhé?']),
    } as unknown as AiMatchmakerService;

    const sendNotificationMock = jest.fn().mockResolvedValue(undefined);
    const notificationService = {
      sendNotification: sendNotificationMock,
    } as unknown as NotificationService;

    const activateCoupleMock = jest.fn().mockResolvedValue({
      _id: new Types.ObjectId(),
    });
    const coupleService = {
      activateCouplePairInSession: activateCoupleMock,
    } as unknown as CoupleService;

    const emitToUsersMock = jest.fn();
    const emitToMatchMock = jest.fn();
    const discoveryGateway = {
      emitToUsers: emitToUsersMock,
      emitToMatch: emitToMatchMock,
    } as unknown as DiscoveryGateway;

    const service = new DiscoveryService(
      profileModel as never,
      swipeModel as never,
      matchModel as never,
      matchMessageModel as never,
      userModel as never,
      coupleModel as never,
      deviceModel as never,
      connection,
      aiMatchmaker,
      notificationService,
      coupleService,
      discoveryGateway,
    );

    return {
      service,
      profileModel,
      swipeModel,
      matchModel,
      matchMessageModel,
      userModel,
      coupleModel,
      deviceModel,
      mockSession,
      sendNotificationMock,
      activateCoupleMock,
      emitToUsersMock,
      emitToMatchMock,
    };
  };

  it('rejects self-swipe with BadRequestException', async () => {
    const { service } = makeService();
    await expect(
      service.swipe(userAId, {
        targetUserId: userAId,
        action: SwipeAction.LIKE,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks getFeed when user is already in an active couple', async () => {
    const { service, profileModel, userModel, coupleModel } = makeService();
    profileModel.findOne.mockReturnValue(makeLeanQuery({ userId: userAId }));
    userModel.findById.mockReturnValue(makeLeanQuery({ name: 'An' }));
    coupleModel.findOne.mockReturnValue(
      makeLeanQuery({ _id: new Types.ObjectId() }),
    );

    await expect(service.getFeed(userAId)).rejects.toThrow(ConflictException);
  });

  it('creates a Match and sends FCM push on mutual LIKE', async () => {
    const {
      service,
      profileModel,
      swipeModel,
      matchModel,
      userModel,
      deviceModel,
      sendNotificationMock,
    } = makeService();

    swipeModel.findOneAndUpdate.mockResolvedValue({});
    swipeModel.findOne.mockReturnValue(
      makeLeanQuery({ action: SwipeAction.LIKE }),
    );
    matchModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    profileModel.findOne
      .mockReturnValueOnce(makeLeanQuery({ interests: ['Cà phê'], photos: [] }))
      .mockReturnValueOnce(
        makeLeanQuery({ interests: ['Cà phê'], photos: [] }),
      );
    userModel.findById
      .mockReturnValueOnce(makeLeanQuery({ name: 'An', avatar: '' }))
      .mockReturnValueOnce(makeLeanQuery({ name: 'Minh', avatar: '' }));

    const createdMatchId = new Types.ObjectId();
    matchModel.create.mockResolvedValue({
      _id: createdMatchId,
      compatibilityScore: 89,
      compatibilityReason: 'Rất hợp gu!',
      aiIcebreakers: ['Chào bạn!'],
    });
    deviceModel.findOne.mockResolvedValue({ token: 'fcm-token-b' });

    const result = await service.swipe(userAId, {
      targetUserId: userBId,
      action: SwipeAction.LIKE,
    });

    expect(result.matched).toBe(true);
    expect(result.match?.id).toBe(createdMatchId.toString());
    expect(result.match?.compatibilityScore).toBe(89);
    expect(matchModel.create).toHaveBeenCalledTimes(1);
    expect(sendNotificationMock).toHaveBeenCalledWith(
      'fcm-token-b',
      'Hai bạn đã hợp gu! ✨',
      expect.stringContaining('An'),
    );
  });

  it('upgrades Match to official Couple in a transaction when second user confirms', async () => {
    const {
      service,
      matchModel,
      profileModel,
      userModel,
      mockSession,
      activateCoupleMock,
      emitToUsersMock,
    } = makeService();

    const matchId = new Types.ObjectId();
    const userAObj = new Types.ObjectId(userAId);
    const userBObj = new Types.ObjectId(userBId);

    matchModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({
        _id: matchId,
        users: [userAObj, userBObj],
        status: MatchStatus.ACTIVE,
        coupleRequestBy: userAObj, // User A already requested
      }),
    });
    userModel.findById.mockReturnValue(makeLeanQuery({ name: 'Minh' }));

    const result = await service.requestOfficialCouple(
      userBId,
      matchId.toString(),
    );

    expect(result.upgraded).toBe(true);
    expect(result.coupleId).toBeTruthy();
    expect(activateCoupleMock).toHaveBeenCalledTimes(1);
    expect(matchModel.updateOne).toHaveBeenCalledTimes(1);
    expect(matchModel.updateMany).toHaveBeenCalledTimes(1);
    expect(profileModel.updateMany).toHaveBeenCalledTimes(1);
    expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
    expect(emitToUsersMock).toHaveBeenCalledWith(
      [userBId, userAId],
      'match:couple_upgraded',
      expect.objectContaining({ matchId: matchId.toString() }),
    );
  });
});
