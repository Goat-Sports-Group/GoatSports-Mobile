import type { User } from '@/domain';

export const platformNavigation = [
  { route: '/dashboard', title: 'Tổng quan', permission: 'GET_PLATFORM_STATS' },
  { route: '/bookings', title: 'Đơn đặt sân', permission: 'GET_ALL_BOOKINGS' },
  { route: '/platform-venues', title: 'Cơ sở', permission: 'GET_ALL_VENUES' },
  { route: '/applications', title: 'Hồ sơ chủ sân', permission: 'GET_OWNER_APPLICATIONS' },
  { route: '/platform-reviews', title: 'Đánh giá', permission: 'GET_ALL_REVIEWS' },
  { route: '/platform-finance', title: 'Tài chính', permission: 'GET_PLATFORM_FINANCE' },
  { route: '/community-analytics', title: 'Hoạt động cộng đồng', permission: 'GET_PLATFORM_STATS' },
  { route: '/platform-community', title: 'CLB và giải đấu', permission: 'GET_ALL_CLUBS' },
  { route: '/broadcasts', title: 'Gửi thông báo', permission: 'GET_BROADCASTS' },
  { route: '/users', title: 'Người dùng', permission: 'GET_USERS' },
  { route: '/account-appeals', title: 'Khiếu nại tài khoản', permission: 'GET_USERS' },
  { route: '/roles', title: 'Vai trò', permission: 'GET_ROLES' },
  { route: '/moderation', title: 'Kiểm duyệt', permission: 'MODERATE_SOCIAL_CONTENT' },
  { route: '/messages', title: 'Hỗ trợ chủ sân', adminOnly: true },
  { route: '/notifications', title: 'Thông báo' },
  { route: '/logs', title: 'Nhật ký', permission: 'GET_LOGS' },
  { route: '/system', title: 'Giám sát hệ thống', permission: 'GET_SYSTEM_HEALTH' },
  { route: '/assistant-knowledge', title: 'Tri thức GOAT AI', adminOnly: true },
] as const;

export function isBackOfficeRole(role?: string): boolean {
  const name = role?.toUpperCase();
  return !!name && name !== 'PLAYER' && name !== 'VENUE_OWNER';
}
export function hasPermission(user: User | null, permission: string): boolean {
  return user?.role?.name?.toUpperCase() === 'ADMIN' || !!user?.permissions?.includes(permission);
}
export function canOpenPlatformRoute(user: User | null, path: string): boolean {
  if (!isBackOfficeRole(user?.role?.name)) return false;
  if (path === '/admin-menu') return true;
  if (path === '/permissions' || path.startsWith('/permissions/'))
    return hasPermission(user, 'GET_PERMISSIONS');
  const item = platformNavigation.find(
    (entry) => path === entry.route || path.startsWith(`${entry.route}/`),
  );
  if (!item) return false;
  if (user?.role?.name?.toUpperCase() === 'ADMIN') return true;
  return (
    !!item &&
    !('adminOnly' in item) &&
    (!('permission' in item) || hasPermission(user, item.permission))
  );
}
export function workspaceHome(user: User | null) {
  if (!user) return '/login' as const;
  if (user.role?.name?.toUpperCase() === 'VENUE_OWNER') return '/owner' as const;
  if (!isBackOfficeRole(user.role?.name)) return '/player/home' as const;
  return (
    platformNavigation.find((item) => canOpenPlatformRoute(user, item.route))?.route ??
    '/admin-menu'
  );
}
