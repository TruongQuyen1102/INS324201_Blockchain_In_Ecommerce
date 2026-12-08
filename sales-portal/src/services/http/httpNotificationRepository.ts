import type { NotificationFilter, NotificationRecord } from '../../domain/communication.types';
import { apiRequest } from '../apiClient';
import { projectAuthorizedNotificationDto } from '../communicationDtoMapper';
import type { NotificationRepository } from '../repositories/interfaces';

/**
 * Future HTTP boundary for /sales/notifications endpoints.
 * Inactive while VITE_DATA_MODE=mock.
 */
export class HttpNotificationRepository implements NotificationRepository {
  async listNotifications(filter: NotificationFilter = 'all'): Promise<NotificationRecord[]> {
    const query = filter !== 'all' ? `?filter=${encodeURIComponent(filter)}` : '';
    const data = await apiRequest<unknown[]>(`/sales/notifications${query}`);
    return data.map((item) => projectAuthorizedNotificationDto(item));
  }

  async getNotificationById(notificationId: number): Promise<NotificationRecord> {
    const data = await apiRequest<unknown>(`/sales/notifications/${notificationId}`);
    return projectAuthorizedNotificationDto(data);
  }

  async setReadStatus(notificationId: number, isRead: boolean): Promise<NotificationRecord> {
    const data = await apiRequest<unknown>(`/sales/notifications/${notificationId}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead }),
    });
    return projectAuthorizedNotificationDto(data);
  }
}
