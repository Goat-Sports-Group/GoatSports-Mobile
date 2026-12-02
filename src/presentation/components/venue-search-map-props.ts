import type { ExternalVenue, GeoPoint, Venue, VenueViewport } from '@/application';
export interface SearchMapProps {
  externalVenues?: ExternalVenue[];
  onExternalVenue?: (id: string) => void;
  venues: Venue[];
  onVenue: (id: string) => void;
  onBounds: (bounds: VenueViewport) => void;
  center: GeoPoint;
  searchLocation?: boolean;
  radiusKm?: number;
  viewport?: VenueViewport;
  selectedVenueId?: string | null;
  selectedExternalVenueId?: string | null;
}
