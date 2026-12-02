import { Linking } from 'react-native';
import type { AreaBounds } from '@/application';
import { Copy } from './feature-ui';
import { PrimaryButton } from './ui';
export interface AreaPickerProps {
  area: AreaBounds | null;
  onView: (area: AreaBounds) => void;
}
export function AreaPicker({ area }: AreaPickerProps) {
  return (
    <>
      <Copy>
        Tìm địa danh để chọn khu vực nhập sân. Trên Android/iOS có thể kéo và phóng bản đồ để chọn
        khung.
      </Copy>
      {area ? (
        <PrimaryButton
          label="Xem khu vực trên bản đồ"
          variant="secondary"
          onPress={() =>
            void Linking.openURL(
              `https://www.google.com/maps/search/?api=1&query=${(area.north + area.south) / 2},${(area.west + area.east) / 2}`,
            )
          }
        />
      ) : null}
    </>
  );
}
