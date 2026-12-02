import type { ChatEvent, ChatMessage, ChatRealtime } from '@/application';
import { Platform } from 'react-native';
import { NativeSessionCookieStore } from '../http/native-session-cookie-store';
import type { HttpClient } from '../http/http-client';
import { environment } from '../config/environment';
function frame(command: string, headers: Record<string, string> = {}, body = '') {
  return `${command}\n${Object.entries(headers)
    .map(([key, value]) => `${key}:${value}`)
    .join('\n')}\n\n${body}\0`;
}
export class StompChatStream implements ChatRealtime {
  private socket: WebSocket | null = null;
  private connected = false;
  private stop: (() => void) | null = null;
  constructor(private readonly http: HttpClient) {}
  watch(userId: string, roomId: string, listener: (event: ChatEvent) => void) {
    this.stop?.();
    let active = true;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    let lastReceived = Date.now();
    let buffer = '';
    let attempts = 0;
    const open = async () => {
      if (!active) return;
      try {
        await this.http.get('/auth-service/api/v1/auth/me');
        const cookies = await new NativeSessionCookieStore().getRequestHeader();
        if (!active) return;
        const url = `${environment.apiUrl.replace(/^http/, 'ws')}/social-service/ws`;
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
        lastReceived = Date.now();
        socket.onopen = () =>
          socket.send(
            frame('CONNECT', {
              'accept-version': '1.2',
              'heart-beat': '10000,10000',
            }),
          );
        socket.onmessage = (e) => {
          if (!active || this.socket !== socket || typeof e.data !== 'string') return;
          lastReceived = Date.now();
          buffer += e.data;
          while (buffer.includes('\0')) {
            const end = buffer.indexOf('\0');
            const raw = buffer.slice(0, end).replace(/\r/g, '').replace(/^\n+/, '');
            buffer = buffer.slice(end + 1);
            const split = raw.indexOf('\n\n');
            const head = raw.slice(0, split).split('\n');
            const command = head.shift();
            const headers = Object.fromEntries(
              head.map((line) => {
                const i = line.indexOf(':');
                return [line.slice(0, i), line.slice(i + 1)];
              }),
            );
            if (command === 'CONNECTED') {
              this.connected = true;
              listener({ connected: true });
              attempts = 0;
              socket.send(
                frame('SUBSCRIBE', {
                  id: 'messages',
                  destination: `/topic/conversations/${roomId}`,
                }),
              );
              socket.send(
                frame('SUBSCRIBE', {
                  id: 'typing',
                  destination: `/topic/conversations/${roomId}/typing`,
                }),
              );
              socket.send(
                frame('SUBSCRIBE', {
                  id: 'presence',
                  destination: '/topic/presence',
                }),
              );
              socket.send(
                frame(
                  'SEND',
                  { destination: '/app/social/presence.heartbeat' },
                  JSON.stringify({ userId }),
                ),
              );
              heartbeat = setInterval(() => {
                if (socket.readyState !== WebSocket.OPEN) return;
                if (Date.now() - lastReceived > 30000) {
                  socket.close();
                  return;
                }
                socket.send('\n');
                socket.send(
                  frame(
                    'SEND',
                    { destination: '/app/social/presence.heartbeat' },
                    JSON.stringify({ userId }),
                  ),
                );
              }, 10000);
            } else if (command === 'ERROR') {
              socket.close();
            } else if (command === 'MESSAGE') {
              try {
                const payload = JSON.parse(raw.slice(split + 2));
                const destination = headers.destination ?? '';
                if (destination === '/topic/presence')
                  listener({
                    presence: {
                      userId: payload.userId,
                      online: !!payload.online,
                      lastSeenAt: payload.lastSeenAt,
                    },
                  });
                else if (destination.endsWith('/typing'))
                  listener({
                    typing: {
                      roomId: payload.conversationId ?? roomId,
                      userId: payload.userId,
                      isTyping: !!payload.typing,
                    },
                  });
                else {
                  const m: ChatMessage = {
                    messageId: payload.messageId,
                    roomId: payload.conversationId ?? roomId,
                    senderId: payload.senderId,
                    senderName: payload.senderName,
                    content: payload.content,
                    createdAt: payload.sentAt,
                    clientMessageId: payload.clientMessageId,
                    type: payload.type,
                    status: payload.status,
                    deleted: payload.deleted,
                    attachments: payload.attachments ?? [],
                    receipts: payload.receipts ?? [],
                  };
                  if (m.messageId) listener({ message: m });
                }
              } catch {
                /* Ignore malformed events. */
              }
            }
          }
          if (buffer.trim() === '') buffer = '';
        };
        socket.onclose = () => {
          if (this.socket !== socket) return;
          this.socket = null;
          this.connected = false;
          buffer = '';
          if (heartbeat) clearInterval(heartbeat);
          if (active)
            reconnect = setTimeout(() => void open(), Math.min(30000, 2000 * 2 ** attempts++));
        };
        socket.onerror = () => socket.close();
      } catch {
        if (active) reconnect = setTimeout(() => void open(), 5000);
      }
    };
    const close = () => {
      if (!active) return;
      active = false;
      if (reconnect) clearTimeout(reconnect);
      if (heartbeat) clearInterval(heartbeat);
      if (this.connected)
        this.socket?.send(
          frame(
            'SEND',
            { destination: '/app/social/presence.offline' },
            JSON.stringify({ userId }),
          ),
        );
      this.connected = false;
      const s = this.socket;
      this.socket = null;
      s?.close();
    };
    this.stop = close;
    void open();
    return close;
  }
  typing(roomId: string, userId: string, value: boolean) {
    if (this.connected && this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(
        frame(
          'SEND',
          { destination: '/app/social/chat.typing' },
          JSON.stringify({ conversationId: roomId, userId, typing: value }),
        ),
      );
  }
}
