import { Inject, Injectable } from '@nestjs/common';
import type { App } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { FIREBASE_APP } from '../../config/firebase.config';

@Injectable()
export class NotificationService {
  constructor(@Inject(FIREBASE_APP) private readonly firebaseApp: App) {}

  async sendNotification(
    token: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ) {
    const messaging = getMessaging(this.firebaseApp);
    const response = await messaging.send({
      token: token,
      notification: {
        title: title,
        body: body,
      },
      data,
      android: {
        priority: 'high',
      },
      apns: {
        headers: {
          'apns-priority': '10',
        },
        payload: {
          aps: {
            sound: 'default',
          },
        },
      },
    });
    return response;
  }

  /**
   * High-priority data-only FCM message (no top-level `notification` block) so Android/iOS
   * always invokes the app's background handler even when the screen is locked or app is killed
   * (used for CallKit incoming calls and local E2EE message decryption).
   */
  async sendDataMessage(
    token: string,
    data: Record<string, string>,
    ttlMs = 45_000,
  ) {
    const messaging = getMessaging(this.firebaseApp);
    return messaging.send({
      token,
      data,
      android: {
        priority: 'high',
        ttl: ttlMs,
      },
      apns: {
        headers: {
          'apns-priority': '10',
        },
        payload: {
          aps: {
            'content-available': 1,
          },
        },
      },
    });
  }
}
