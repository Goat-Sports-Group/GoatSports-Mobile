import type { BookingRepository, CreateBookingRequest } from '@/application';
import { BookingStatus, type Booking } from '@/domain';

export function bookingPaymentOutcome(
  booking: Booking | null,
  paymentId: string,
): 'confirmed' | 'refunded' | 'unresolved' {
  if (booking?.depositPaymentId === paymentId || booking?.remainingPaymentId === paymentId)
    return 'confirmed';
  if (booking?.lateRefundPaymentId === paymentId) return 'refunded';
  return 'unresolved';
}

export function bookingRefundEstimate(booking: Booking, now = Date.now()) {
  const createdAt = Date.parse(booking.createdAt);
  const automatic =
    (booking.status === BookingStatus.PENDING_PAYMENT && !booking.depositPaymentId) ||
    (Number.isFinite(createdAt) && now >= createdAt && now <= createdAt + 3600000);
  const hoursBefore = Math.floor(
    (Date.parse(`${booking.playDate}T${booking.startTime}`) - now) / 3600000,
  );
  const policy = booking.cancellationPolicy;
  const percentage = automatic
    ? 100
    : !policy
      ? null
      : hoursBefore >= policy.fullRefundHoursBefore
        ? 100
        : hoursBefore >= policy.partialRefundHoursBefore
          ? policy.partialRefundPercentage
          : 0;
  return {
    automatic,
    percentage,
    amount:
      !booking.depositPaymentId || percentage === null
        ? 0
        : Math.round((booking.depositAmount * percentage) / 100),
  };
}

export class BookingUseCases {
  constructor(private readonly repository: BookingRepository) {}

  create(request: CreateBookingRequest) {
    return this.repository.create(request);
  }

  getById(bookingId: string) {
    return this.repository.getById(bookingId);
  }

  async resolvePayment(bookingId: string, paymentId: string, attempts = 12) {
    let booking: Booking | null = null;
    for (let attempt = 0; attempt < attempts; attempt++) {
      if (attempt) await new Promise<void>((resolve) => setTimeout(resolve, 1500));
      booking = await this.repository.getById(bookingId).catch(() => null);
      const kind = bookingPaymentOutcome(booking, paymentId);
      if (kind !== 'unresolved') return { kind, booking };
    }
    return { kind: 'unresolved' as const, booking };
  }

  getMyHistory(status?: string, page = 0, size = 20) {
    return this.repository.getMyHistory(status === 'ALL' ? undefined : status, page, size);
  }

  cancel(bookingId: string, reason: string) {
    const normalizedReason = reason.trim();
    if (!normalizedReason) throw new Error('Vui lòng nhập lý do hủy sân.');
    return this.repository.cancel(bookingId, normalizedReason);
  }

  getAdminHistory(query: Parameters<BookingRepository['getAdminHistory']>[0]) {
    return this.repository.getAdminHistory(query);
  }

  getAdminBooking(id: string) {
    return this.repository.getAdminBooking(id);
  }
}
