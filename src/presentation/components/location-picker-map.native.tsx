import MapView, { Marker } from 'react-native-maps';
import type { ChosenLocation } from '@/application';

export function LocationPickerMap({
  point,
  onChange,
}: {
  point: ChosenLocation;
  onChange: (latitude: number, longitude: number) => void;
}) {
  return (
    <MapView
      style={{ height: 260, borderRadius: 16 }}
      region={{
        latitude: point.latitude,
        longitude: point.longitude,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      }}
      onPress={(event) =>
        onChange(event.nativeEvent.coordinate.latitude, event.nativeEvent.coordinate.longitude)
      }
    >
      <Marker
        coordinate={point}
        title={point.label}
        draggable
        onDragEnd={(event) =>
          onChange(event.nativeEvent.coordinate.latitude, event.nativeEvent.coordinate.longitude)
        }
      />
    </MapView>
  );
}
