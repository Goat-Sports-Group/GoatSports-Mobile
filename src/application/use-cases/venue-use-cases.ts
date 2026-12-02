import type { VenueRepository, VenueSearchQuery } from '@/application';
import { ApplicationError } from '../errors';
import { validCoordinates } from '../home-location';

export class VenueUseCases {
  constructor(private readonly repository: VenueRepository) {}

  searchLocations(query: string) {
    if (query.trim().length < 2) throw new ApplicationError('Nhập ít nhất 2 ký tự để tìm địa chỉ.');
    return this.repository.searchLocations(query.trim());
  }
  reverseGeocode(latitude: number, longitude: number) {
    if (!validCoordinates({ latitude, longitude }))
      throw new ApplicationError('Tọa độ không hợp lệ.');
    return this.repository.reverseGeocode(latitude, longitude);
  }

  search(query: VenueSearchQuery = {}) {
    return this.repository.search({ page: 0, size: 20, ...query });
  }

  getById(venueId: string) {
    return this.repository.getById(venueId);
  }

  getCourtSlots(courtId: string, date: string) {
    return this.repository.getCourtSlots(courtId, date);
  }

  getReviews(venueId: string, page = 0, size = 20) {
    return this.repository.getReviews(venueId, page, size);
  }
  getReviewPage(venueId: string, page = 0, size = 20) {
    return this.repository.getReviewPage(venueId, page, size);
  }
}
