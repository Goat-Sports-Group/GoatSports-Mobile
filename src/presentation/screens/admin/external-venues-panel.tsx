import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, Share } from 'react-native';
import { useRouter } from 'expo-router';
import {
  getErrorMessage,
  type AreaBounds,
  type PotentialVenue,
  type VenueImportRequest,
} from '@/application';
import { useApplication } from '../../providers/application-provider';
import { Copy, Title, useAction } from '../../components/feature-ui';
import { Card, EmptyState, FormField, PrimaryButton } from '../../components/ui';
import { ConfirmAction, Pager, RemoteState, useRemote } from '../../components/remote-data';
import { ModalPanel } from '../../components/modal-panel';
import { AreaPicker } from '../../components/area-picker';
import { ExternalVenueCard } from '../../components/external-venues';
import { formatDateTime } from '../../utils/formatters';

const presets: VenueImportRequest[] = [
  { region: 'TP. Hồ Chí Minh', south: 10.37, west: 106.36, north: 11.16, east: 107.02 },
  { region: 'Hà Nội', south: 20.56, west: 105.28, north: 21.39, east: 106.02 },
  { region: 'Đà Nẵng', south: 15.92, west: 107.9, north: 16.2, east: 108.35 },
  { region: 'Hải Phòng', south: 20.65, west: 106.5, north: 20.95, east: 106.85 },
  { region: 'Cần Thơ', south: 9.9, west: 105.55, north: 10.3, east: 105.9 },
];
export function ExternalVenueImportPanel() {
  const { externalVenues } = useApplication();
  const { run, busy } = useAction();
  const regions = useRemote(
    useCallback(() => externalVenues.workspace.regions(), [externalVenues]),
  );
  const status = useRemote(
    useCallback(() => externalVenues.workspace.importStatus(), [externalVenues]),
  );
  const [region, setRegion] = useState('');
  const [area, setArea] = useState<AreaBounds | null>(null);
  const [view, setView] = useState<AreaBounds | null>(null);
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<import('@/application').PlaceResult[]>([]);
  const [viewing, setViewing] = useState('');
  const [page, setPage] = useState(0);
  const list = useRemote(
    useCallback(
      () =>
        viewing ? externalVenues.workspace.regionVenues(viewing, page) : Promise.resolve(null),
      [externalVenues, viewing, page],
    ),
  );
  const running = status.data?.state === 'RUNNING';
  const reloadStatus = status.reload;
  const importState = status.data;
  const reloadRegions = regions.reload;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      void reloadStatus();
    }, 4000);
    return () => clearTimeout(timer);
  }, [running, importState, reloadStatus]);
  useEffect(() => {
    if (importState && importState.state !== 'RUNNING') void reloadRegions();
  }, [importState, reloadRegions]);
  const start = (request: VenueImportRequest) =>
    run(async () => {
      await externalVenues.importArea(request);
      await status.reload();
      await regions.reload();
    }, 'Đã bắt đầu nhập sân. Có thể theo dõi tiến độ tại đây.');
  return (
    <>
      <Title>Nhập sân OpenStreetMap</Title>
      {status.error ? (
        <Card>
          <Copy>{status.error}</Copy>
          <PrimaryButton
            label="Tải lại tiến độ"
            variant="secondary"
            onPress={() => void status.reload()}
          />
        </Card>
      ) : null}
      {status.data ? (
        <Card>
          <Title>{status.data.region}</Title>
          <Copy>
            {
              {
                RUNNING: 'Đang nhập',
                SUCCEEDED: 'Hoàn tất',
                PARTIAL: 'Hoàn tất một phần',
                FAILED: 'Nhập thất bại',
              }[status.data.state]
            }
          </Copy>
          <Copy>
            {status.data.doneTiles}/{status.data.totalTiles} ô · {status.data.savedCount} sân ·{' '}
            {status.data.failedTiles} ô lỗi
          </Copy>
          {status.data.state === 'PARTIAL' ? (
            <Copy>Có ô chưa nhập được. Nhập lại khu vực để bổ sung.</Copy>
          ) : null}
        </Card>
      ) : null}
      <RemoteState remote={regions}>
        {[
          ...presets.map((preset) => ({ region: preset.region, preset })),
          ...(regions.data ?? [])
            .filter((item) => !presets.some((preset) => preset.region === item.region))
            .map((item) => ({ region: item.region, preset: null })),
        ].map((row) => {
          const summary = regions.data?.find((item) => item.region === row.region);
          return (
            <Card key={row.region}>
              <Title>{row.region}</Title>
              <Copy>
                {summary
                  ? `${summary.venueCount} sân · ${formatDateTime(summary.lastImportedAt)}`
                  : 'Chưa nhập'}
              </Copy>
              {row.preset ? (
                <PrimaryButton
                  label={summary ? 'Nhập lại khu vực' : 'Nhập sân'}
                  loading={busy}
                  disabled={running || status.loading || !!status.error}
                  onPress={() => void start(row.preset!)}
                />
              ) : null}
              {summary ? (
                <>
                  <PrimaryButton
                    label="Xem các sân"
                    variant="secondary"
                    onPress={() => {
                      setPage(0);
                      setViewing(row.region);
                    }}
                  />
                  <ConfirmAction
                    label="Xóa khu vực"
                    danger
                    disabled={busy || running || status.loading || !!status.error}
                    description={`Xóa ${summary.venueCount} sân của ${row.region}, cùng nhu cầu đặt online và thống kê kèo. Kèo và bài tuyển người vẫn giữ tên sân đã gắn.`}
                    action={async () => {
                      await externalVenues.workspace.deleteRegion(row.region);
                      if (viewing === row.region) setViewing('');
                      await regions.reload();
                    }}
                  />
                </>
              ) : null}
            </Card>
          );
        })}
      </RemoteState>
      <Card>
        <Title>Chọn khu vực khác</Title>
        <FormField label="Tìm tỉnh / thành / quận" value={query} onChangeText={setQuery} />
        <PrimaryButton
          label="Tìm địa danh"
          loading={busy}
          disabled={query.trim().length < 2}
          onPress={() =>
            void run(async () => setPlaces(await externalVenues.workspace.places(query.trim())))
          }
        />
        {places.map((place, index) => (
          <PrimaryButton
            key={`${place.title}:${index}`}
            label={`${place.title} · ${place.address}`}
            variant="secondary"
            onPress={() => {
              setRegion(place.title);
              setArea(
                place.bounds ?? {
                  south: place.latitude - 0.05,
                  north: place.latitude + 0.05,
                  west: place.longitude - 0.05,
                  east: place.longitude + 0.05,
                },
              );
              setPlaces([]);
            }}
          />
        ))}
        <AreaPicker area={area} onView={setView} />
        <PrimaryButton
          label="Dùng khung bản đồ đang xem"
          variant="secondary"
          disabled={!view}
          onPress={() => setArea(view)}
        />
        {area ? (
          <Copy>
            Đã chọn vùng từ {area.south.toFixed(3)}, {area.west.toFixed(3)} đến{' '}
            {area.north.toFixed(3)}, {area.east.toFixed(3)}. Tối đa 3 độ mỗi chiều.
          </Copy>
        ) : null}
        <FormField label="Tên khu vực nhập" value={region} onChangeText={setRegion} />
        <PrimaryButton
          label="Nhập sân khu vực này"
          loading={busy}
          disabled={!area || !region.trim() || running || status.loading || !!status.error}
          onPress={() => void start({ ...area!, region })}
        />
      </Card>
      <ModalPanel visible={!!viewing} title={`Sân tại ${viewing}`} onClose={() => setViewing('')}>
        <RemoteState remote={list}>
          {list.data?.items.map((venue) => (
            <ExternalVenueCard key={venue.externalVenueId} venue={venue} />
          ))}
          {list.data ? (
            <Pager page={page} total={list.data.total} onChange={setPage} loading={list.loading} />
          ) : null}
        </RemoteState>
      </ModalPanel>
    </>
  );
}

