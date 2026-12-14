import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { useRouter } from 'expo-router';
import type { AreaBounds, ExternalVenue, GeoPoint } from '@/application';
import { getErrorMessage } from '@/application';
import { useApplication, useSession } from '../providers/application-provider';
import { Card, EmptyState, FormField, PrimaryButton } from './ui';
import { Copy, sportOptions, Title, useAction } from './feature-ui';
import { RemoteState, useRemote } from './remote-data';
import { ModalPanel } from './modal-panel';
import { LocationPickerMap } from './location-picker-map';

export function ExternalVenueCard({
  venue,
  children,
  showPlayerActions = true,
}: {
  venue: ExternalVenue;
  children?: React.ReactNode;
  showPlayerActions?: boolean;
}) {
  const router = useRouter();
  return (
    <Card style={{ gap: 12 }}>
      <Title>{venue.name}</Title>
      <Copy>
        {venue.address || 'Chưa có địa chỉ'} ·{' '}
        {venue.sportTypes
          .map((sport) => sportOptions.find((s) => s.value === sport)?.label ?? sport)
          .join(', ')}
      </Copy>
      <Copy>
        {venue.claimedVenueId
          ? 'Đã tham gia GOAT Sports'
          : 'Sân ngoài hệ thống · Liên hệ sân để chốt giờ, chưa đặt online'}
      </Copy>
      {venue.openingHours ? <Copy>Giờ mở cửa: {venue.openingHours}</Copy> : null}
      <PrimaryButton
        label="Chỉ đường"
        variant="secondary"
        onPress={() =>
          void Linking.openURL(
            `https://www.google.com/maps/dir/?api=1&destination=${venue.latitude},${venue.longitude}`,
          )
        }
      />
      {venue.phone ? (
        <PrimaryButton
          label={`Gọi sân ${venue.phone}`}
          variant="secondary"
          onPress={() => void Linking.openURL(`tel:${venue.phone!.replace(/[^+\d]/g, '')}`)}
        />
      ) : null}
      {venue.website ? (
        <PrimaryButton
          label="Website của sân"
          variant="ghost"
          onPress={() => {
            const raw = venue.website!.trim();
            const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
            try {
              if (['http:', 'https:'].includes(new URL(url).protocol)) void Linking.openURL(url);
            } catch {
              /* Invalid source URL. */
            }
          }}
        />
      ) : null}
      {showPlayerActions &&
        (venue.claimedVenueId ? (
          <PrimaryButton
            label="Đặt sân trên GOAT Sports"
            onPress={() =>
              router.push({
                pathname: '/player/venues/[id]',
                params: { id: venue.claimedVenueId! },
              })
            }
          />
        ) : (
          <PrimaryButton
            label="Tìm người chơi ở sân này"
            onPress={() =>
              router.push({
                pathname: '/player/feed',
                params: {
                  compose: 'find-players',
                  venue: `external:${venue.externalVenueId}`,
                  sportType: venue.sportTypes[0],
                },
              })
            }
          />
        ))}
      {children}
    </Card>
  );
}

export function ExternalVenueList({
  area,
  keyword,
  sportType,
  onResults,
  mapOnly = false,
  onSelect,
}: {
  area: AreaBounds;
  keyword?: string;
  sportType?: string;
  onResults: (venues: ExternalVenue[]) => void;
  mapOnly?: boolean;
  onSelect?: (venue: ExternalVenue) => void;
}) {
  const { externalVenues } = useApplication();
  const router = useRouter();
  const { south, north, east, west } = area;
  const remote = useRemote(
    useCallback(
      () =>
        externalVenues.search({
          south,
          north,
          east,
          west,
          keyword,
          sportType: sportType === 'all' ? undefined : sportType,
        }),
      [externalVenues, south, north, east, west, keyword, sportType],
    ),
  );
  useEffect(() => {
    onResults(remote.data ?? []);
  }, [remote.data, onResults]);
  return (
    <>
      {!mapOnly ? <Title>Sân ngoài hệ thống</Title> : null}
      {!mapOnly ? (
        <Copy>
          Dữ liệu OpenStreetMap và sân được người chơi đề xuất. Chọn sân để xem nhu cầu đặt online
          và thông tin liên hệ.
        </Copy>
      ) : null}
      <RemoteState remote={remote}>
        {mapOnly ? (
          <Copy>
            {remote.data?.length ?? 0} sân ngoài hệ thống trong khu vực · Chạm ghim xám để xem
          </Copy>
        ) : (
          remote.data?.map((venue) => (
            <Card key={venue.externalVenueId} style={{ gap: 12 }}>
              <Title>{venue.name}</Title>
              <Copy>{venue.address}</Copy>
              <PrimaryButton
                label="Xem sân"
                variant="secondary"
                onPress={() =>
                  onSelect
                    ? onSelect(venue)
                    : router.push({
                        pathname: '/player/claim/[id]',
                        params: { id: venue.externalVenueId },
                      })
                }
              />
            </Card>
          ))
        )}
        {!mapOnly && !remote.data?.length ? (
          <EmptyState title="Chưa có sân ngoài hệ thống ở khu vực này" />
        ) : null}
      </RemoteState>
    </>
  );
}

