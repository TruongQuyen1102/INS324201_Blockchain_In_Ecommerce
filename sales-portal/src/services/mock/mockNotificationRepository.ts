import type { NotificationFilter, NotificationRecord } from '../../domain/communication.types';
import { ApiError } from '../apiClient';
import {
  isSalesAuthorizedNotification,
  projectAuthorizedNotificationDto,
} from '../communicationDtoMapper';
import type { NotificationRepository } from '../repositories/interfaces';
import { MOCK_SALES_USER_ID, readMockStore, writeMockStore } from './mockStore';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class MockNotificationRepository implements NotificationRepository {
  async listNotifications(filter: NotificationFilter = 'all'): Promise<NotificationRecord[]> {
    await delay(100);
    const store = readMockStore();

    return store.notifications
      .filter((item) => isSalesAuthorizedNotification(item, MOCK_SALES_USER_ID))
      .filter((item) => {
        if (filter === 'unread') return !item.isRead;
        if (filter === 'read') return item.isRead;
        return true;
      })
      .map((item) => projectAuthorizedNotificationDto(item));
  }

  async getNotificationById(notificationId: number): Promise<NotificationRecord> {
    await delay(80);
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      throw new ApiError('Invalid notification identifier.', 400, 'INVALID_NOTIFICATION_ID');
    }
    const store = readMockStore();
    const found = store.notifications.find((n) => n.notificationId === notificationId);
    if (!found) {
      throw new ApiError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
    }
    if (!isSalesAuthorizedNotification(found, MOCK_SALES_USER_ID)) {
      throw new ApiError(
        'Access to this notification is restricted.',
        403,
        'FORBIDDEN_NOTIFICATION',
      );
    }
    return projectAuthorizedNotificationDto(found);
  }

  async setReadStatus(notificationId: number, isRead: boolean): Promise<NotificationRecord> {
    await delay(100);
    const store = readMockStore();
    const index = store.notifications.findIndex((n) => n.notificationId === notificationId);
    if (index === -1) {
      throw new ApiError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
    }

    const existing = store.notifications[index];
    if (!isSalesAuthorizedNotification(existing, MOCK_SALES_USER_ID)) {
      throw new ApiError(
        'Access to this notification is restricted.',
        403,
        'FORBIDDEN_NOTIFICATION',
      );
    }

    const updated = { ...existing, isRead };
    store.notifications[index] = updated;
    writeMockStore(store);

    return projectAuthorizedNotificationDto(updated);
  }
}
