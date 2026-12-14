import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import {
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { Copy, Title } from '../../components/feature-ui';
import { RemoteState, useRemote } from '../../components/remote-data';
import { useApplication } from '../../providers/application-provider';
import { sportLabel, statusLabel } from '../../utils/labels';

export function OwnerVenuesScreen() {
  const { owner } = useApplication();
  const router = useRouter();
  const path = usePathname();
  const params = useLocalSearchParams<{ venueId?: string }>();
  const [selected, setSelected] = useState(params.venueId ?? 'all');
  useEffect(() => setSelected(params.venueId ?? 'all'), [params.venueId]);
  const courtsMode = path === '/owner/courts';
  const remote = useRemote(useCallback(() => owner.workspace.getVenues(), [owner]));
  const { reload } = remote;
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  const venues = remote.data ?? [];
  const visible = venues.filter((v) => selected === 'all' || v.venueId === selected);
  return (
    <Screen>
      <PageHeader
        title={courtsMode ? 'Sân và lịch giá' : 'Quản lý cơ sở'}
        subtitle={
          courtsMode
            ? 'Chọn sân để xem lịch, tạo khung giờ và chỉnh giá'
            : 'Thông tin, hình ảnh, tiện ích và sân thi đấu'
        }
      />
      <RemoteState remote={remote}>
        {venues.length > 1 ? (
          <SegmentedControl
            value={selected}
            onChange={setSelected}
            options={[
              { value: 'all', label: 'Tất cả cơ sở' },
              ...venues.map((v) => ({ value: v.venueId, label: v.name })),
            ]}
          />
        ) : null}
        {!visible.length ? (
          <EmptyState title="Chưa có cơ sở" description="Cơ sở được duyệt sẽ xuất hiện tại đây." />
        ) : null}
        {visible.map((venue) => (
          <Card key={venue.venueId}>
            <Title>{venue.name}</Title>
            <StatusBadge
              label={
                venue.suspendedAt ? 'Bị đình chỉ' : venue.active ? 'Đang hoạt động' : 'Tạm ngưng'
              }
              tone={venue.suspendedAt ? 'danger' : venue.active ? 'success' : 'warning'}
            />
            {venue.suspensionReason ? <Copy>{venue.suspensionReason}</Copy> : null}
            <Copy>{venue.address}</Copy>
            <PrimaryButton
              label={courtsMode ? 'Quản lý sân thi đấu' : 'Thông tin và hình ảnh'}
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/owner/venues/[id]',
                  params: { id: venue.venueId, tab: courtsMode ? 'courts' : 'overview' },
                })
              }
            />
            {courtsMode ? (
              venue.courts?.length ? (
                venue.courts.map((court) => (
                  <Card key={court.venueCourtId}>
                    <Title>{court.name}</Title>
                    <Copy>
                      {sportLabel(court.sportType)} · {court.capacity} người
                    </Copy>
                    <StatusBadge
                      label={statusLabel(
                        court.availabilityStatus || (court.active ? 'ACTIVE' : 'INACTIVE'),
                      )}
                      tone={
                        court.active && court.availabilityStatus !== 'MAINTENANCE'
                          ? 'success'
                          : 'warning'
                      }
                    />
                    <PrimaryButton
                      label="Xem lịch và bảng giá"
                      onPress={() =>
                        router.push({
                          pathname: '/owner/schedule',
                          params: {
                            courtId: court.venueCourtId,
                            name: `${court.name} · ${venue.name}`,
                          },
                        })
                      }
                    />
                  </Card>
                ))
              ) : (
                <Copy>Chưa có sân thi đấu. Thêm sân trong phần Quản lý sân thi đấu.</Copy>
              )
            ) : (
              <Copy>{venue.courts?.length ?? 0} sân thi đấu</Copy>
            )}
          </Card>
        ))}
        <PrimaryButton label="Tải lại" variant="ghost" onPress={() => void remote.reload()} />
      </RemoteState>
    </Screen>
  );
}
