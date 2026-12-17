import type { OwnerBooking } from './owner-booking';
import type { OwnerRepository } from './owner-repository';

export async function loadCheckInDayBookings(
  repository: Pick<OwnerRepository, 'getBookings'>,
  date: string,
) {
  const bookings: OwnerBooking[] = [];
  let page = 0,
    pages = 1;
  while (page < pages) {
    const response = await repository.getBookings({ fromDate: date, toDate: date, page, size: 20 });
    bookings.push(...response.result);
    pages = response.meta?.pages ?? 1;
    page++;
  }
  return bookings.sort(
    (left, right) =>
      left.startTime.localeCompare(right.startTime) ||
      left.courtName.localeCompare(right.courtName, 'vi') ||
      left.bookingCode.localeCompare(right.bookingCode),
  );
}
