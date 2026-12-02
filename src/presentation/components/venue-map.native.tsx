import { OwnerApplicationStatus, type VenueMapMarker } from '@/application';
import MapView, { Marker } from 'react-native-maps';
import { StyleSheet } from 'react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { radius, useTheme, type ThemeColors } from '../theme/theme';

function markerColor(status: OwnerApplicationStatus, colors: ThemeColors): string {
  if (status === OwnerApplicationStatus.PENDING) return colors.warning;
  if (status === OwnerApplicationStatus.REJECTED) return colors.danger;
  return colors.primary;
}

export function VenueMap({ markers }: { markers: VenueMapMarker[] }) {
  const { colors } = useTheme();
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const visible = useMemo(
    () =>
      markers.filter(
        (marker) =>
          Number.isFinite(marker.latitude) &&
          Number.isFinite(marker.longitude) &&
          Math.abs(marker.latitude) <= 90 &&
          Math.abs(marker.longitude) <= 180,
      ),
    [markers],
  );
  const coordinates = useMemo(
    () => visible.map(({ latitude, longitude }) => ({ latitude, longitude })),
    [visible],
  );
  useEffect(() => {
    if (!ready || !coordinates.length) return;
    map.current?.fitToCoordinates(coordinates, {
      edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
      animated: false,
    });
  }, [coordinates, ready]);
  return (
    <MapView
      ref={map}
      onMapReady={() => setReady(true)}
      style={styles.map}
      initialRegion={{
        latitude: visible[0]?.latitude ?? 10.776,
        longitude: visible[0]?.longitude ?? 106.7009,
        latitudeDelta: 0.18,
        longitudeDelta: 0.18,
      }}
      toolbarEnabled={false}
      showsUserLocation={false}
    >
      {visible.map((marker) => (
        <Marker
          key={marker.applicationId}
          coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
          pinColor={markerColor(marker.status, colors)}
          title={marker.businessName}
          description={`${marker.ownerName} · ${marker.addressText}${marker.isFallback ? ' · Vị trí ước tính' : ''}`}
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { width: '100%', height: 260, borderRadius: radius.md, overflow: 'hidden' },
});
