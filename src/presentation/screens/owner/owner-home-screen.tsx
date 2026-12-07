import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import type { OwnerApplication } from '@/application';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import {
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  StatusBadge,
} from '../../components/ui';
import { Copy, useFeatureStyles, Title, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
export function OwnerHomeScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { owner, session } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [venues, setVenues] = useState<OwnerVenueOverview[]>([]);
  const [applications, setApplications] = useState<OwnerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const [v, a] = await Promise.all([
        owner.workspace.getVenues(),
        owner.workspace.getApplications(0),
      ]);
      setVenues(v);
      setApplications(a.result ?? []);
    } finally {
      setLoading(false);
    }
  }, [owner]);
  useEffect(() => {
    void run(load);
  }, [load, run]);
  return (
    <Screen>
      <PageHeader title="Quản lý sân" subtitle={`Xin chào ${user?.fullName ?? ''}`} />
      <Card style={featureStyles.card}>
        <Title>
          {venues.length} cơ sở · {venues.reduce((sum, v) => sum + (v.courts?.length ?? 0), 0)} sân
          con
        </Title>
        <Copy>
          {applications.filter((a) => a.status === 'PENDING').length} hồ sơ đang chờ trên trang gần
          nhất
        </Copy>
        <PrimaryButton
          label="Hồ sơ đăng ký chủ sân"
          variant="secondary"
          onPress={() => router.push('/owner/applications')}
        />
      </Card>
      <PrimaryButton label="Đơn đặt sân" onPress={() => router.push('/owner/bookings')} />
      <PrimaryButton
        label="Tin nhắn khách hàng & hỗ trợ"
        variant="secondary"
        onPress={() => router.push('/owner/messages')}
      />
      <PrimaryButton
        label="Thông báo"
        variant="secondary"
        onPress={() => router.push('/owner/notifications')}
      />
      <PrimaryButton
        label="Check-in / khách vãng lai"
        onPress={() => router.push('/owner/check-in')}
      />
      <PrimaryButton
        label="Doanh thu & khách hàng"
        variant="secondary"
        onPress={() => router.push('/owner/revenue')}
      />
      <PrimaryButton
        label="Tài khoản nhận tiền & rút tiền"
        variant="secondary"
        onPress={() => router.push('/player/banking')}
      />
      <PrimaryButton
        label="Đánh giá sân"
        variant="secondary"
        onPress={() => router.push('/owner/reviews')}
      />
      <PrimaryButton
        label="Quản lý giải đấu"
        variant="secondary"
        onPress={() => router.push('/owner/tournaments')}
      />
      <PrimaryButton
        label="Báo cáo định kỳ & dự báo nhu cầu"
        variant="secondary"
        onPress={() => router.push('/owner/insights')}
      />
      <Title>Cơ sở của tôi</Title>
      <PrimaryButton
        label="Tải lại"
        variant="ghost"
        loading={busy}
        onPress={() => void run(load)}
      />
      {loading ? (
        <LoadingState />
      ) : venues.length ? (
        venues.map((v) => (
          <Card key={v.venueId} style={featureStyles.card}>
            <Title>{v.name}</Title>
            <StatusBadge
              label={v.suspendedAt ? 'Bị đình chỉ' : v.active ? 'Đang hoạt động' : 'Tạm ngưng'}
              tone={v.suspendedAt ? 'danger' : v.active ? 'success' : 'warning'}
            />
            <Copy>{v.address}</Copy>
            <PrimaryButton
              label="Xem báo cáo cơ sở"
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/owner/revenue', params: { venueId: v.venueId } })
              }
            />
            {v.suspensionReason ? <Copy>{v.suspensionReason}</Copy> : null}
            <PrimaryButton
              label="Cơ sở, sân con & lịch giá"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/owner/venues/[id]',
                  params: { id: v.venueId },
                })
              }
            />
          </Card>
        ))
      ) : (
        <EmptyState title="Chưa có cơ sở được duyệt" description="Gửi hồ sơ đăng ký để mở cơ sở." />
      )}
      <PrimaryButton
        label="Chuyển sang đặt sân"
        variant="secondary"
        onPress={() => router.push('/player/home')}
      />
      <PrimaryButton
        label="Đăng xuất"
        variant="danger"
        loading={busy}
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
