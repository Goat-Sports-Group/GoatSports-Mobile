import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { OwnerBooking } from '@/application/owner/owner-booking';
import { outstandingBookingAmount } from '@/application/owner/check-in-payment';
import { AppIcon } from './app-icon';
import { StatusBadge } from './ui';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';
import { formatCurrency, formatDate, formatDateTime, formatTime } from '../utils/formatters';
import { bookingSourceLabel, statusLabel } from '../utils/labels';

/** The same information and ordering as the web booking/reconciliation dialogs. */
export function OwnerBookingSummary({
  booking,
  outstandingAmount = outstandingBookingAmount(booking),
  badge,
  detailedPayments = false,
}: {
  booking: OwnerBooking;
  outstandingAmount?: number;
  badge?: ReactNode;
  detailedPayments?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={styles.content}>
      <View style={styles.summary}>
        {badge ?? <StatusBadge label={booking.status} />}
        <Text selectable style={styles.code}>
          {booking.bookingCode}
        </Text>
        <Text style={styles.text}>
          {booking.customerName?.trim() || booking.walkInCustomerName?.trim() || 'Khách đặt sân'}
        </Text>
        <Text selectable style={styles.muted}>
          {booking.customerPhone?.trim() ||
            booking.walkInCustomerPhone?.trim() ||
            'Chưa có số điện thoại'}
        </Text>
        <View style={styles.slot}>
          <Text style={styles.heading}>{booking.courtName}</Text>
          <Text style={styles.muted}>{booking.venueName}</Text>
          <Text style={styles.text}>
            {formatDate(booking.playDate)} · {formatTime(booking.startTime)} –{' '}
            {formatTime(booking.endTime)}
          </Text>
          <Text style={styles.muted}>{bookingSourceLabel(booking.source)}</Text>
        </View>
      </View>
      <View style={styles.money}>
        {[
          ['Tổng tiền', booking.totalPrice],
          ['Tiền cọc', booking.depositAmount],
          ['Còn chưa thanh toán', outstandingAmount],
        ].map(([label, amount]) => (
          <View key={label} style={styles.moneyRow}>
            <Text style={styles.muted}>{label}</Text>
            <Text style={styles.amount}>{formatCurrency(Number(amount))}</Text>
          </View>
        ))}
      </View>
      <View style={styles.payments}>
        <View style={styles.sectionHeading}>
          <AppIcon name="bank" size={19} color={colors.primary} />
          <Text style={styles.heading}>Thông tin thanh toán</Text>
        </View>
        {!(booking.payments ?? []).length ? (
          <Text style={styles.muted}>Đơn đặt sân chưa phát sinh giao dịch thanh toán.</Text>
        ) : (
          booking.payments.map((payment) => (
            <View key={payment.paymentId} style={styles.paymentRow}>
              <View style={styles.paymentCopy}>
                <Text style={styles.text}>
                  {payment.purpose === 'BOOKING_DEPOSIT' ? 'Tiền cọc' : 'Tiền còn lại'}
                </Text>
                <Text style={styles.amount}>{formatCurrency(payment.amount)}</Text>
                {detailedPayments ? (
                  <Text style={styles.muted}>
                    {payment.method === 'CASH' || payment.provider === 'MANUAL'
                      ? 'Tiền mặt'
                      : payment.provider === 'PAYOS'
                        ? 'Chuyển khoản payOS'
                        : 'Thanh toán'}{' '}
                    · {formatDateTime(payment.paidAt || payment.createdAt)}
                  </Text>
                ) : null}
              </View>
              <StatusBadge
                label={statusLabel(payment.status)}
                tone={
                  payment.status === 'SUCCEEDED'
                    ? 'success'
                    : ['FAILED', 'CANCELLED', 'EXPIRED'].includes(payment.status)
                      ? 'danger'
                      : 'warning'
                }
              />
            </View>
          ))
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    content: { gap: 18 },
    summary: { gap: 6 },
    code: { fontFamily: fonts.bold, fontSize: 25, color: colors.primary, marginTop: 4 },
    text: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, color: colors.text },
    muted: {
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 20,
      color: colors.textMuted,
      flexShrink: 1,
    },
    heading: { fontFamily: fonts.bold, fontSize: 15, color: colors.text, flexShrink: 1 },
    slot: { gap: 5, marginTop: 10, paddingTop: 12, borderTopWidth: 1, borderColor: colors.border },
    money: { borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 14 },
    moneyRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 11,
    },
    amount: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
    payments: { gap: 10 },
    sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    paymentRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingTop: 12,
      borderTopWidth: 1,
      borderColor: colors.border,
    },
    paymentCopy: { gap: 5 },
  });
