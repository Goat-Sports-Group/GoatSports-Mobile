import type {
  ExternalVenueRepository,
  ExternalList,
  AreaBounds,
  ExternalVenue,
  VenueImportRequest,
  VenueSuggestionRequest,
} from '@/application/external-venues';
import type { HttpClient } from '../http/http-client';
const PUBLIC = '/venue-service/api/v1/venues';
const ADMIN = '/venue-service/api/v1/admin/external-venues';
export class HttpExternalVenueRepository implements ExternalVenueRepository {
  constructor(private readonly http: HttpClient) {}
  search(query: AreaBounds & { keyword?: string; sportType?: string }) {
    return this.http.getPublic<ExternalVenue[]>(`${PUBLIC}/external`, query);
  }
  get(id: string) {
    return this.http.getPublic<ExternalVenue>(`${PUBLIC}/external/${encodeURIComponent(id)}`);
  }
  demand(id: string, authenticated: boolean) {
    const path = `${PUBLIC}/external/${encodeURIComponent(id)}/demand`;
    return authenticated
      ? this.http.get<import('@/application/external-venues').ExternalVenueDemand>(path)
      : this.http.getPublic<import('@/application/external-venues').ExternalVenueDemand>(path);
  }
  want(id: string, wanted: boolean) {
    const path = `${PUBLIC}/external/${encodeURIComponent(id)}/want`;
    return wanted
      ? this.http.put<import('@/application/external-venues').ExternalVenueDemand>(path, null)
      : this.http.delete<import('@/application/external-venues').ExternalVenueDemand>(path);
  }
  suggest(request: VenueSuggestionRequest) {
    return this.http.post<{ suggestionId: string }>(`${PUBLIC}/external/suggestions`, request);
  }
  regions() {
    return this.http.get<import('@/application/external-venues').ExternalRegion[]>(
      `${ADMIN}/summary`,
    );
  }
  importArea(request: VenueImportRequest) {
    return this.http.post<void>(`${ADMIN}/import`, request);
  }
  async importStatus() {
    return (
      (await this.http.get<import('@/application/external-venues').VenueImportStatus | null>(
        `${ADMIN}/import-status`,
      )) ?? null
    );
  }
  regionVenues(region: string, page: number) {
    return this.list<ExternalVenue>(ADMIN, page, { region });
  }
  async deleteRegion(region: string) {
    return (await this.http.delete<{ deleted: number }>(ADMIN, { region })).deleted;
  }
  suggestions(page: number) {
    return this.list<import('@/application/external-venues').VenueSuggestion>(
      `${ADMIN}/suggestions`,
      page,
    );
  }
  async suggestionCount() {
    return (await this.http.get<{ pending: number }>(`${ADMIN}/suggestions/count`)).pending;
  }
  approve(id: string) {
    return this.http.post<ExternalVenue>(
      `${ADMIN}/suggestions/${encodeURIComponent(id)}/approve`,
      null,
    );
  }
  reject(id: string, reason: string | null) {
    return this.http.post<void>(`${ADMIN}/suggestions/${encodeURIComponent(id)}/reject`, {
      reason,
    });
  }
  potential(page: number) {
    return this.list<import('@/application/external-venues').PotentialVenue>(
      `${ADMIN}/potential`,
      page,
    );
  }
  recordInvite(id: string) {
    return this.http.post<{ inviteCount: number; lastInvitedAt: string }>(
      `${ADMIN}/${encodeURIComponent(id)}/invites`,
      null,
    );
  }
  async claimReview(id: string) {
    return (
      (await this.http.get<import('@/application/external-venues').ExternalClaimReview | null>(
        `/venue-service/api/v1/admin/owner-applications/${encodeURIComponent(id)}/external-venue-claim`,
      )) ?? null
    );
  }
  places(query: string) {
    return this.http.getPublic<import('@/application/external-venues').PlaceResult[]>(
      `${PUBLIC}/geocoding/search`,
      { query },
    );
  }
  private async list<T>(path: string, page: number, filters = {}): Promise<ExternalList<T>> {
    const data = await this.http.get<{ result: T[]; meta: { total: number; pages: number } }>(
      path,
      { ...filters, page, size: 20 },
    );
    return { items: data.result ?? [], total: data.meta?.total ?? 0, pages: data.meta?.pages ?? 0 };
  }
}
