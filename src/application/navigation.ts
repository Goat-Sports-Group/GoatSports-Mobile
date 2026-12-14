import type { Notification, User } from '@/domain';
import { canOpenPlatformRoute, isBackOfficeRole, workspaceHome } from './workspaces';

function safeReturnPath(redirect?: string): string | null {
  if (!redirect?.startsWith('/') || redirect.startsWith('//')) return null;
  try {
    const decoded = decodeURIComponent(redirect);
    if (/[\\\u0000-\u001f\u007f]/.test(decoded) || decoded.includes('://')) return null;
    const path = decoded.split(/[?#]/)[0];
    if (path.includes(' ') || path.startsWith('//')) return null;
    if (path.split('/').some((part) => part === '.' || part === '..')) return null;
    return redirect;
  } catch {
    return null;
  }
}

export function isPublicPlayerRoute(path: string) {
  return /^\/player\/(home|claim\/[^/]+|venues(?:\/[^/]+)?|clubs(?:\/[^/]+)?|tournaments(?:\/[^/]+)?|community|feed|policy|support)$/.test(
    path,
  );
}
export function afterLoginDestination(user: User | null, redirect?: string) {
  const target = safeReturnPath(redirect);
  const path = target?.split(/[?#]/)[0];
  if (!user || !target || !path) return workspaceHome(user);
  // A public player page must never override the authenticated workspace.
  if (user.role?.name?.toUpperCase() === 'VENUE_OWNER')
    return path === '/owner' || path.startsWith('/owner/') ? target : workspaceHome(user);
  if (isBackOfficeRole(user.role?.name))
    return canOpenPlatformRoute(user, path) ? target : workspaceHome(user);
  if (path.startsWith('/player/')) return target;
  return workspaceHome(user);
}
export function playerReturnPath(
  path: string,
  params: Record<string, string | string[] | undefined>,
) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (key === 'id' || value === undefined) return;
    for (const item of Array.isArray(value) ? value : [value]) query.append(key, item);
  });
  const queryString = query.toString();
  return queryString ? `${path}?${queryString}` : path;
}
export function notificationDestination(
  notification: Notification,
  user: User | null,
): string | null {
  if (!user) return null;
  const id = notification.referenceId ? encodeURIComponent(notification.referenceId) : '';
  const type = String(notification.type).toUpperCase();
  const ref = notification.referenceType?.toUpperCase() || type;
  const owner = user.role?.name?.toUpperCase() === 'VENUE_OWNER';
  if (isBackOfficeRole(user.role?.name)) {
    const routes: Record<string, string> = {
      OWNER_APPLICATION: id ? `/applications/${id}` : '/applications',
      BOOKING: '/bookings',
      CHECK_IN: '/bookings',
      PAYMENT: '/bookings',
      REFUND: '/bookings',
      REVIEW: '/platform-reviews',
      CONTENT_MODERATION: '/moderation',
      MESSAGE: '/messages',
      REPORT_EXPORT:
        ref === 'FINANCE_REPORT_EXPORT'
          ? '/platform-finance?tab=refunds&exports=open'
          : '/bookings?exports=open',
      SYSTEM:
        ref === 'SYSTEM_ALERT' ? '/system' : ref === 'SECURITY_ALERT' ? '/logs?alerts=open' : '',
    };
    const route = routes[type];
    return route && canOpenPlatformRoute(user, route.split('?')[0]) ? route : null;
  }
  if (owner) {
    const routes: Record<string, string> = {
      OWNER_APPLICATION: '/owner/applications',
      BOOKING: id ? `/owner/bookings/${id}` : '/owner/bookings',
      CHECK_IN: '/owner/check-in',
      PAYMENT: '/owner/revenue',
      REFUND: '/owner/revenue',
      REVIEW: '/owner/reviews',
      TOURNAMENT: '/owner/tournaments',
      MESSAGE: '/owner/messages',
    };
    if (routes[type]) return routes[type];
    const references: Record<string, string> = {
      VENUE: '/owner/venues',
      OWNER_APPLICATION: '/owner/applications',
      BOOKING: id ? `/owner/bookings/${id}` : '/owner/bookings',
      MESSAGE: '/owner/messages',
      REFUND: '/owner/banking',
      TOURNAMENT: id ? `/owner/tournaments/${id}` : '/owner/tournaments',
    };
    return references[ref] ?? null;
  }
  switch (ref) {
    case 'CONTENT_REPORT':
    case 'CONTENT_APPEAL':
      return '/player/content-moderation';
    case 'REFUND':
      return '/player/banking';
    case 'VENUE':
      return id ? `/player/venues/${id}` : '/player/venues';
    case 'FRIENDSHIP':
      return '/player/friends';
    case 'COMMUNITY_USER':
      return id ? `/player/feed?author=${id}` : '/player/feed';
    case 'POST':
      return id ? `/player/feed?post=${id}` : '/player/feed';
    case 'BOOKING':
      return id ? `/player/bookings/${id}` : '/player/bookings';
    case 'MESSAGE':
      return '/player/chat';
    case 'CLUB':
      return id ? `/player/clubs/${id}` : '/player/clubs';
    case 'CLUB_DISBANDED':
      return '/player/clubs';
    case 'TOURNAMENT':
      return id ? `/player/tournaments/${id}` : '/player/tournaments';
    case 'MATCHMAKING_SESSION':
      return id ? `/player/matchmaking?sessionId=${id}` : '/player/matchmaking';
    default:
      return null;
  }
}
