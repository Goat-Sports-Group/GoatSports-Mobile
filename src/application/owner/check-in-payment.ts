import type { OwnerBooking } from './owner-booking';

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
