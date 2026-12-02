import type { Notification, NotificationRepository, PageQuery, PageResult } from '@/application';
import type { HttpClient } from '../http/http-client';

const NOTIFICATIONS_PATH = '/notification-service/api/v1/notifications';

export class HttpNotificationRepository implements NotificationRepository {
  constructor(private readonly http: HttpClient) {}

  getSince(after: string, afterId?: string): Promise<{ items: Notification[]; hasMore: boolean }> {
    return this.http.get(`${NOTIFICATIONS_PATH}/since`, { after, afterId });
  }

  async getNotificationPage(query: PageQuery): Promise<PageResult<Notification>> {
    const data = await this.http.get<Notification[] | PageResult<Notification>>(
      NOTIFICATIONS_PATH,
      { ...query, page: query.page + 1 },
    );
    const fallbackTotal = Array.isArray(data)
      ? query.page * query.size + data.length + (data.length === query.size ? 1 : 0)
      : 0;
    return Array.isArray(data)
      ? {
          result: data,
          meta: {
            page: query.page,
            pageSize: query.size,
            pages: Math.ceil(fallbackTotal / query.size),
            total: fallbackTotal,
          },
        }
      : { ...data, result: data.result ?? [], meta: { ...data.meta, page: query.page } };
  }

  async getNotifications(query: PageQuery): Promise<Notification[]> {
    const response = await this.http.get<Notification[] | { result: Notification[] }>(
      NOTIFICATIONS_PATH,
      { ...query, page: query.page + 1 },
    );
    return Array.isArray(response) ? response : (response.result ?? []);
  }

  getUnreadCount(): Promise<number> {
    return this.http.get<number>(`${NOTIFICATIONS_PATH}/unread-count`);
  }

  markAsRead(notificationId: string): Promise<Notification> {
    return this.http.put<Notification>(`${NOTIFICATIONS_PATH}/${notificationId}/read`, {});
  }

  markAllAsRead(): Promise<void> {
    return this.http.put<void>(`${NOTIFICATIONS_PATH}/read-all`, {});
  }

  deleteNotification(notificationId: string): Promise<void> {
    return this.http.delete<void>(`${NOTIFICATIONS_PATH}/${notificationId}`);
  }
}
