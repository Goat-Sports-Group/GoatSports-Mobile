import { Linking } from 'react-native';
import type { SearchMapProps } from './venue-search-map-props';
import { PrimaryButton } from './ui';
import { Copy } from './feature-ui';
export type { SearchMapProps } from './venue-search-map-props';
export function VenueSearchMap({ center }: SearchMapProps) {
  return (
    <>
      <Copy>Bản đồ tương tác có trên ứng dụng Android và iOS.</Copy>
      <PrimaryButton
        label="Mở bản đồ địa điểm"
        variant="secondary"
        onPress={() =>
          void Linking.openURL(
            `https://www.google.com/maps/search/?api=1&query=${center.latitude},${center.longitude}`,
          )
        }
      />
    </>
  );
}
