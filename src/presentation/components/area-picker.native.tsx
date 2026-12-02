import { useEffect, useRef } from 'react';
import MapView, { Polygon, type Region } from 'react-native-maps';
import type { AreaPickerProps } from './area-picker';
export function AreaPicker({ area, onView }: AreaPickerProps) {
  const map = useRef<MapView>(null);
  useEffect(() => {
    if (area)
      map.current?.animateToRegion(
        {
          latitude: (area.north + area.south) / 2,
          longitude: (area.east + area.west) / 2,
          latitudeDelta: area.north - area.south,
          longitudeDelta: area.east - area.west,
        },
        300,
      );
  }, [area]);
  const changed = (view: Region) =>
    onView({
      south: view.latitude - view.latitudeDelta / 2,
      north: view.latitude + view.latitudeDelta / 2,
      west: view.longitude - view.longitudeDelta / 2,
      east: view.longitude + view.longitudeDelta / 2,
    });
  return (
    <MapView
      ref={map}
      style={{ height: 300, borderRadius: 16 }}
      initialRegion={{
        latitude: 10.7769,
        longitude: 106.7009,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      }}
      onRegionChangeComplete={changed}
    >
      {area ? (
        <Polygon
          coordinates={[
            { latitude: area.south, longitude: area.west },
            { latitude: area.north, longitude: area.west },
            { latitude: area.north, longitude: area.east },
            { latitude: area.south, longitude: area.east },
          ]}
          strokeColor="#059669"
          fillColor="rgba(5,150,105,0.15)"
        />
      ) : null}
    </MapView>
  );
}
