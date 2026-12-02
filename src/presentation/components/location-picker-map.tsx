import { Linking } from 'react-native';
import type { ChosenLocation } from '@/application';
import { PrimaryButton } from './ui';

export function LocationPickerMap({
  point,
}: {
  point: ChosenLocation;
  onChange: (latitude: number, longitude: number) => void;
}) {
  return (
    <PrimaryButton
      label="Xem vị trí trên bản đồ"
      variant="secondary"
      onPress={() =>
        void Linking.openURL(
          `https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`,
        )
      }
    />
  );
}
