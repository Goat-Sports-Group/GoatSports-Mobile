import { useState } from 'react';
import { View } from 'react-native';
import { hasVenueLocation, venueSearchRequest, type VenueSearchQuery } from '@/application';
import { FormField, PrimaryButton, SegmentedControl } from './ui';
import { Copy, useAction } from './feature-ui';

export function VenueSearchFilters({
  query,
  onApply,
  onReset,
}: {
  query: VenueSearchQuery;
  onApply: (query: VenueSearchQuery) => void;
  onReset: () => void;
}) {
  const [city, setCity] = useState(query.city ?? '');
  const [district, setDistrict] = useState(query.district ?? '');
  const [min, setMin] = useState(query.minPrice == null ? '' : String(query.minPrice));
  const [max, setMax] = useState(query.maxPrice == null ? '' : String(query.maxPrice));
  const [rating, setRating] = useState(query.minRating == null ? '' : String(query.minRating));
  const [radius, setRadius] = useState(String(query.radiusKm ?? 10));
  const located = hasVenueLocation(query);
  const { run } = useAction();
  return (
    <>
      <FormField
        label="Tỉnh / Thành phố"
        placeholder="TP. Hồ Chí Minh"
        value={city}
        onChangeText={setCity}
      />
      <FormField
        label="Quận / Huyện / Phường"
        placeholder="Quận 1 hoặc Phú Nhuận"
        value={district}
        onChangeText={setDistrict}
      />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <FormField
            label="Giá từ (đ/giờ)"
            placeholder="50.000"
            value={min}
            onChangeText={setMin}
            keyboardType="numeric"
          />
        </View>
        <View style={{ flex: 1 }}>
          <FormField
            label="Giá tối đa (đ/giờ)"
            placeholder="300.000"
            value={max}
            onChangeText={setMax}
            keyboardType="numeric"
          />
        </View>
      </View>
      <Copy>Đánh giá tối thiểu</Copy>
      <SegmentedControl
        value={rating}
        options={[
          { value: '', label: 'Tất cả' },
          { value: '3', label: '3 ★' },
          { value: '4', label: '4 ★' },
          { value: '4.5', label: '4,5 ★' },
        ]}
        onChange={setRating}
      />
      <FormField
        label="Bán kính tìm kiếm (km)"
        value={radius}
        onChangeText={setRadius}
        keyboardType="decimal-pad"
        editable={located}
      />
      {!located ? <Copy>Chọn “Gần tôi” để tìm sân theo bán kính.</Copy> : null}
      <PrimaryButton
        label="Áp dụng bộ lọc"
        onPress={() =>
          void run(async () => {
            const number = (text: string) =>
              text.trim() ? Number(text.replace(/[.\s]/g, '').replace(',', '.')) : undefined;
            const next = {
              ...query,
              page: 0,
              city: city.trim() || undefined,
              district: district.trim() || undefined,
              minPrice: number(min),
              maxPrice: number(max),
              minRating: rating ? Number(rating) : undefined,
              radiusKm: located ? Number(radius.replace(',', '.')) : undefined,
            };
            if (located && next.radiusKm !== query.radiusKm) {
              next.northLatitude = undefined;
              next.southLatitude = undefined;
              next.eastLongitude = undefined;
              next.westLongitude = undefined;
            }
            venueSearchRequest(next);
            onApply(next);
          })
        }
      />
      <PrimaryButton label="Xóa tất cả bộ lọc" variant="ghost" onPress={onReset} />
    </>
  );
}