export function VenueSuggestionForm({
  visible,
  onClose,
  reference,
}: {
  visible: boolean;
  onClose: () => void;
  reference: GeoPoint;
}) {
  const { externalVenues } = useApplication();
  const { busy, run } = useAction();
  const [name, setName] = useState('');
  const [sports, setSports] = useState<string[]>([]);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [point, setPoint] = useState<GeoPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const version = useRef(0);
  const refPoint = useRef(reference);
  useEffect(() => {
    if (!visible || address.trim().length < 5) return;
    const request = ++version.current;
    const tracker = version;
    setLocating(true);
    const timer = setTimeout(() => {
      void externalVenues
        .locateAddress(address, refPoint.current)
        .then((result) => {
          if (request !== version.current) return;
          setPoint(result);
          setError(result ? '' : 'Chưa tìm được địa chỉ. Chạm bản đồ để chọn vị trí sân.');
        })
        .catch((cause) => {
          if (request === version.current) setError(getErrorMessage(cause));
        })
        .finally(() => {
          if (request === version.current) setLocating(false);
        });
    }, 700);
    return () => {
      clearTimeout(timer);
      ++tracker.current;
    };
  }, [address, visible, externalVenues]);
  return (
    <ModalPanel
      visible={visible}
      title="Đề xuất sân còn thiếu"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <Copy>Sân sẽ xuất hiện sau khi quản trị viên duyệt. Bạn sẽ nhận được thông báo kết quả.</Copy>
      <FormField label="Tên sân" value={name} onChangeText={setName} maxLength={200} />
      <Copy>Chọn các môn tại sân</Copy>
      {sportOptions.map((sport) => (
        <PrimaryButton
          key={sport.value}
          label={`${sports.includes(sport.value) ? '✓ ' : ''}${sport.label}`}
          variant="secondary"
          onPress={() =>
            setSports((current) =>
              current.includes(sport.value)
                ? current.filter((s) => s !== sport.value)
                : [...current, sport.value],
            )
          }
        />
      ))}
      <FormField
        label="Địa chỉ hoặc Plus Code"
        value={address}
        onChangeText={(value) => {
          ++version.current;
          setAddress(value);
          setPoint(null);
          setLocating(false);
          setError('');
        }}
      />
      {locating ? <Copy>Đang tìm vị trí theo địa chỉ…</Copy> : null}
      {error ? <Copy>{error}</Copy> : null}
      <LocationPickerMap
        point={{ ...(point ?? reference), label: name || 'Chọn vị trí sân' }}
        onChange={(latitude, longitude) => {
          ++version.current;
          setPoint({ latitude, longitude });
          setLocating(false);
          setError('');
        }}
      />
      <Copy>
        {point
          ? `Đã chọn vị trí: ${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`
          : 'Nhập địa chỉ hoặc chạm vào đúng vị trí sân trên bản đồ.'}
      </Copy>
      <FormField
        label="Điện thoại (tùy chọn)"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <FormField
        label="Ghi chú (tùy chọn)"
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={1000}
      />
      <PrimaryButton
        label="Gửi đề xuất"
        loading={busy}
        disabled={!point || locating || name.trim().length < 3 || !sports.length}
        onPress={() =>
          void run(async () => {
            await externalVenues.suggest({
              ...point!,
              name,
              sportTypes: sports,
              address,
              phone,
              note,
            });
            onClose();
          }, 'Đã gửi đề xuất. Sân sẽ hiện trên bản đồ sau khi được duyệt.')
        }
      />
    </ModalPanel>
  );
}

export function ExternalVenueDemandPanel({ venue }: { venue: ExternalVenue }) {
  const { externalVenues } = useApplication();
  const { user } = useSession();
  const userId = user?.userId;
  const router = useRouter();
  const { run, busy } = useAction();
  const remote = useRemote(
    useCallback(
      () => externalVenues.workspace.demand(venue.externalVenueId, !!userId),
      [externalVenues, venue.externalVenueId, userId],
    ),
  );
  return (
    <RemoteState remote={remote}>
      <Copy>
        {remote.data?.wantCount ?? 0} người muốn đặt online · {remote.data?.matchCount ?? 0} kèo đã
        chơi
      </Copy>
      {!venue.claimedVenueId ? (
        <PrimaryButton
          label={
            remote.data?.wanted ? '✓ Đã muốn đặt sân này online' : 'Tôi muốn đặt sân này online'
          }
          variant="secondary"
          disabled={!remote.data}
          loading={busy}
          onPress={() => {
            if (!user) {
              router.push({
                pathname: '/login',
                params: { redirect: `/player/claim/${encodeURIComponent(venue.externalVenueId)}` },
              });
              return;
            }
            void run(async () => {
              await externalVenues.workspace.want(venue.externalVenueId, !remote.data?.wanted);
              await remote.reload();
            });
          }}
        />
      ) : null}
    </RemoteState>
  );
}
