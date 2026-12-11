jest.mock('../notifications/notification_service', () => ({
  NotificationService: jest.fn(),
}));

import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ChatService } from './chat.service';

describe('ChatService.sendMessage (LSV2-9)', () => {
  const buildService = (overrides?: {
    couple?: unknown;
    fcmShouldFail?: boolean;
    e2eeKeys?: { senderKeyVersion?: number; recipientKeyVersion?: number };
  }) => {
    const senderId = new Types.ObjectId();
    const partnerId = new Types.ObjectId();
    const coupleId = new Types.ObjectId();
    const conversationId = new Types.ObjectId();
    const messageId = new Types.ObjectId();

    const saveMock = jest.fn().mockResolvedValue(undefined);
    const MessageModelMock = jest
      .fn()
      .mockImplementation((payload: Record<string, unknown>) => ({
        ...payload,
        _id: messageId,
        save: saveMock,
        toObject: () => ({ ...payload, _id: messageId }),
      }));

    const coupleModel = {
      findOne: jest.fn().mockResolvedValue(
        overrides && 'couple' in overrides
          ? overrides.couple
          : {
              _id: coupleId,
              user_1: senderId,
              user_2: partnerId,
            },
      ),
    };
    const conversationModel = {
      findOne: jest.fn().mockResolvedValue({ _id: conversationId }),
      create: jest.fn(),
    };
    const messageAttachmentModel = { insertMany: jest.fn() };
    const deviceModel = {
      findOne: jest.fn().mockResolvedValue({ token: 'partner-fcm-token' }),
    };
    const userModel = {
      findById: jest.fn().mockImplementation((id: Types.ObjectId) => {
        if (id.equals(senderId)) {
          return Promise.resolve({ _id: senderId, name: 'Minh Anh' });
        }
        return Promise.resolve({ _id: partnerId, name: 'Tuấn Khang' });
      }),
    };
    const chatGateway = {
      sendMessageToConversation: jest.fn(),
    };
    const notificationService = {
      sendNotification: overrides?.fcmShouldFail
        ? jest.fn().mockRejectedValue(new Error('FCM unavailable'))
        : jest.fn().mockResolvedValue('msg-id'),
      sendDataMessage: overrides?.fcmShouldFail
        ? jest.fn().mockRejectedValue(new Error('FCM unavailable'))
        : jest.fn().mockResolvedValue('data-msg-id'),
    };
    const e2eeService = {
      getPairKeyVersions: jest
        .fn()
        .mockResolvedValue(
          overrides?.e2eeKeys ?? {},
        ),
    };

    const service = new ChatService(
      {} as never,
      coupleModel as never,
      conversationModel as never,
      MessageModelMock as never,
      messageAttachmentModel as never,
      userModel as never,
      deviceModel as never,
      notificationService as never,
      chatGateway as never,
      e2eeService as never,
    );

    return {
      service,
      senderId: senderId.toString(),
      partnerId,
      userModel,
      chatGateway,
      notificationService,
    };
  };

  it('throws NotFoundException when sender has no active couple', async () => {
    const { service, senderId } = buildService({ couple: null });

    await expect(
      service.sendMessage(senderId, { message: 'Hello' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('uses sender name (not partner name) in FCM notification', async () => {
    const { service, senderId, notificationService } = buildService();

    await service.sendMessage(senderId, { message: 'Chào em' });

    expect(notificationService.sendNotification).toHaveBeenCalledWith(
      'partner-fcm-token',
      'LoveSync',
      'Minh Anh vừa gửi tin nhắn cho bạn',
    );
  });

  it('does not throw 500 when FCM sendNotification fails after saving message', async () => {
    const { service, senderId, chatGateway, notificationService } =
      buildService({ fcmShouldFail: true });

    const result = await service.sendMessage(senderId, { message: 'Alo' });

    expect(result).toBeDefined();
    expect(chatGateway.sendMessageToConversation).toHaveBeenCalledTimes(1);
    expect(notificationService.sendNotification).toHaveBeenCalledTimes(1);
  });

  it('sends high-priority data-only FCM payload with encryptionJson for E2EE messages', async () => {
    const { service, senderId, notificationService } = buildService({
      e2eeKeys: { senderKeyVersion: 1, recipientKeyVersion: 1 },
    });
    const encryption = {
      version: 1,
      algorithm: 'RSA-OAEP-256+AES-256-GCM',
      ciphertext: 'Y2lwaGVydGV4dA==',
      iv: Buffer.alloc(12, 2).toString('base64'),
      authTag: Buffer.alloc(16, 1).toString('base64'),
      senderEncryptedKey: Buffer.alloc(256, 3).toString('base64'),
      recipientEncryptedKey: Buffer.alloc(256, 4).toString('base64'),
      senderKeyVersion: 1,
      recipientKeyVersion: 1,
    };

    await service.sendMessage(senderId, { encryption });

    expect(notificationService.sendDataMessage).toHaveBeenCalledWith(
      'partner-fcm-token',
      expect.objectContaining({
        type: 'e2ee_chat_message',
        senderName: 'Minh Anh',
        encryptionJson: JSON.stringify(encryption),
      }),
      86_400_000,
    );
  });
});
