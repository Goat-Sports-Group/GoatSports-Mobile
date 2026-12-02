import { useCallback, useState } from 'react';
import type { PlayerCallVenue, GeoPoint } from '@/application';
import { useApplication } from '../providers/application-provider';
import { FormField, PrimaryButton, SegmentedControl } from './ui';
import { Copy } from './feature-ui';
import { ModalPanel } from './modal-panel';
import { RemoteState, useRemote } from './remote-data';
import { VenueSearchMap } from './venue-search-map';
export function PlayerCallVenuePicker({
  onSelect,
  onClose,
  sport,
}: {
  onSelect: (venue: PlayerCallVenue) => void;
  onClose: () => void;
  sport: string;
}) {
  const { venues, externalVenues, homeLocation } = useApplication();
  const [keyword, setKeyword] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'PARTNER' | 'EXTERNAL'>('PARTNER');
  const [point, setPoint] = useState<GeoPoint>({ latitude: 10.7769, longitude: 106.7009 });
  const [place, setPlace] = useState('');
  const [chosenPlace, setChosenPlace] = useState(false);
  const location = useRemote(useCallback(() => homeLocation.load(), [homeLocation]));
  const center = location.data && !chosenPlace ? location.data : point;
  const remote = useRemote(
    useCallback(async () => {
      if (kind === 'PARTNER')
        return (
          await venues.search({ keyword: query || undefined, sportType: sport, page: 0, size: 20 })
        ).items
          .filter((v) => v.latitude != null && v.longitude != null)
          .map((v): PlayerCallVenue => ({
            kind,
            venueId: v.venueId,
            name: v.name,
            latitude: v.latitude!,
            longitude: v.longitude!,
          }));
      const items = await externalVenues.search({
        south: center.latitude - 0.1,
        north: center.latitude + 0.1,
        west: center.longitude - 0.1,
        east: center.longitude + 0.1,
        keyword: query || undefined,
        sportType: sport,
      });
      return items.map((v): PlayerCallVenue => ({
        kind,
        venueId: v.externalVenueId,
        name: v.name,
        latitude: v.latitude,
        longitude: v.longitude,
      }));
    }, [kind, query, sport, center.latitude, center.longitude, venues, externalVenues]),
  );
  const choose = (id: string) => {
    const venue = remote.data?.find((v) => v.venueId === id);
    if (venue) {
      onSelect(venue);
      onClose();
    }
  };
  return (
    <ModalPanel visible title="Chọn sân cho bài tuyển người" onClose={onClose}>
      <SegmentedControl
        value={kind}
        onChange={setKind}
        options={[
          { value: 'PARTNER', label: 'Đặt online' },
          { value: 'EXTERNAL', label: 'Sân ngoài hệ thống' },
        ]}
      />
      <FormField label="Tên sân" value={keyword} onChangeText={setKeyword} />
      <PrimaryButton label="Tìm sân" onPress={() => setQuery(keyword.trim())} />
      {kind === 'EXTERNAL' ? (
        <>
          <FormField label="Khu vực / địa chỉ sân" value={place} onChangeText={setPlace} />
          <ResolvePlace
            query={place}
            onSelect={(point) => {
              setPoint(point);
              setChosenPlace(true);
            }}
          />
          <Copy>Tìm sân ngoài hệ thống trong khoảng 10 km quanh khu vực đã chọn.</Copy>
        </>
      ) : null}
      <RemoteState remote={remote}>
        <VenueSearchMap
          center={remote.data?.[0] ?? center}
          venues={[]}
          externalVenues={(remote.data ?? []).map((v) => ({
            externalVenueId: v.venueId,
            name: v.name,
            latitude: v.latitude,
            longitude: v.longitude,
            sportTypes: [sport],
            source: v.kind,
          }))}
          onVenue={choose}
          onExternalVenue={choose}
          onBounds={() => undefined}
        />
        {remote.data?.map((venue) => (
          <PrimaryButton
            key={venue.venueId}
            label={venue.name}
            variant="secondary"
            onPress={() => {
              onSelect(venue);
              onClose();
            }}
          />
        ))}
        {!remote.data?.length ? <Copy>Chưa tìm thấy sân. Thử tên hoặc khu vực khác.</Copy> : null}
      </RemoteState>
    </ModalPanel>
  );
}
function ResolvePlace({ query, onSelect }: { query: string; onSelect: (point: GeoPoint) => void }) {
  const { externalVenues } = useApplication();
  const [results, setResults] = useState<import('@/application').PlaceResult[]>([]);
  const [error, setError] = useState('');
  return (
    <>
      <PrimaryButton
        label="Tìm khu vực"
        variant="secondary"
        disabled={query.trim().length < 2}
        onPress={() => {
          setError('');
          void externalVenues.workspace
            .places(query.trim())
            .then(setResults)
            .catch(() => setError('Không tìm được khu vực. Vui lòng thử lại.'));
        }}
      />
      {results.map((place, index) => (
        <PrimaryButton
          key={index}
          label={place.address || place.title}
          variant="secondary"
          onPress={() => {
            onSelect(place);
            setResults([]);
          }}
        />
      ))}
      {error ? <Copy>{error}</Copy> : null}
    </>
  );
}
