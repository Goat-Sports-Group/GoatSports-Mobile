import { canOpenPlatformRoute, platformNavigation } from '@/application';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Card, EmptyState, PageHeader, PrimaryButton, Screen } from '../../components/ui';
import { Copy, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';

export function AdminMenuScreen() {
  const router = useRouter();
  const { user } = useSession();
  const { session, platform } = useApplication();
  const [unread, setUnread] = useState<number | null>(null);
  const canReadAppeals = canOpenPlatformRoute(user, '/account-appeals');
  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (canReadAppeals)
        void platform.workspace
          .unreadAccountAppeals()
          .then((count) => {
            if (active) setUnread(count);
          })
          .catch(() => {
            if (active) setUnread(null);
          });
      return () => {
        active = false;
      };
    }, [canReadAppeals, platform]),
  );
  const { run, busy } = useAction();
  const items = platformNavigation.filter((item) => canOpenPlatformRoute(user, item.route));
  return (
    <Screen>
      <PageHeader title="Không gian quản trị" subtitle={user?.role?.name} />
      <Card>
        <Copy>{user?.fullName || user?.email}</Copy>
        <PrimaryButton
          label="Cập nhật quyền truy cập"
          disabled={busy}
          variant="secondary"
          onPress={() => void run(() => session.reload())}
        />
      </Card>
      {!user?.permissions?.length && user?.role?.name !== 'ADMIN' ? (
        <EmptyState
          title="Chưa có quyền quản trị"
          description="Liên hệ quản trị viên để được cấp quyền hoặc kích hoạt lại vai trò."
        />
      ) : null}
      {items.map((item) => (
        <PrimaryButton
          key={item.route}
          label={
            item.route === '/account-appeals' && unread
              ? `${item.title} (${unread > 99 ? '99+' : unread})`
              : item.title
          }
          variant="secondary"
          onPress={() => router.push(item.route)}
        />
      ))}
      <PrimaryButton
        label="Đăng xuất"
        variant="ghost"
        disabled={busy}
        onPress={() =>
          void run(async () => {
            await session.logout();
            router.replace('/login');
          })
        }
      />
    </Screen>
  );
}
