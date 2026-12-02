import { useEffect, useRef, useState } from 'react';
import {
  getErrorMessage,
  validCoordinates,
  type ChosenLocation,
  type GeocodingResult,
} from '@/application';
import { useApplication } from '../providers/application-provider';
import { ModalPanel } from './modal-panel';
import { Copy, useAction } from './feature-ui';
import { FormField, PrimaryButton } from './ui';
import { LocationPickerMap } from './location-picker-map';
import { getDevicePosition } from '../utils/device-position';

export type HomeLocation = ChosenLocation & { accuracyKm: number | null };

export function HomeLocationPicker({
  value,
  onChange,
  restoreSaved = true,
  rememberSelection = true,
  autoLocate = false,
}: {
  value: HomeLocation | null;
  onChange: (point: HomeLocation) => void;
  restoreSaved?: boolean;
  rememberSelection?: boolean;
  autoLocate?: boolean;
}) {
  const { venues, homeLocation } = useApplication();
  const { run, busy } = useAction();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<HomeLocation | null>(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);
  const [searchError, setSearchError] = useState('');
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(autoLocate);
  const [locationRetry, setLocationRetry] = useState(0);
  const request = useRef(0);
  const touched = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    if (!restoreSaved && !autoLocate) return;
    let active = true;
    const tracker = request;
    void (async () => {
      try {
        const saved = restoreSaved ? await homeLocation.load().catch(() => null) : null;
        if (!active || touched.current) return;
        if (saved && locationRetry === 0) {
          onChangeRef.current({ ...saved, accuracyKm: null });
          return;
        }
        if (!autoLocate) return;
        setLocating(true);
        setLocationError('');
        const selected = await getDevicePosition();
        if (!active || touched.current) return;
        onChangeRef.current(selected);
        const address = await venues
          .reverseGeocode(selected.latitude, selected.longitude)
          .catch(() => null);
        if (active && !touched.current && address?.address)
          onChangeRef.current({ ...selected, label: address.address });
      } catch (error) {
        if (active && !touched.current) setLocationError(getErrorMessage(error));
      } finally {
        if (active) setLocating(false);
      }
    })();
    return () => {
      active = false;
      tracker.current++;
    };
  }, [homeLocation, restoreSaved, autoLocate, venues, locationRetry]);

  const resolveName = async (latitude: number, longitude: number, token: number) => {
    for (let attempt = 0; attempt < 2 && token === request.current; attempt++) {
      const result = await venues.reverseGeocode(latitude, longitude).catch(() => null);
      if (token !== request.current) return;
      if (result?.address) {
        setPending((current) =>
          current && current.latitude === latitude && current.longitude === longitude
            ? { ...current, label: result.address }
            : current,
        );
        return;
      }
    }
  };
  const choosePoint = (latitude: number, longitude: number) => {
    if (!validCoordinates({ latitude, longitude })) return;
    const token = ++request.current;
    setPending({ latitude, longitude, label: 'Vị trí đã chọn', accuracyKm: null });
    void resolveName(latitude, longitude, token);
  };
  const locateDevice = () =>
    run(async () => {
      const token = ++request.current;
      const point = await getDevicePosition();
      if (token !== request.current) return;
      setPending(point);
      void resolveName(point.latitude, point.longitude, token);
    });
  return (
    <>
      {!value && locationError ? <Copy>{locationError}</Copy> : null}
      {!value && autoLocate ? (
        <PrimaryButton
          label={locating ? 'Đang xác định vị trí' : 'Thử lại GPS'}
          variant="ghost"
          loading={locating}
          onPress={() => {
            touched.current = false;
            setLocationRetry((attempt) => attempt + 1);
          }}
        />
      ) : null}
      {value ? (
        <>
          <Copy>{value.label}</Copy>
          {value.accuracyKm != null ? (
            <Copy>
              Vị trí ước lượng theo mạng, sai số khoảng {value.accuracyKm} km. Chọn địa chỉ hoặc
              ghim lại để tìm sân chính xác hơn.
            </Copy>
          ) : null}
        </>
      ) : null}
      <PrimaryButton
        label={value ? 'Đổi vị trí tìm sân' : 'Chọn vị trí để gợi ý sân'}
        variant="secondary"
        onPress={() => {
          touched.current = true;
          request.current++;
          setPending(value);
          setQuery('');
          setSuggestions([]);
          setSearchError('');
          setOpen(true);
        }}
      />
      <ModalPanel
        visible={open}
        title="Chọn vị trí tìm sân"
        subtitle="Tìm địa chỉ hoặc dùng vị trí thiết bị"
        onClose={() => {
          if (!busy) {
            request.current++;
            setOpen(false);
          }
        }}
      >
        <PrimaryButton
          label="Dùng vị trí hiện tại"
          variant="secondary"
          loading={busy}
          onPress={() => void locateDevice()}
        />
        <FormField
          label="Địa chỉ, quận hoặc thành phố"
          value={query}
          onChangeText={(text) => {
            request.current++;
            setQuery(text);
            setSuggestions([]);
            setSearchError('');
          }}
        />
        <PrimaryButton
          label="Tìm địa chỉ"
          variant="secondary"
          disabled={query.trim().length < 2 || busy}
          onPress={() =>
            void run(async () => {
              const token = ++request.current;
              const results = await venues.searchLocations(query);
              if (token !== request.current) return;
              setSuggestions(results.filter(validCoordinates));
              setSearchError(
                results.length ? '' : 'Không tìm thấy địa chỉ phù hợp. Thử nhập chi tiết hơn.',
              );
            })
          }
        />
        {searchError ? <Copy>{searchError}</Copy> : null}
        {suggestions.map((item, index) => (
          <PrimaryButton
            key={index}
            label={item.address || item.title}
            variant="secondary"
            onPress={() => {
              request.current++;
              setPending({
                latitude: item.latitude,
                longitude: item.longitude,
                label: item.address || item.title,
                accuracyKm: null,
              });
              setSuggestions([]);
            }}
          />
        ))}
        {pending ? (
          <>
            <LocationPickerMap point={pending} onChange={choosePoint} />
            <Copy>{pending.label}</Copy>
            {pending.accuracyKm != null ? (
              <Copy>
                Vị trí ước lượng theo mạng, sai số khoảng {pending.accuracyKm} km. Địa chỉ này chỉ
                dùng tạm và sẽ không được ghi nhớ.
              </Copy>
            ) : rememberSelection ? (
              <Copy>Vị trí đã chọn sẽ được ghi nhớ trên thiết bị này.</Copy>
            ) : null}
            <PrimaryButton
              label="Dùng vị trí này"
              disabled={busy}
              onPress={() =>
                void run(async () => {
                  request.current++;
                  if (rememberSelection && pending.accuracyKm == null)
                    await homeLocation.save(pending);
                  onChange(pending);
                  setOpen(false);
                })
              }
            />
          </>
        ) : null}
      </ModalPanel>
    </>
  );
}
