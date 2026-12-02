import type { ChatPresence } from '@/application';

export function chatPresenceLabel(presence?: ChatPresence, now = Date.now()): string {
  if (presence?.online) return 'Đang hoạt động';
  if (!presence?.lastSeenAt) return 'Ngoại tuyến';
  const seen = Date.parse(presence.lastSeenAt);
  if (!Number.isFinite(seen)) return 'Ngoại tuyến';
  const minutes = Math.floor(Math.max(0, now - seen) / 60000);
  if (minutes < 1) return 'Hoạt động vừa xong';
  if (minutes < 60) return `Hoạt động ${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Hoạt động ${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Hoạt động ${days} ngày trước`;
  return `Hoạt động ${new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(seen))}`;
}
