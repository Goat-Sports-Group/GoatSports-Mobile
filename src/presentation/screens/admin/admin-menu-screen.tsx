import { canOpenPlatformRoute, platformNavigation } from '@/application';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Card, EmptyState, PageHeader, PrimaryButton, Screen } from '../../components/ui';
import { Copy, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { WorkspaceMenu } from '../../components/workspace-menu';
import type { AppIconName } from '../../components/app-icon';

const menuGroups: { title: string; entries: [string, AppIconName, string][] }[] = [
  {
    title: 'Tổng quan',
    entries: [['/dashboard', 'dashboard', 'Số liệu và tình trạng nền tảng']],
  },
  {
    title: 'Sân và đặt sân',
    entries: [
      ['/bookings', 'bookings', 'Lịch đặt sân và trạng thái thanh toán'],
      ['/platform-venues', 'stadium', 'Cơ sở trong và ngoài hệ thống'],
      ['/applications', 'document', 'Duyệt hồ sơ đăng ký chủ sân'],
      ['/platform-reviews', 'star', 'Quản lý đánh giá cơ sở'],
    ],
  },
  {
    title: 'Tài chính',
    entries: [['/platform-finance', 'bank', 'Thu, hoàn tiền và chi trả chủ sân']],
  },
  {
    title: 'Cộng đồng',
    entries: [
      ['/community-analytics', 'logs', 'Bài viết, tương tác và môn nổi bật'],
      ['/platform-community', 'trophy', 'Câu lạc bộ và giải đấu'],
      ['/moderation', 'shield', 'Báo cáo nội dung và khiếu nại'],
      ['/messages', 'chat', 'Hộp thư hỗ trợ chủ sân'],
      ['/broadcasts', 'send', 'Thông báo tới người chơi và chủ sân'],
      ['/notifications', 'notifications', 'Thông báo của bạn'],
    ],
  },
  {
    title: 'Hệ thống',
    entries: [
      ['/users', 'users', 'Tài khoản và quyền truy cập'],
      ['/account-appeals', 'mail', 'Đọc và xử lý thư khiếu nại tài khoản'],
      ['/roles', 'shield', 'Nhóm vai trò và quyền hạn'],
      ['/logs', 'logs', 'Lịch sử hoạt động hệ thống'],
      ['/system', 'systemTheme', 'Tình trạng dịch vụ và tính năng AI'],
      ['/assistant-knowledge', 'help', 'Câu hỏi và kiến thức trợ lý AI'],
    ],
  },
];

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
      {menuGroups.map((group) => (
        <WorkspaceMenu
          key={group.title}
          title={group.title}
          items={group.entries.flatMap(([route, icon, description]) => {
            const item = items.find((entry) => entry.route === route);
            return item
              ? [
                  {
                    title:
                      item.route === '/account-appeals' && unread
                        ? `${item.title} (${unread > 99 ? '99+' : unread})`
                        : item.title,
                    description,
                    icon,
                    onPress: () => router.push(item.route),
                  },
                ]
              : [];
          })}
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
