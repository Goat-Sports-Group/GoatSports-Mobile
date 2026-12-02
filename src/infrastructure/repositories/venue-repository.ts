import type { GeocodingResult, VenuePage, VenueRepository, VenueSearchQuery } from '@/application';
import type { PublicVenueReview, Venue, TimeSlot } from '@/domain';
import type { HttpClient } from '../http/http-client';

const VENUE_PATH = '/venue-service/api/v1/venues';

export class HttpVenueRepository implements VenueRepository {
  constructor(private readonly http: HttpClient) {}

  searchLocations(query: string) {
    return this.http.getPublic<GeocodingResult[]>(`${VENUE_PATH}/geocoding/search`, { query });
  }
  reverseGeocode(latitude: number, longitude: number) {
    return this.http.getPublic<GeocodingResult>(`${VENUE_PATH}/geocoding/reverse`, {
      latitude,
      longitude,
    });
  }

  async search(query: VenueSearchQuery): Promise<VenuePage> {
    const response = await this.http.getPublic<VenuePage>(VENUE_PATH, query);
    return {
      ...response,
      items: await Promise.all((response.items ?? []).map((venue) => this.normalizeVenue(venue))),
    };
  }

  async getById(venueId: string): Promise<Venue> {
    return this.normalizeVenue(await this.http.getPublic<Venue>(`${VENUE_PATH}/${venueId}`));
  }

  getCourtSlots(courtId: string, date: string): Promise<TimeSlot[]> {
    return this.http.getPublic<TimeSlot[]>(`/venue-service/api/v1/venue-courts/${courtId}/slots`, {
      date,
    });
  }

  async getReviews(venueId: string, page = 0, size = 20): Promise<PublicVenueReview[]> {
    return (await this.getReviewPage(venueId, page, size)).items;
  }

  async getReviewPage(venueId: string, page = 0, size = 20) {
    const response = await this.http.getPublic<Partial<import('@/application').VenueReviewPage>>(
      `${VENUE_PATH}/${venueId}/reviews`,
      { page, size },
    );
    const items = response.items ?? [];
    return {
      items,
      page: response.page ?? page,
      pageSize: response.pageSize ?? size,
      total: response.total ?? items.length,
      totalPages: response.totalPages ?? (items.length === size ? page + 2 : page + 1),
    };
  }

  private async normalizeVenue(venue: Venue): Promise<Venue> {
    const imageUrls = await Promise.all(
      (venue.imageUrls ?? []).filter(Boolean).map(async (value) => {
        if (/^https?:\/\//i.test(value)) return value;
        try {
          return await this.http.getText('/storage-service/api/v1/files', { key: value });
        } catch {
          return '';
        }
      }),
    );
    return { ...venue, imageUrls: imageUrls.filter(Boolean) };
  }
}
