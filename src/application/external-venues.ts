export interface GeoPoint {
  latitude: number;
  longitude: number;
}
export interface AreaBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}
export interface ExternalVenue extends GeoPoint {
  externalVenueId: string;
  name: string;
  sportTypes: string[];
  address?: string | null;
  phone?: string | null;
  website?: string | null;
  openingHours?: string | null;
  source: string;
  claimedVenueId?: string | null;
}
export interface ExternalVenueDemand {
  wantCount: number;
  wanted: boolean;
  matchCount: number;
}
export interface VenueSuggestionRequest extends GeoPoint {
  name: string;
  sportTypes: string[];
  address?: string | null;
  phone?: string | null;
  note?: string | null;
}
export interface VenueSuggestion extends VenueSuggestionRequest {
  suggestionId: string;
  suggestedBy: string;
  createdAt: string;
  nearby: { name: string; distanceMeters: number; partner: boolean }[];
}
export interface ExternalRegion {
  region: string;
  venueCount: number;
  lastImportedAt: string;
}
export interface VenueImportRequest extends AreaBounds {
  region: string;
}
export interface VenueImportStatus {
  region: string;
  state: 'RUNNING' | 'SUCCEEDED' | 'PARTIAL' | 'FAILED';
  doneTiles: number;
  totalTiles: number;
  failedTiles: number;
  savedCount: number;
  startedAt: string;
  finishedAt: string | null;
}
export interface PotentialVenue {
  venue: ExternalVenue;
  region: string;
  wantCount: number;
  matchCount: number;
  inviteCount: number;
  lastInvitedAt: string | null;
}
export interface ExternalClaimReview {
  venue: ExternalVenue;
  region: string;
  distanceMeters: number | null;
  farAway: boolean;
  wantCount: number;
  matchCount: number;
  otherPendingClaims: number;
}
export interface PlaceResult extends GeoPoint {
  title: string;
  address: string;
  bounds?: AreaBounds | null;
}
export interface ExternalList<T> {
  items: T[];
  total: number;
  pages: number;
}
export interface ExternalVenueRepository {
  search(query: AreaBounds & { keyword?: string; sportType?: string }): Promise<ExternalVenue[]>;
  get(id: string): Promise<ExternalVenue>;
  demand(id: string, authenticated: boolean): Promise<ExternalVenueDemand>;
  want(id: string, wanted: boolean): Promise<ExternalVenueDemand>;
  suggest(request: VenueSuggestionRequest): Promise<{ suggestionId: string }>;
  regions(): Promise<ExternalRegion[]>;
  importArea(request: VenueImportRequest): Promise<void>;
  importStatus(): Promise<VenueImportStatus | null>;
  regionVenues(region: string, page: number): Promise<ExternalList<ExternalVenue>>;
  deleteRegion(region: string): Promise<number>;
  suggestions(page: number): Promise<ExternalList<VenueSuggestion>>;
  suggestionCount(): Promise<number>;
  approve(id: string): Promise<ExternalVenue>;
  reject(id: string, reason: string | null): Promise<void>;
  potential(page: number): Promise<ExternalList<PotentialVenue>>;
  recordInvite(id: string): Promise<{ inviteCount: number; lastInvitedAt: string }>;
  claimReview(applicationId: string): Promise<ExternalClaimReview | null>;
  places(query: string): Promise<PlaceResult[]>;
}
