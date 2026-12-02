import { useCallback, useEffect, useRef, useState } from 'react';
import MapView, { Circle, Marker, type Region } from 'react-native-maps';
import { hasVenueViewport, validCoordinates } from '@/application';
import type { SearchMapProps } from './venue-search-map-props';
export type { SearchMapProps } from './venue-search-map-props';
export function VenueSearchMap({
  venues,
  externalVenues = [],
  onExternalVenue,
  onVenue,
  onBounds,
  center,
  searchLocation,
  radiusKm,
  viewport,
  selectedVenueId,
  selectedExternalVenueId,
}: SearchMapProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const readBounds = useCallback(async () => {
    try {
      const visible = await map.current?.getMapBoundaries();
      if (!visible) return;
      const bounds = {
        northLatitude: visible.northEast.latitude,
        southLatitude: visible.southWest.latitude,
        eastLongitude: visible.northEast.longitude,
        westLongitude: visible.southWest.longitude,
      };
      if (hasVenueViewport(bounds)) onBounds(bounds);
    } catch {
      /* Region events still update bounds if the native map is not ready. */
    }
  }, [onBounds]);
  const points = venues.filter(
    (v) =>
      v.latitude != null &&
      v.longitude != null &&
      validCoordinates({ latitude: v.latitude, longitude: v.longitude }),
  );
  // External pins do not change the camera: moving the map reloads these pins.
  const cameraKey = JSON.stringify({
    center,
    searchLocation,
    radiusKm,
    viewport,
    points: points.map((v) => ({ latitude: v.latitude!, longitude: v.longitude! })),
  });
  useEffect(() => {
    if (!ready) return;
    const camera: {
      center: SearchMapProps['center'];
      searchLocation?: boolean;
      radiusKm?: number;
      viewport?: SearchMapProps['viewport'];
      points: SearchMapProps['center'][];
    } = JSON.parse(cameraKey);
    if (camera.viewport) {
      map.current?.fitToCoordinates(
        [
          { latitude: camera.viewport.northLatitude, longitude: camera.viewport.eastLongitude },
          { latitude: camera.viewport.southLatitude, longitude: camera.viewport.westLongitude },
        ],
        { edgePadding: { top: 20, bottom: 20, left: 20, right: 20 }, animated: true },
      );
    } else if (!camera.searchLocation && camera.points.length > 1) {
      map.current?.fitToCoordinates(camera.points, {
        edgePadding: { top: 50, bottom: 50, left: 50, right: 50 },
        animated: true,
      });
    } else {
      const latitudeDelta = Math.min(170, Math.max(0.02, ((camera.radiusKm ?? 5) * 2.5) / 111));
      map.current?.animateToRegion(
        {
          ...camera.center,
          latitudeDelta,
          longitudeDelta: Math.min(
            350,
            latitudeDelta / Math.max(0.1, Math.cos((camera.center.latitude * Math.PI) / 180)),
          ),
        },
        300,
      );
    }
    // Some providers omit region-complete after programmatic camera changes.
    const settled = setTimeout(() => void readBounds(), 500);
    return () => clearTimeout(settled);
  }, [cameraKey, ready, readBounds]);
  const changed = (r: Region) =>
    onBounds({
      northLatitude: Math.min(90, r.latitude + r.latitudeDelta / 2),
      southLatitude: Math.max(-90, r.latitude - r.latitudeDelta / 2),
      eastLongitude: Math.min(180, r.longitude + r.longitudeDelta / 2),
      westLongitude: Math.max(-180, r.longitude - r.longitudeDelta / 2),
    });
  return (
    <MapView
      ref={map}
      style={{ height: 300, borderRadius: 16 }}
      initialRegion={{ ...center, latitudeDelta: 0.12, longitudeDelta: 0.12 }}
      onMapReady={() => setReady(true)}
      onMapLoaded={() => void readBounds()}
      onRegionChangeComplete={changed}
    >
      {searchLocation ? (
        <Marker coordinate={center} title="Tâm tìm kiếm" pinColor="#2563eb" />
      ) : null}
      {searchLocation && radiusKm && radiusKm < 20_050 ? (
        <Circle
          center={center}
          radius={radiusKm * 1000}
          strokeColor="#059669"
          fillColor="rgba(5,150,105,0.08)"
        />
      ) : null}
      {points.map((v) => (
        <Marker
          key={v.venueId}
          coordinate={{ latitude: v.latitude!, longitude: v.longitude! }}
          title={v.name}
          description={v.address}
          pinColor={v.venueId === selectedVenueId ? '#f59e0b' : '#059669'}
          onPress={() => onVenue(v.venueId)}
        />
      ))}
      {externalVenues.filter(validCoordinates).map((v) => (
        <Marker
          key={`external:${v.externalVenueId}`}
          coordinate={{ latitude: v.latitude, longitude: v.longitude }}
          title={v.name}
          description="Sân ngoài hệ thống · Xem thông tin"
          pinColor={v.externalVenueId === selectedExternalVenueId ? '#f59e0b' : '#94a3b8'}
          onPress={() => onExternalVenue?.(v.externalVenueId)}
        />
      ))}
    </MapView>
  );
}
