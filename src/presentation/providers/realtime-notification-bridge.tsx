import { useEffect } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import { isAdmin } from '@/application';
import { useApplication, useSession } from './application-provider';
import { useToast } from './toast-provider';

export function RealtimeNotificationBridge() {
  const { notifications, session } = useApplication();
  const { user, logoutReason } = useSession();
  const userId = user?.userId;
  const admin = isAdmin(user?.role?.name);
  const { showToast } = useToast();
  useEffect(() => {
    if (!logoutReason) return;
    showToast(
      logoutReason === 'ACCOUNT_DELETION_PENDING'
        ? 'Tài khoản đang chờ xóa sau 30 ngày. Đăng nhập lại trước hạn nếu bạn đổi ý.'
        : logoutReason === 'ACCOUNT_INACTIVE'
          ? 'Tài khoản cần xác thực lại. Vui lòng đăng nhập để nhận OTP.'
          : logoutReason === 'SESSION_EXPIRED'
            ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
            : logoutReason === 'SESSION_REPLACED'
              ? 'Tài khoản vừa đăng nhập ở thiết bị hoặc trình duyệt khác. Đăng nhập lại để tiếp tục tại đây.'
              : 'Tài khoản đã bị khóa. Đăng nhập lại để gửi khiếu nại.',
      'info',
    );
    router.replace('/player/home');
  }, [logoutReason, showToast]);

  useEffect(() => {
    if (!userId) {
      notifications.disconnectRealtime();
      return;
    }
    const unsubscribe = notifications.subscribe((notification, replayed) => {
      if (!replayed) showToast(`${notification.title}: ${notification.content}`, 'info');
    });
    const revoked = notifications.onSessionRevoked((reason) => {
      if (reason === 'SESSION_REPLACED') {
        // Tabs sharing the new browser cookie still have a valid session.
        // The HTTP handler clears only the session rejected by the gateway.
        void session.reload().catch(() => undefined);
        return;
      }
      notifications.disconnectRealtime();
      void session.logout(reason).catch(() => undefined);
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void notifications.catchUp();
    });
    notifications.connectRealtime(userId, admin);
    return () => {
      unsubscribe();
      revoked();
      appState.remove();
      notifications.disconnectRealtime();
    };
  }, [notifications, session, showToast, userId, admin]);

  return null;
}
