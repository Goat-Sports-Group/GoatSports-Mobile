import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { Copy, Title, today } from '../../components/feature-ui';
import { formatCurrency } from '../../utils/formatters';
import { RemoteState, useRemote } from '../../components/remote-data';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { useApplication, useSession } from '../../providers/application-provider';
import { fonts, useTheme } from '../../theme/theme';
import { loadOwnerCourtState } from '@/application/owner/owner-court-state';

export function OwnerHomeScreen() {
  const router = useRouter();
  const { owner } = useApplication();
  const { user } = useSession();
  const { colors } = useTheme();
  const remote = useRemote(useCallback(() => owner.workspace.getVenues(), [owner]));
  const { reload } = remote;
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  const venues = remote.data ?? [];
  const [selection, setSelection] = useState('');
  const venueId =
    venues.find((venue) => venue.venueId === selection)?.venueId || venues[0]?.venueId;
  const selectedVenue = venues.find((venue) => venue.venueId === venueId);
  const date = today();
  const revenue = useRemote(
    useCallback(
      () =>
        venueId
          ? owner.workspace.getRevenue({ venueId, fromDate: date, toDate: date })
          : Promise.resolve(null),
      [owner, venueId, date],
    ),
  );
  const { reload: reloadRevenue } = revenue;
  useFocusEffect(
    useCallback(() => {
      void reloadRevenue();
    }, [reloadRevenue]),
  );
  const courts = useRemote(
    useCallback(
      () => (venueId ? loadOwnerCourtState(owner.workspace, venueId, date) : Promise.resolve([])),
      [owner, venueId, date],
    ),
  );
  const { reload: reloadCourts } = courts;
  useFocusEffect(
    useCallback(() => {
      void reloadCourts();
      const timer = setInterval(() => void reloadCourts(), 30000);
      return () => clearInterval(timer);
    }, [reloadCourts]),
  );
  const actions: {
    title: string;
    icon: AppIconName;
    route: '/owner/courts' | '/owner/bookings' | '/owner/check-in' | '/owner/messages';
  }[] = [
    { title: 'Lịch và bảng giá', icon: 'calendar', route: '/owner/courts' },
    { title: 'Đơn đặt sân', icon: 'bookings', route: '/owner/bookings' },
    { title: 'Check-in khách', icon: 'verified', route: '/owner/check-in' },
    { title: 'Tin nhắn', icon: 'chat', route: '/owner/messages' },
  ];
  return (
    <Screen>
      <PageHeader
        title="Tổng quan chủ sân"
        subtitle={`Xin chào, ${user?.fullName || user?.username || ''}`}
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thông báo"
            onPress={() => router.push('/owner/notifications')}
            style={[styles.notification, { backgroundColor: colors.primarySoft }]}
          >
            <AppIcon name="notifications" color={colors.primary} />
          </Pressable>
        }
      />
      <View style={styles.grid}>
        {actions.map((action) => (
          <Pressable
            key={action.route}
            accessibilityRole="button"
            onPress={() => router.navigate(action.route)}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <AppIcon name={action.icon} color={colors.primary} size={26} />
            <Text style={[styles.label, { color: colors.text }]}>{action.title}</Text>
          </Pressable>
        ))}
      </View>
      <RemoteState remote={remote}>
        {venues.length > 1 ? (
          <SegmentedControl
            value={venueId || ''}
            onChange={setSelection}
            options={venues.map((venue) => ({ value: venue.venueId, label: venue.name }))}
          />
        ) : null}
        {selectedVenue ? (
          <Card>
            <Title>{selectedVenue.name}</Title>
            <Copy>Hôm nay · {date.split('-').reverse().join('/')}</Copy>
            <RemoteState remote={revenue}>
              {revenue.data ? (
                <>
                  <Text style={[styles.money, { color: colors.primary }]}>
                    {formatCurrency(revenue.data.currentPeriod.totalRevenue)}
                  </Text>
                  <Copy>
                    {revenue.data.currentPeriod.bookingCount} đơn đặt sân ·{' '}
                    {revenue.data.currentPeriod.paidBookingCount} đơn đã thanh toán
                  </Copy>
                </>
              ) : null}
            </RemoteState>
            <RemoteState remote={courts}>
              <Copy>
                {courts.data?.filter((court) => court.availabilityStatus === 'OCCUPIED').length ??
                  0}{' '}
                sân đang sử dụng ·{' '}
                {courts.data?.filter((court) => court.availabilityStatus === 'AVAILABLE').length ??
                  0}{' '}
                sân đang trống
              </Copy>
            </RemoteState>
            <PrimaryButton
              label="Xem báo cáo cơ sở"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/owner/revenue',
                  params: { venueId: selectedVenue.venueId, fromDate: date, toDate: date },
                })
              }
            />
          </Card>
        ) : null}
        <Card>
          <Title>
            {venues.length} cơ sở · {venues.reduce((sum, v) => sum + (v.courts?.length ?? 0), 0)}{' '}
            sân thi đấu
          </Title>
          <Copy>Quản lý lịch, khách hàng và hoạt động của từng cơ sở.</Copy>
          <PrimaryButton
            label="Xem doanh thu"
            variant="secondary"
            onPress={() => router.push('/owner/revenue')}
          />
        </Card>
        <View style={styles.heading}>
          <Title>Cơ sở của tôi</Title>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tải lại cơ sở"
            onPress={() => void remote.reload()}
            style={styles.notification}
          >
            <AppIcon name="refresh" color={colors.primary} />
          </Pressable>
        </View>
        {venues.length ? (
          venues.map((venue) => (
            <Card key={venue.venueId}>
              <Title>{venue.name}</Title>
              <StatusBadge
                label={
                  venue.suspendedAt ? 'Bị đình chỉ' : venue.active ? 'Đang hoạt động' : 'Tạm ngưng'
                }
                tone={venue.suspendedAt ? 'danger' : venue.active ? 'success' : 'warning'}
              />
              <Copy>{venue.address || venue.city || 'Chưa có địa chỉ'}</Copy>
              <Copy>{venue.courts?.length ?? 0} sân thi đấu</Copy>
              {venue.suspensionReason ? <Copy>{venue.suspensionReason}</Copy> : null}
              <PrimaryButton
                label="Quản lý cơ sở"
                onPress={() =>
                  router.push({ pathname: '/owner/venues/[id]', params: { id: venue.venueId } })
                }
              />
              <PrimaryButton
                label="Lịch sân tại cơ sở"
                variant="secondary"
                onPress={() =>
                  router.navigate({ pathname: '/owner/courts', params: { venueId: venue.venueId } })
                }
              />
            </Card>
          ))
        ) : (
          <EmptyState
            title="Chưa có cơ sở được duyệt"
            description="Gửi hồ sơ đăng ký để mở cơ sở của bạn."
          />
        )}
      </RemoteState>
      <PrimaryButton
        label="Hồ sơ đăng ký chủ sân"
        variant="secondary"
        onPress={() => router.push('/owner/applications')}
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  notification: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48%',
    flexGrow: 1,
    minHeight: 96,
    padding: 12,
    borderWidth: 1,
    borderRadius: 16,
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.bold, fontSize: 12, textAlign: 'center' },
  money: { fontFamily: fonts.extrabold, fontSize: 30 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
