import type { BookingRepository, CreateBookingRequest, PageResult } from '@/application';
import type { Booking, BookingCancellation } from '@/domain';
import type { OwnerBooking } from '@/application/owner/owner-booking';
import type { HttpClient } from '../http/http-client';

const BOOKINGS_PATH = '/venue-service/api/v1/bookings';

export class HttpBookingRepository implements BookingRepository {
  constructor(private readonly http: HttpClient) {}

  create(request: CreateBookingRequest): Promise<Booking> {
    return this.http.post<Booking>(BOOKINGS_PATH, request);
  }

  getById(bookingId: string): Promise<Booking> {
    return this.http.get<Booking>(`${BOOKINGS_PATH}/${bookingId}`);
  }

  getMyHistory(
    status: string | undefined,
    page: number,
    size: number,
  ): Promise<PageResult<Booking>> {
    return this.http.get<PageResult<Booking>>(`${BOOKINGS_PATH}/my-history`, {
      status,
      page,
      size,
    });
  }

  cancel(bookingId: string, reason: string): Promise<BookingCancellation> {
    return this.http.post<BookingCancellation>(`${BOOKINGS_PATH}/${bookingId}/cancel`, { reason });
  }

  getAdminHistory(
    query: Parameters<BookingRepository['getAdminHistory']>[0],
  ): Promise<PageResult<OwnerBooking>> {
    return this.http.get<PageResult<OwnerBooking>>('/venue-service/api/v1/admin/bookings', query);
  }

  getAdminBooking(id: string): Promise<OwnerBooking> {
    return this.http.get<OwnerBooking>(`/venue-service/api/v1/admin/bookings/${id}`);
  }
}
