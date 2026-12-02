import type { Booking, Venue, TimeSlot } from '@/domain';
import { ApplicationError } from './errors';
import { venueBookingRequest, venueSlotAvailable, venueSlotEstimate } from './venue-detail';
import type { BookingUseCases } from './use-cases/booking-use-cases';
import type { VenueUseCases } from './use-cases/venue-use-cases';

export function bookingCheckoutCosts(slot: TimeSlot, booking?: Booking | null) {
  const estimate = venueSlotEstimate(slot);
  const total = booking?.totalPrice ?? estimate.total;
  const deposit = booking?.depositAmount ?? (total == null ? null : total * 0.3);
  return {
    hours: estimate.hours,
    total,
    deposit,
    remaining:
      booking?.remainingAmount ?? (total == null || deposit == null ? null : total - deposit),
  };
}

/** Keep a successfully created hold when registration or payment needs a retry. */
export class VenueCheckoutSession {
  booking: Booking | null = null;
  private registered = false;
  private pending: Promise<Booking> | null = null;
  constructor(
    private readonly selection: {
      venue: Venue;
      courtId: string;
      date: string;
      slot: TimeSlot;
      matchmakingSessionId?: string;
    },
    private readonly dependencies: {
      venues: Pick<VenueUseCases, 'getById' | 'getCourtSlots'>;
      bookings: Pick<BookingUseCases, 'create'>;
      registerMatch: (sessionId: string, bookingId: string) => Promise<unknown>;
    },
  ) {}

  prepare(): Promise<Booking> {
    if (this.pending) return this.pending;
    this.pending = this.prepareOnce().finally(() => {
      this.pending = null;
    });
    return this.pending;
  }
  private async prepareOnce(): Promise<Booking> {
    const { venue, courtId, date, slot, matchmakingSessionId } = this.selection;
    const { venues, bookings, registerMatch } = this.dependencies;
    if (!this.booking) {
      const [freshVenue, slots] = await Promise.all([
        venues.getById(venue.venueId),
        venues.getCourtSlots(courtId, date),
      ]);
      const fresh = slots.find((s) => s.timeSlotId === slot.timeSlotId);
      if (!fresh || !venueSlotAvailable(fresh, date))
        throw new ApplicationError('Khung giờ vừa thay đổi hoặc đã được đặt. Vui lòng chọn lại.');
      if (
        fresh.pricePerHour !== slot.pricePerHour ||
        fresh.startTime !== slot.startTime ||
        fresh.endTime !== slot.endTime
      )
        throw new ApplicationError(
          'Giá hoặc giờ chơi vừa được cập nhật. Vui lòng chọn lại khung giờ.',
        );
      const created = await bookings.create(
        venueBookingRequest(freshVenue, courtId, date, fresh, matchmakingSessionId),
      );
      if (!created?.bookingId)
        throw new ApplicationError('Venue Service chưa trả thông tin đơn đặt sân.');
      this.booking = created;
    }
    if (matchmakingSessionId && !this.registered) {
      await registerMatch(matchmakingSessionId, this.booking.bookingId);
      this.registered = true;
    }
    return this.booking;
  }
}
