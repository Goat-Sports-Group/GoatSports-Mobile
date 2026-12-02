export interface ChosenLocation {
  latitude: number;
  longitude: number;
  label: string;
}
export interface GeocodingResult {
  latitude: number;
  longitude: number;
  title: string;
  address: string;
}
export interface HomeLocationStore {
  load(): Promise<ChosenLocation | null>;
  save(location: ChosenLocation): Promise<void>;
}
export function validCoordinates(point: { latitude: number; longitude: number }): boolean {
  return (
    Number.isFinite(point.latitude) &&
    Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.longitude) <= 180
  );
}
export function coarseAccuracyKm(accuracy: number | null | undefined): number | null {
  return accuracy != null && Number.isFinite(accuracy) && accuracy > 1500
    ? Math.round(accuracy / 100) / 10
    : null;
}
