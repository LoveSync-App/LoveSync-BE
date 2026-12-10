import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron } from '@nestjs/schedule';
import { Model } from 'mongoose';
import { CoupleStatus } from '../couples/enum/couple-status.enum';
import { Couple, CoupleDocument } from '../couples/schemas/couple.schema';
import { Device, DeviceDocument } from '../device/schema/device.schema';
import { NotificationService } from '../notifications/notification_service';
import { getNextReminderSchedule } from './calendar-date.util';
import { CalendarEventType } from './enum/calendar-event-type.enum';
import {
  CalendarEvent,
  CalendarEventDocument,
} from './schemas/calendar-event.schema';

@Injectable()
export class CalendarReminderService {
  private readonly logger = new Logger(CalendarReminderService.name);

  public constructor(
    @InjectModel(CalendarEvent.name)
    private readonly eventModel: Model<CalendarEventDocument>,
    @InjectModel(Couple.name)
    private readonly coupleModel: Model<CoupleDocument>,
    @InjectModel(Device.name)
    private readonly deviceModel: Model<DeviceDocument>,
    private readonly notificationService: NotificationService,
  ) {}

  @Cron('0 * * * * *', {
    name: 'calendar-reminders',
    waitForCompletion: true,
  })
  async processDueReminders() {
    const now = new Date();
    const staleClaimBefore = new Date(now.getTime() - 5 * 60 * 1000);
    const dueEvents = await this.eventModel
      .find({
        reminderEnabled: true,
        nextReminderAt: { $lte: now },
        $or: [
          { reminderClaimedAt: { $exists: false } },
          { reminderClaimedAt: { $lte: staleClaimBefore } },
        ],
      })
      .sort({ nextReminderAt: 1 })
      .limit(100);

    for (const event of dueEvents) {
      await this.processEvent(event).catch((error: unknown) => {
        const message =
          error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(
          `Calendar reminder ${event._id.toString()} failed: ${message}`,
        );
      });
    }
  }

  private async processEvent(dueEvent: CalendarEventDocument) {
    const claimedAt = new Date();
    const event = await this.eventModel.findOneAndUpdate(
      {
        _id: dueEvent._id,
        nextReminderAt: dueEvent.nextReminderAt,
        $or: [
          { reminderClaimedAt: { $exists: false } },
          {
            reminderClaimedAt: {
              $lte: new Date(claimedAt.getTime() - 5 * 60 * 1000),
            },
          },
        ],
      },
      { $set: { reminderClaimedAt: claimedAt } },
      { returnDocument: 'after' },
    );
    if (!event) {
      return;
    }

    const occurrenceAt = event.nextOccurrenceAt ?? event.startsAt;
    try {
      const couple = await this.coupleModel.findOne({
        _id: event.couple,
        status: CoupleStatus.ACTIVE,
      });
      if (!couple) {
        await this.clearReminder(event);
        return;
      }

      const devices = await this.deviceModel.find({
        user: { $in: [couple.user_1, couple.user_2] },
        token: { $exists: true, $ne: '' },
      });
      const results = await Promise.allSettled(
        devices.map((device) =>
          this.notificationService.sendNotification(
            device.token,
            event.type === CalendarEventType.APPOINTMENT
              ? 'Nhắc lịch hẹn'
              : 'Nhắc ngày quan trọng',
            this.createNotificationBody(event, occurrenceAt),
            {
              type: 'calendar_reminder',
              eventId: event._id.toString(),
              eventType: event.type,
              occurrenceAt: occurrenceAt.toISOString(),
            },
          ),
        ),
      );

      const staleDeviceIds = results.flatMap((result, index) => {
        if (result.status !== 'rejected') {
          return [];
        }
        return this.isUnregisteredTokenError(result.reason)
          ? [devices[index]._id]
          : [];
      });
      if (staleDeviceIds.length > 0) {
        await this.deviceModel.deleteMany({ _id: { $in: staleDeviceIds } });
        this.logger.warn(
          `Removed ${staleDeviceIds.length} stale FCM device token(s) during calendar reminder delivery`,
        );
      }

      if (
        results.length > 0 &&
        results.every((result) => result.status === 'rejected')
      ) {
        if (staleDeviceIds.length === results.length) {
          // Toàn bộ token đều đã chết và đã được dọn sạch -> không retry vô hạn.
          await this.completeReminder(event, occurrenceAt);
          return;
        }
        throw new Error('All calendar notifications failed');
      }
      await this.completeReminder(event, occurrenceAt);
    } catch (error) {
      const nextRetryCount = (event.reminderRetryCount ?? 0) + 1;
      const nextRetryAt = new Date(Date.now() + 5 * 60 * 1000);
      const maxRetries = 3;

      if (nextRetryCount >= maxRetries || nextRetryAt > occurrenceAt) {
        this.logger.warn(
          `Stopping calendar reminder retries for event ${event._id.toString()} after ${nextRetryCount} attempt(s)`,
        );
        await this.completeReminder(event, occurrenceAt);
        return;
      }

      await this.eventModel.updateOne(
        { _id: event._id, reminderClaimedAt: claimedAt },
        {
          $set: {
            nextReminderAt: nextRetryAt,
            reminderRetryCount: nextRetryCount,
          },
          $unset: { reminderClaimedAt: 1 },
        },
      );
      throw error;
    }
  }

  private async completeReminder(
    event: CalendarEventDocument,
    occurrenceAt: Date,
  ) {
    const nextSchedule = getNextReminderSchedule(
      event.startsAt,
      event.recurrence,
      event.reminderMinutesBefore,
      new Date(),
      occurrenceAt,
    );
    const set: Record<string, unknown> = {
      lastReminderOccurrenceAt: occurrenceAt,
      lastReminderSentAt: new Date(),
    };
    if (nextSchedule) {
      set.nextReminderAt = nextSchedule.reminderAt;
      set.nextOccurrenceAt = nextSchedule.occurrenceAt;
    }
    await this.eventModel.updateOne(
      { _id: event._id },
      {
        $set: set,
        $unset: {
          reminderClaimedAt: 1,
          reminderRetryCount: 1,
          ...(!nextSchedule ? { nextReminderAt: 1, nextOccurrenceAt: 1 } : {}),
        },
      },
    );
  }

  private async clearReminder(event: CalendarEventDocument) {
    await this.eventModel.updateOne(
      { _id: event._id },
      {
        $set: { reminderEnabled: false },
        $unset: {
          nextReminderAt: 1,
          nextOccurrenceAt: 1,
          reminderClaimedAt: 1,
        },
      },
    );
  }

  private createNotificationBody(
    event: CalendarEventDocument,
    occurrenceAt: Date,
  ) {
    const formatted = new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(occurrenceAt);
    return `${event.title} sẽ diễn ra lúc ${formatted}`;
  }

  private isUnregisteredTokenError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }
    const err = error as {
      code?: unknown;
      errorInfo?: { code?: unknown };
      message?: unknown;
    };
    const rawCode = err.code ?? err.errorInfo?.code;
    const code = typeof rawCode === 'string' ? rawCode : '';
    if (
      code === 'messaging/registration-token-not-registered' ||
      code === 'messaging/invalid-registration-token'
    ) {
      return true;
    }
    const message = typeof err.message === 'string' ? err.message : '';
    return message.includes('registration-token-not-registered');
  }
}
