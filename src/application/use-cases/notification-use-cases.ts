import { NotificationStatus } from '@/domain';
import type { Notification } from '@/domain';
import type { NotificationRealtime, NotificationRepository } from '../ports';

export class NotificationUseCases {
  private generation = 0;
  private activeUser?: string;
  private cursor: { after: string; afterId?: string } | null = null;
  private catchingUp = false;
  private cleanups: (() => void)[] = [];
  private seen = new Set<string>();
  private listeners = new Set<(notification: Notification, replayed?: boolean) => void>();
  private syncListeners = new Set<() => void>();
  constructor(
    private readonly repository: NotificationRepository,
    private readonly realtime: NotificationRealtime,
  ) {}

  getNotificationPage(page = 0, unreadOnly = false) {
    return this.repository.getNotificationPage({
      page,
      size: 20,
      filter: unreadOnly ? "status : 'UNREAD'" : undefined,
    });
  }

  connectRealtime(userId?: string, admin?: boolean): void {
    if (this.activeUser === userId && this.cleanups.length) return;
    this.disconnectRealtime();
    this.activeUser = userId;
    this.cleanups = [
      this.realtime.subscribe((notification) => this.deliver(notification, false)),
      this.realtime.onConnected(() => {
        void this.catchUp();
      }),
    ];
    this.realtime.connect(userId, admin);
    void this.catchUp();
  }

  disconnectRealtime(): void {
    ++this.generation;
    this.cleanups.forEach((cleanup) => cleanup());
    this.cleanups = [];
    this.activeUser = undefined;
    this.cursor = null;
    this.catchingUp = false;
    this.seen.clear();
    this.realtime.disconnect();
  }

  subscribe(listener: (notification: Notification, replayed?: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onSessionRevoked(listener: (reason: string) => void) {
    return this.realtime.onSessionRevoked(listener);
  }
  onSync(listener: () => void) {
    this.syncListeners.add(listener);
    return () => {
      this.syncListeners.delete(listener);
    };
  }

  private deliver(notification: Notification, replayed: boolean) {
    if (this.seen.has(notification.notificationId)) return;
    this.seen.add(notification.notificationId);
    if (this.seen.size > 2000) this.seen.delete(this.seen.values().next().value!);
    this.listeners.forEach((listener) => listener(notification, replayed));
  }

  async catchUp(): Promise<void> {
    if (this.catchingUp || !this.activeUser) return;
    const generation = this.generation;
    this.catchingUp = true;
    try {
      if (!this.cursor) {
        const items = await this.repository.getNotifications({ page: 0, size: 20 });
        if (generation !== this.generation) return;
        items.forEach((item) => this.seen.add(item.notificationId));
        const newest = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
        this.cursor = { after: newest?.createdAt ?? '1970-01-01T00:00:00' };
      }
      let cursor = this.cursor;
      while (generation === this.generation) {
        const page = await this.repository.getSince(cursor.after, cursor.afterId);
        if (generation !== this.generation) return;
        page.items.forEach((item) => this.deliver(item, true));
        const last = page.items.at(-1);
        if (!last) break;
        const next = { after: last.createdAt, afterId: last.notificationId };
        if (next.after === cursor.after && next.afterId === cursor.afterId) break;
        this.cursor = cursor = next;
        if (!page.hasMore) break;
      }
      if (generation === this.generation) this.syncListeners.forEach((listener) => listener());
    } catch {
      /* Retry from the last completed page on reconnect or app resume. */
    } finally {
      if (generation === this.generation) this.catchingUp = false;
    }
  }

  async getNotifications(page = 0, size = 20): Promise<Notification[]> {
    const items = await this.repository.getNotifications({ page, size });
    return [...items].sort(
      (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt),
    );
  }

  getUnreadCount(): Promise<number> {
    return this.repository.getUnreadCount();
  }

  markAsRead(notification: Notification): Promise<Notification> {
    if (notification.status === NotificationStatus.READ) return Promise.resolve(notification);
    return this.repository.markAsRead(notification.notificationId);
  }

  markAllAsRead(): Promise<void> {
    return this.repository.markAllAsRead();
  }

  deleteNotification(notificationId: string): Promise<void> {
    return this.repository.deleteNotification(notificationId);
  }
}