export function VenueSuggestionsPanel({ onChange }: { onChange?: () => void } = {}) {
  const { externalVenues } = useApplication();
  const [page, setPage] = useState(0);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const remote = useRemote(
    useCallback(() => externalVenues.workspace.suggestions(page), [externalVenues, page]),
  );
  return (
    <RemoteState remote={remote}>
      <Title>Gợi ý sân từ người chơi</Title>
      {remote.data?.items.map((item) => (
        <Card key={item.suggestionId}>
          <Title>{item.name}</Title>
          <Copy>
            {item.sportTypes.join(', ')} · {item.address}
          </Copy>
          <Copy>
            {item.phone} · {item.note}
          </Copy>
          <Copy>Đề xuất lúc {formatDateTime(item.createdAt)}</Copy>
          <PrimaryButton
            label="Xem vị trí"
            variant="secondary"
            onPress={() =>
              void Linking.openURL(
                `https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`,
              )
            }
          />
          {item.nearby?.length ? (
            <>
              <Title>Sân đã có trong 150 m</Title>
              {item.nearby.map((venue, index) => (
                <Copy key={`${venue.name}:${index}`}>
                  {venue.name} · {venue.distanceMeters} m ·{' '}
                  {venue.partner ? 'Đối tác' : 'Sân ngoài hệ thống'}
                </Copy>
              ))}
            </>
          ) : null}
          <ConfirmAction
            label="Duyệt sân"
            description={`Đưa ${item.name} lên bản đồ và thông báo cho người đề xuất?`}
            action={async () => {
              await externalVenues.workspace.approve(item.suggestionId);
              await remote.reload();
              onChange?.();
            }}
          />
          <FormField
            label="Lý do từ chối (tùy chọn)"
            value={reasons[item.suggestionId] ?? ''}
            onChangeText={(value) =>
              setReasons((current) => ({ ...current, [item.suggestionId]: value }))
            }
            maxLength={500}
          />
          <ConfirmAction
            label="Từ chối gợi ý"
            danger
            description="Từ chối sân được đề xuất và thông báo cho người gửi?"
            action={async () => {
              await externalVenues.workspace.reject(
                item.suggestionId,
                reasons[item.suggestionId]?.trim() || null,
              );
              await remote.reload();
              onChange?.();
            }}
          />
        </Card>
      ))}
      {!remote.data?.items.length ? <EmptyState title="Không có gợi ý chờ duyệt" /> : null}
      {remote.data ? (
        <Pager page={page} total={remote.data.total} onChange={setPage} loading={remote.loading} />
      ) : null}
    </RemoteState>
  );
}

