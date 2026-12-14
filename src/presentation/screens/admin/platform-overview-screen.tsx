import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { canOpenPlatformRoute } from '@/application';
import { Card, PageHeader, PrimaryButton, Screen, SegmentedControl } from '../../components/ui';
import { Copy, Title, today } from '../../components/feature-ui';
import { ConfirmAction, RemoteState, useRemote } from '../../components/remote-data';
import { useApplication, useSession } from '../../providers/application-provider';
import { formatCurrency, userRoleLabel } from '../../utils/formatters';
import { statusLabel } from '../../utils/labels';
import { useTheme } from '../../theme/theme';

const dateOffset = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const change = (current: number, previous?: number) =>
  previous == null
    ? 'Chưa có kỳ trước'
    : previous === 0
      ? current
        ? `+${current} so kỳ trước`
        : 'Không đổi'
      : `${(((current - previous) / previous) * 100).toFixed(1)}% so kỳ trước`;

export function PlatformOverviewScreen() {
  const { colors } = useTheme();

  const router = useRouter();
  const { operations, session } = useApplication();
  const { user } = useSession();
  const [range, setRange] = useState('30');
  const [metric, setMetric] = useState('bookings');
  const period = useMemo(() => {
    const end = today();
    const start = dateOffset(end, 1 - Number(range));
    return {
      start,
      end,
      previousStart: dateOffset(start, -Number(range)),
      previousEnd: dateOffset(start, -1),
    };
  }, [range]);
  const users = useRemote(
    useCallback(
      () => operations.workspace.userStats(period.start, period.end),
      [operations, period],
    ),
  );
  const previousUsers = useRemote(
    useCallback(
      () => operations.workspace.userStats(period.previousStart, period.previousEnd),
      [operations, period],
    ),
  );
  const bookings = useRemote(
    useCallback(
      () => operations.workspace.bookingStats(period.start, period.end),
      [operations, period],
    ),
  );
  const previousBookings = useRemote(
    useCallback(
      () => operations.workspace.bookingStats(period.previousStart, period.previousEnd),
      [operations, period],
    ),
  );
  const community = useRemote(
    useCallback(() => operations.workspace.communityStats(), [operations]),
  );
  const canFinance = canOpenPlatformRoute(user, '/platform-finance');
  const canMonitor = canOpenPlatformRoute(user, '/system');
  const money = useRemote(
    useCallback(
      () =>
        canFinance
          ? operations.workspace.getSummary(period.start, period.end)
          : Promise.resolve(null),
      [canFinance, operations, period],
    ),
  );
  const health = useRemote(
    useCallback(
      () => (canMonitor ? operations.workspace.getServicesHealth() : Promise.resolve(null)),
      [canMonitor, operations],
    ),
  );
  const days = bookings.data?.byDay ?? [];
  const max = Math.max(1, ...days.map((d) => (metric === 'bookings' ? d.bookings : d.gmv)));
  return (
    <Screen>
      <PageHeader title="Tổng quan nền tảng" subtitle={`Xin chào ${user?.fullName || ''}`} />
      <PrimaryButton
        label="Các chức năng quản trị"
        variant="secondary"
        onPress={() => router.push('/admin-menu')}
      />
      <SegmentedControl
        value={range}
        onChange={setRange}
        options={[
          { value: '7', label: '7 ngày' },
          { value: '30', label: '30 ngày' },
          { value: '90', label: '90 ngày' },
        ]}
      />
      <Copy>
        {period.start} — {period.end}
      </Copy>
      <RemoteState remote={bookings}>
        {bookings.data ? (
          <>
            <Card>
              <Title>{formatCurrency(bookings.data.gmv)} giá trị giao dịch</Title>
              <Copy>{change(bookings.data.gmv, previousBookings.data?.gmv)}</Copy>
              <Copy>
                {bookings.data.bookings} đơn ·{' '}
                {change(bookings.data.bookings, previousBookings.data?.bookings)}
              </Copy>
              <Copy>
                {bookings.data.activeVenues} cơ sở và {bookings.data.activeCourts} sân con đang hoạt
                động
              </Copy>
            </Card>
            <Card>
              <Title>Xu hướng theo ngày</Title>
              <SegmentedControl
                value={metric}
                onChange={setMetric}
                options={[
                  { value: 'bookings', label: 'Số đơn' },
                  { value: 'gmv', label: 'Giá trị' },
                ]}
              />
              <View style={{ height: 100, flexDirection: 'row', gap: 2, alignItems: 'flex-end' }}>
                {days.map((d) => (
                  <View
                    key={d.date}
                    accessibilityLabel={`${d.date}: ${metric === 'bookings' ? d.bookings : d.gmv}`}
                    style={{
                      flex: 1,
                      backgroundColor: colors.primary,
                      minHeight: 2,
                      height: `${((metric === 'bookings' ? d.bookings : d.gmv) / max) * 100}%`,
                    }}
                  />
                ))}
              </View>
              {Object.entries(bookings.data.bookingsByStatus).map(([status, count]) => (
                <Copy key={status}>
                  {statusLabel(status)}: {count}
                </Copy>
              ))}
            </Card>
            <Card>
              <Title>Cơ sở nổi bật</Title>
              {bookings.data.topVenues.map((v) => (
                <Copy key={v.venueId}>
                  {v.name} · {v.bookings} đơn · {formatCurrency(v.gmv)}
                </Copy>
              ))}
            </Card>
          </>
        ) : null}
      </RemoteState>
      <RemoteState remote={users}>
        {users.data ? (
          <Card>
            <Title>{users.data.total} tài khoản</Title>
            <Copy>
              {users.data.newUsers} mới ·{' '}
              {change(users.data.newUsers, previousUsers.data?.newUsers)}
            </Copy>
            {Object.entries(users.data.byRole).map(([r, n]) => (
              <Copy key={r}>
                {userRoleLabel(r)}: {n}
              </Copy>
            ))}
            <Copy>Đang khóa: {users.data.byStatus.BLOCKED ?? 0}</Copy>
          </Card>
        ) : null}
      </RemoteState>
      <RemoteState remote={community}>
        {community.data ? (
          <Card>
            <Title>Cộng đồng</Title>
            <Copy>
              {community.data.activeClubs} CLB hoạt động · {community.data.disbandedClubs} đã giải
              tán · {community.data.tournaments} giải đấu
            </Copy>
            {Object.entries(community.data.tournamentsByStatus).map(([s, n]) => (
              <Copy key={s}>
                {statusLabel(s)}: {n}
              </Copy>
            ))}
          </Card>
        ) : null}
      </RemoteState>
      {canFinance ? (
        <RemoteState remote={money}>
          {money.data ? (
            <Card>
              <Title>Tài chính</Title>
              <Copy>
                Đã thu {formatCurrency(money.data.collected)} · Đã hoàn{' '}
                {formatCurrency(money.data.refunded)}
              </Copy>
              <Copy>
                {money.data.refundsNeedingAttention} khoản cần xử lý · {money.data.failedRefunds}{' '}
                khoản hoàn lỗi
              </Copy>
              <PrimaryButton
                label="Mở tài chính"
                variant="secondary"
                onPress={() => router.push('/platform-finance')}
              />
            </Card>
          ) : null}
        </RemoteState>
      ) : null}
      {canMonitor ? (
        <RemoteState remote={health}>
          {health.data ? (
            <Card>
              <Title>Tình trạng hệ thống</Title>
              <Copy>
                {health.data.metricsAvailable
                  ? `${health.data.services.filter((s) => s.status === 'UP').length}/${health.data.services.length} dịch vụ hoạt động`
                  : 'Chưa đọc được số liệu giám sát'}
              </Copy>
              <PrimaryButton
                label="Mở giám sát"
                variant="secondary"
                onPress={() => router.push('/system')}
              />
            </Card>
          ) : null}
        </RemoteState>
      ) : null}
      {canOpenPlatformRoute(user, '/users') && canOpenPlatformRoute(user, '/applications') ? (
        <PrimaryButton
          label="Bản đồ, thời tiết và hồ sơ chủ sân"
          variant="secondary"
          onPress={() => router.push('/dashboard/map')}
        />
      ) : null}
      <ConfirmAction
        label="Đăng xuất"
        description="Kết thúc phiên đăng nhập hiện tại?"
        action={async () => {
          await session.logout();
          router.replace('/login');
        }}
      />
    </Screen>
  );
}
