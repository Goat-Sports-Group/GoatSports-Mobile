import type { OwnerRepository } from './owner-repository';
import type { OwnerBooking } from './owner-booking';
import type { OwnerVenueCourt, CourtAvailabilityStatus } from './venue-owner-dashboard';

export function ownerCourtStatus(
  court: OwnerVenueCourt,
  bookings: OwnerBooking[],
  date: string,
  time: string,
): CourtAvailabilityStatus {
  if (!court.active) return 'INACTIVE';
  if (court.availabilityStatus === 'MAINTENANCE') return 'MAINTENANCE';
  if (
    bookings.some(
      (booking) =>
        booking.venueCourtId === court.venueCourtId &&
        booking.playDate === date &&
        ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'].includes(booking.status) &&
        booking.startTime.slice(0, 5) <= time &&
        booking.endTime.slice(0, 5) > time,
    )
  )
    return 'OCCUPIED';
  return court.availabilityStatus ?? 'AVAILABLE';
}

export async function loadOwnerCourtState(
  repository: OwnerRepository,
  venueId: string,
  date: string,
) {
  const courts = await repository.getCourts(venueId);
  const bookings: OwnerBooking[] = [];
  let page = 0,
    pages = 1;
  while (page < pages) {
    const result = await repository.getBookings({
      venueId,
      fromDate: date,
      toDate: date,
      page,
      size: 20,
    });
    bookings.push(...(result.result ?? []));
    pages = result.meta?.pages ?? 1;
    page++;
  }
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date());
  return courts.map((court) => ({
    ...court,
    availabilityStatus: ownerCourtStatus(court, bookings, date, time),
  }));
}
