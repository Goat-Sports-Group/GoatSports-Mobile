import type { Notification, NotificationRealtime } from '@/application';
import { environment } from '../config/environment';
import { Platform } from 'react-native';
import { NativeSessionCookieStore } from '../http/native-session-cookie-store';
import type { HttpClient } from '../http/http-client';

interface StompFrame {
  command: string;
  headers: Record<string, string>;
  body: string;
}

function parseFrame(data: string): StompFrame | null {
  const content = data.replace(/\r/g, '').split('\0')[0];
  const lines = content.split('\n');
  const command = lines[0]?.trim();
  if (!command) return null;
  const headers: Record<string, string> = {};
  let index = 1;
  while (index < lines.length && lines[index].trim()) {
    const separator = lines[index].indexOf(':');
    if (separator >= 0)
      headers[lines[index].slice(0, separator).trim()] = lines[index].slice(separator + 1).trim();
    index += 1;
  }
  return { command, headers, body: lines.slice(index + 1).join('\n') };
}

function createFrame(command: string, headers: Record<string, string> = {}, body = ''): string {
  const headerText = Object.entries(headers)
    .map(([key, value]) => `${key}:${value}`)
    .join('\n');
  return `${command}\n${headerText}\n\n${body}\0`;
}

export class StompNotificationStream implements NotificationRealtime {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private shouldReconnect = false;
  private connected = false;
  private destination = '/topic/admin/notifications';
  private userId?: string;
  private admin = true;
  private generation = 0;
  private connecting = false;
  private readonly listeners = new Set<(notification: Notification) => void>();
  private readonly receivedIds = new Set<string>();
  private readonly connectedListeners = new Set<() => void>();
  private readonly revokedListeners = new Set<(reason: string) => void>();

  constructor(private readonly http: HttpClient) {}

  connect(userId = this.userId, admin = this.admin): void {
    this.shouldReconnect = true;
    this.userId = userId;
    this.admin = admin;
    this.destination = admin ? '/topic/admin/notifications' : `/topic/user/notifications/${userId}`;
    if (this.socket || this.connecting) return;
    this.connecting = true;
    const generation = this.generation;
    void this.open(generation).finally(() => {
      if (generation === this.generation) this.connecting = false;
    });
  }

  private async open(generation: number): Promise<void> {
    const url = `${environment.apiUrl.replace(/^http/, 'ws')}/notification-service/ws`;
    try {
      await this.http.get('/auth-service/api/v1/auth/me');
      const cookies = await new NativeSessionCookieStore().getRequestHeader();
      if (!this.shouldReconnect || generation !== this.generation) return;
      const NativeSocket = WebSocket as unknown as new (
        url: string,
        protocols: string[],
        options: { headers: Record<string, string> },
      ) => WebSocket;
      const socket =
        Platform.OS === 'web'
          ? new WebSocket(url)
          : new NativeSocket(url, [], {
              headers: cookies ? { Cookie: cookies } : {},
            });
      this.socket = socket;
      let buffer = '';
      socket.onopen = () => {
        socket.send(
          createFrame('CONNECT', {
            'accept-version': '1.1,1.2',
            'heart-beat': '10000,10000',
          }),
        );
      };
      socket.onmessage = (event) => {
        if (this.socket !== socket || typeof event.data !== 'string') return;
        buffer += event.data;
        while (buffer.includes('\0')) {
          const end = buffer.indexOf('\0');
          const complete = buffer.slice(0, end).replace(/^[\r\n]+/, '');
          buffer = buffer.slice(end + 1);
          this.handleMessage(complete);
        }
        if (!buffer.trim()) buffer = '';
      };
      socket.onclose = () => {
        if (this.socket === socket) this.handleDisconnect();
      };
      socket.onerror = () => socket.close();
    } catch {
      if (generation === this.generation) this.handleDisconnect();
    }
  }

  disconnect(): void {
    this.shouldReconnect = false;
    this.generation += 1;
    this.connecting = false;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.stopHeartbeat();
    const socket = this.socket;
    this.socket = null;
    if (socket) {
      if (this.connected)
        socket.send(createFrame('UNSUBSCRIBE', { id: 'sub-admin-notifications' }));
      socket.close();
    }
    this.connected = false;
    this.receivedIds.clear();
  }

  subscribe(listener: (notification: Notification) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onConnected(listener: () => void): () => void {
    this.connectedListeners.add(listener);
    return () => this.connectedListeners.delete(listener);
  }

  onSessionRevoked(listener: (reason: string) => void): () => void {
    this.revokedListeners.add(listener);
    return () => this.revokedListeners.delete(listener);
  }

  private handleMessage(data: string): void {
    if (data === '\n' || data === '\r\n') return;
    const frame = parseFrame(data);
    if (!frame) return;
    if (frame.command === 'CONNECTED') {
      this.connected = true;
      this.socket?.send(
        createFrame('SUBSCRIBE', {
          id: 'sub-admin-notifications',
          destination: this.destination,
        }),
      );
      if (this.userId)
        this.socket?.send(
          createFrame('SUBSCRIBE', {
            id: 'sub-user-session',
            destination: `/topic/user/session/${this.userId}`,
          }),
        );
      this.startHeartbeat();
      this.connectedListeners.forEach((listener) => listener());
      return;
    }
    if (frame.command === 'ERROR') {
      this.socket?.close();
      return;
    }
    if (
      frame.command === 'MESSAGE' &&
      this.userId &&
      frame.headers.destination === `/topic/user/session/${this.userId}`
    ) {
      try {
        const event = JSON.parse(frame.body);
        if (event.type === 'SESSION_REVOKED' && typeof event.reason === 'string')
          this.revokedListeners.forEach((listener) => listener(event.reason));
      } catch {
        /* Ignore malformed session events. */
      }
      return;
    }
    if (frame.command !== 'MESSAGE' || frame.headers.destination !== this.destination) return;
    try {
      const notification = JSON.parse(frame.body) as Notification;
      if (!notification?.notificationId) return;
      if (this.receivedIds.has(notification.notificationId)) return;
      this.receivedIds.add(notification.notificationId);
      if (this.receivedIds.size > 200) {
        const oldest = this.receivedIds.values().next().value;
        if (oldest) this.receivedIds.delete(oldest);
      }
      this.listeners.forEach((listener) => listener(notification));
    } catch {
      // Ignore malformed server frames and keep the realtime connection alive.
    }
  }

  private handleDisconnect(): void {
    this.socket = null;
    this.connected = false;
    this.stopHeartbeat();
    if (!this.shouldReconnect || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 5000);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) this.socket.send('\n');
    }, 10000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
  }
}
