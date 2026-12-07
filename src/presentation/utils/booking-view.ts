import { BookingStatus, type Booking, type BookingCancellation } from '@/application';

export type BookingTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export const bookingLabels: Record<BookingStatus, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  CHECKED_IN: 'Đã nhận sân',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  REFUND_PENDING: 'Chờ hoàn tiền',
  REFUNDED: 'Đã hoàn tiền',
  EXPIRED: 'Đã hết hạn',
  NO_SHOW: 'Không đến',
};

export function bookingTone(status: BookingStatus): BookingTone {
  if (status === BookingStatus.CONFIRMED) return 'success';
  if ([BookingStatus.PENDING_PAYMENT, BookingStatus.REFUND_PENDING].includes(status))
    return 'warning';
  if (status === BookingStatus.CANCELLED) return 'danger';
  if ([BookingStatus.CHECKED_IN, BookingStatus.REFUNDED].includes(status)) return 'info';
  return 'neutral';
}

export const cancellationLabels: Record<string, string> = {
  PENDING: 'Chờ xử lý',
  APPROVED: 'Đã chấp thuận',
  REJECTED: 'Bị từ chối',
  REFUND_AWAITING_CLAIM: 'Sẵn sàng nhận hoàn tiền',
  REFUND_AWAITING_BANK_ACCOUNT: 'Chờ liên kết ngân hàng',
  REFUND_PROCESSING: 'Đang hoàn tiền',
  REFUND_MANUAL_REVIEW: 'Chờ hoàn tiền thủ công',
  REFUNDED: 'Đã hoàn tiền',
  REFUND_FAILED: 'Cần xử lý thủ công',
};

export function cancellationTone(status: string): BookingTone {
  if (['PENDING', 'REFUND_AWAITING_CLAIM', 'REFUND_AWAITING_BANK_ACCOUNT'].includes(status))
    return 'warning';
  if (['REJECTED', 'REFUND_FAILED'].includes(status)) return 'danger';
  if (status === 'REFUNDED') return 'success';
  return 'info';
}

export function bookingMoneyLine(booking: Booking): {
  label: string;
  amount?: number;
  tone: BookingTone;
} {
  if (booking.status === BookingStatus.NO_SHOW)
    return { label: 'Không đến · mất cọc', amount: booking.depositAmount, tone: 'neutral' };
  const cancellation = booking.cancellation;
  if (cancellation) {
    if (cancellation.refundAmount > 0)
      return {
        label: cancellationLabels[cancellation.status] || 'Khoản hoàn tiền',
        amount: cancellation.refundAmount,
        tone: cancellationTone(cancellation.status),
      };
    return { label: 'Đã hủy · không hoàn cọc', tone: 'neutral' };
  }
  return { label: 'Tiền cọc', amount: booking.depositAmount, tone: 'neutral' };
}

export function bookingDepositLine(booking: Booking) {
  if (booking.status === BookingStatus.PENDING_PAYMENT)
    return { label: 'Tiền cọc cần thanh toán', amount: booking.depositAmount };
  if (
    [BookingStatus.CANCELLED, BookingStatus.EXPIRED].includes(booking.status) &&
    !booking.depositPaymentId
  )
    return { label: 'Chưa thanh toán cọc', amount: 0 };
  return { label: 'Đã cọc', amount: booking.depositAmount };
}

export function bookingDay(booking: Booking) {
  const [year, month, day] = booking.playDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function bookingCountdown(booking: Booking, now = Date.now()): string {
  if (!['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'].includes(booking.status)) return '';
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const days = Math.round((bookingDay(booking).getTime() - today.getTime()) / 86400000);
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Ngày mai';
  return days > 1 && days <= 30 ? `Còn ${days} ngày` : '';
}

export function canClaimBookingRefund(cancellation?: BookingCancellation): boolean {
  return (
    !!cancellation?.refundId &&
    ['REFUND_AWAITING_CLAIM', 'REFUND_AWAITING_BANK_ACCOUNT', 'REFUND_FAILED'].includes(
      cancellation.status,
    )
  );
}

export function bookingTicketNote(booking: Booking): { title: string; text: string } | null {
  if (booking.qrCode && ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(booking.status))
    return null;
  switch (booking.status) {
    case BookingStatus.PENDING_PAYMENT:
      return {
        title: 'Vé phát hành sau khi nhận tiền cọc',
        text: 'Thanh toán cọc trong thời gian giữ chỗ. Vé QR hiện ở đây khi hệ thống xác nhận khoản cọc.',
      };
    case BookingStatus.CANCELLED:
      return { title: 'Vé đã hủy', text: 'Lượt đặt này đã hủy nên vé không còn dùng để nhận sân.' };
    case BookingStatus.REFUND_PENDING:
    case BookingStatus.REFUNDED:
      return {
        title: 'Vé đã hủy để hoàn cọc',
        text: 'Theo dõi khoản hoàn bên dưới. Vé không còn dùng để nhận sân.',
      };
    case BookingStatus.NO_SHOW:
      return {
        title: 'Bạn không đến nhận sân',
        text: 'Lượt chơi đã hết giờ mà vé chưa được quét QR. Tiền cọc không được hoàn và khoản còn lại không thu.',
      };
    case BookingStatus.EXPIRED:
      return {
        title: 'Hết thời gian giữ chỗ',
        text: 'Khoản cọc chưa về kịp nên sân đã được nhả. Bạn có thể đặt lại khung giờ khác.',
      };
    default:
      return { title: 'Mã QR chưa sẵn sàng', text: 'Tải lại trạng thái vé sau ít phút.' };
  }
}
