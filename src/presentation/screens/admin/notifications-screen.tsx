import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { NotificationStatus, notificationDestination, type Notification } from '@/application';
import {
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { Copy, Title, useAction } from '../../components/feature-ui';
import { ConfirmAction, Pager, RemoteState, useRemote } from '../../components/remote-data';
import { useApplication, useSession } from '../../providers/application-provider';
import { relativeTime } from '../../utils/formatters';

export function NotificationsScreen({
  onApplication,
}: { onApplication?: (id: string) => void } = {}) {
  const router = useRouter();
  const { notifications } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [tab, setTab] = useState<'ALL' | 'UNREAD'>('ALL');
  const [page, setPage] = useState(0);
  const remote = useRemote(
    useCallback(
      () => notifications.getNotificationPage(page, tab === 'UNREAD'),
      [notifications, page, tab],
    ),
  );
  const unread = useRemote(useCallback(() => notifications.getUnreadCount(), [notifications]));
  const reloadList = remote.reload;
  const reloadCount = unread.reload;
  const refresh = useCallback(
    () => Promise.all([reloadList(), reloadCount()]),
    [reloadList, reloadCount],
  );
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );
  useEffect(
    () =>
      notifications.subscribe((_, replayed) => {
        if (!replayed) void refresh();
      }),
    [notifications, refresh],
  );
  useEffect(
    () =>
      notifications.onSync(() => {
        void refresh();
      }),
    [notifications, refresh],
  );
  useEffect(() => {
    if (remote.data && page > 0 && page >= remote.data.meta.pages)
      setPage(Math.max(0, remote.data.meta.pages - 1));
  }, [remote.data, page]);
  const open = (item: Notification) =>
    run(async () => {
      if (item.status === NotificationStatus.UNREAD) {
        await notifications.markAsRead(item);
        await refresh();
      }
      const target = notificationDestination(item, user);
      if (target) router.push(target as Href);
      else if (item.type === 'OWNER_APPLICATION' && item.referenceId)
        onApplication?.(item.referenceId);
    });
  const count = unread.data ?? 0;
  return (
    <Screen>
      <PageHeader
        title="Thông báo"
        subtitle={`${count > 99 ? '99+' : count} thông báo chưa đọc`}
        onBack={() => router.back()}
      />
      <SegmentedControl
        value={tab}
        onChange={(value) => {
          setTab(value);
          setPage(0);
        }}
        options={[
          { value: 'ALL', label: 'Tất cả' },
          { value: 'UNREAD', label: `Chưa đọc${count ? ` (${count > 99 ? '99+' : count})` : ''}` },
        ]}
      />
      <PrimaryButton
        label="Tải lại thông báo"
        variant="secondary"
        disabled={busy || remote.loading}
        onPress={() => void refresh()}
      />
      {count > 0 ? (
        <PrimaryButton
          label="Đánh dấu tất cả đã đọc"
          variant="secondary"
          loading={busy}
          onPress={() =>
            void run(async () => {
              await notifications.markAllAsRead();
              setPage(0);
              await refresh();
            }, 'Đã đánh dấu tất cả là đã đọc.')
          }
        />
      ) : null}
      <RemoteState remote={remote}>
        {!remote.data?.result.length ? (
          <EmptyState
            title={tab === 'UNREAD' ? 'Không có thông báo chưa đọc' : 'Bạn chưa có thông báo'}
          />
        ) : (
          remote.data.result.map((item) => (
            <Card key={item.notificationId}>
              <StatusBadge
                label={item.status === NotificationStatus.UNREAD ? 'Mới' : 'Đã đọc'}
                tone={item.status === NotificationStatus.UNREAD ? 'success' : 'neutral'}
              />
              <Title>{item.title}</Title>
              <Copy>{item.content}</Copy>
              <Copy>{relativeTime(item.createdAt)}</Copy>
              <PrimaryButton
                label={notificationDestination(item, user) ? 'Mở thông báo' : 'Đánh dấu đã đọc'}
                variant="secondary"
                disabled={
                  busy ||
                  (item.status === NotificationStatus.READ && !notificationDestination(item, user))
                }
                onPress={() => void open(item)}
              />
              <ConfirmAction
                label="Xóa thông báo"
                description="Xóa thông báo này?"
                danger
                disabled={busy}
                action={async () => {
                  await notifications.deleteNotification(item.notificationId);
                  await refresh();
                }}
              />
            </Card>
          ))
        )}
        <Pager
          page={page}
          total={remote.data?.meta.total ?? 0}
          onChange={setPage}
          loading={remote.loading || busy}
        />
      </RemoteState>
    </Screen>
  );
}
