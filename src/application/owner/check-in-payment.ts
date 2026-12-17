import type { OwnerBooking } from './owner-booking';
import type { OwnerCheckInResult, PaymentCollectionMode } from './owner-check-in';

export function canConfirmCheckIn(result: OwnerCheckInResult) {
  return result.checkInEligible !== false && !result.checkIn;
}

export function checkInPaymentModes(result: OwnerCheckInResult): PaymentCollectionMode[] {
  if (!canConfirmCheckIn(result)) return [];
  return result.outstandingAmount > 0 ? ['CASH', 'ONLINE'] : ['NONE'];
}

/** remainingAmount is the scheduled balance, even after a successful payment. */
export function outstandingBookingAmount(booking: OwnerBooking) {
  return remainingPaymentReceived(booking) ? 0 : Math.max(0, booking.remainingAmount);
}

export function remainingPaymentReceived(booking: OwnerBooking) {
  return (
    booking.remainingAmount <= 0 ||
    !!booking.remainingPaymentId ||
    (booking.payments ?? []).some(
      (payment) => payment.purpose === 'BOOKING_REMAINING' && payment.status === 'SUCCEEDED',
    )
  );
}

export function pendingRemainingPaymentIds(booking: OwnerBooking, currentId?: string) {
  return [
    ...new Set([
      ...(booking.payments ?? [])
        .filter(
          (payment) =>
            payment.purpose === 'BOOKING_REMAINING' &&
            ['CREATED', 'PENDING'].includes(payment.status),
        )
        .map((payment) => payment.paymentId),
      ...(currentId ? [currentId] : []),
    ]),
  ];
}