export function PotentialVenuesPanel() {
  const { externalVenues } = useApplication();
  const router = useRouter();
  const { run, busy } = useAction();
  const [page, setPage] = useState(0);
  const [inviting, setInviting] = useState<PotentialVenue | null>(null);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const remote = useRemote(
    useCallback(() => externalVenues.workspace.potential(page), [externalVenues, page]),
  );
  const invite = (item: PotentialVenue) => {
    const claimUrl = externalVenues.claimUrl(item.venue.externalVenueId);
    setInviting(item);
    setNotice('');
    setMessage(
      [
        'Chào anh/chị, em liên hệ từ GOAT Sports, ứng dụng tìm sân và ghép trận thể thao.',
        `Đang có ${item.wantCount} người muốn đặt online và ${item.matchCount} kèo đã chơi tại ${item.venue.name}.`,
        'Anh/chị có thể nhận quản lý sân miễn phí để nhận đặt sân, thu cọc online và quản lý lịch sân.',
        claimUrl,
        'Nếu anh/chị không muốn nhận thêm tin nhắn, chỉ cần trả lời "Không", bên em sẽ không liên hệ nữa. Cảm ơn anh/chị!',
      ].join('\n'),
    );
  };
  return (
    <RemoteState remote={remote}>
      <Title>Sân tiềm năng</Title>
      {remote.data?.items.map((item) => (
        <Card key={item.venue.externalVenueId}>
          <Title>{item.venue.name}</Title>
          <Copy>
            {item.region} · {item.wantCount} muốn đặt · {item.matchCount} kèo đã chơi
          </Copy>
          <Copy>
            Đã mời {item.inviteCount ?? 0} lần · {formatDateTime(item.lastInvitedAt ?? undefined)}
          </Copy>
          <PrimaryButton
            label="Xem sân"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/player/claim/[id]',
                params: { id: item.venue.externalVenueId },
              })
            }
          />
          <PrimaryButton
            label="Soạn lời mời chủ sân"
            onPress={() => void run(async () => invite(item))}
          />
        </Card>
      ))}
      {!remote.data?.items.length ? <EmptyState title="Chưa có sân tiềm năng" /> : null}
      {remote.data ? (
        <Pager page={page} total={remote.data.total} onChange={setPage} loading={remote.loading} />
      ) : null}
      <ModalPanel
        visible={!!inviting}
        title="Lời mời chủ sân"
        onClose={() => {
          if (!busy) setInviting(null);
        }}
      >
        <Copy>Sửa nội dung rồi chia sẻ hoặc sao chép để tự gửi cho chủ sân.</Copy>
        <FormField label="Nội dung lời mời" value={message} onChangeText={setMessage} multiline />
        {notice ? <Copy>{notice}</Copy> : null}
        <PrimaryButton
          label={Platform.OS === 'web' ? 'Sao chép lời mời' : 'Chia sẻ lời mời'}
          loading={busy}
          disabled={!message.trim()}
          onPress={() =>
            void run(async () => {
              if (!inviting) return;
              if (Platform.OS === 'web') {
                try {
                  await navigator.clipboard.writeText(message);
                } catch (error) {
                  throw new Error(
                    getErrorMessage(
                      error,
                      'Chưa sao chép được. Bạn có thể chọn và sao chép nội dung.',
                    ),
                  );
                }
                setNotice('Đã sao chép lời mời.');
              } else {
                const result = await Share.share({ message });
                if (result.action !== Share.sharedAction) return;
                setNotice('Đã mở chia sẻ lời mời.');
              }
              await externalVenues.workspace.recordInvite(inviting.venue.externalVenueId);
              await remote.reload();
            })
          }
        />
        {inviting?.venue.phone ? (
          <PrimaryButton
            label="Gọi chủ sân"
            variant="secondary"
            onPress={() =>
              void Linking.openURL(`tel:${inviting.venue.phone!.replace(/[^+\d]/g, '')}`)
            }
          />
        ) : null}
      </ModalPanel>
    </RemoteState>
  );
}
