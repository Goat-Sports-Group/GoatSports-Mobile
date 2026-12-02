import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  VenueCheckoutSession,
  bookingCheckoutCosts,
  getErrorMessage,
  venueFullAddress,
  type Booking,
  type Venue,
  type VenueCourt,
  type TimeSlot,
} from '@/application';
import { useApplication } from '../providers/application-provider';
import { useToast } from '../providers/toast-provider';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';
import { formatCurrency, formatTime } from '../utils/formatters';
import { AppIcon } from './app-icon';
import { Copy, Title, sportOptions } from './feature-ui';
import { Card, PrimaryButton } from './ui';
import { ModalPanel } from './modal-panel';
import { BookingPayment } from './booking-payment';

export function VenueCheckout({
  venue,
  court,
  date,
  slot,
  matchmakingSessionId,
  onClose,
  onBooking,
  onRefresh,
}: {
  venue: Venue;
  court: VenueCourt;
  date: string;
  slot: TimeSlot;
  matchmakingSessionId?: string;
  onClose: () => void;
  onBooking: (id: string) => void;
  onRefresh: () => void;
}) {
  const { venues, bookings, social } = useApplication();
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { showToast } = useToast();
  const router = useRouter();
  const [checkout] = useState(
    () =>
      new VenueCheckoutSession(
        {
          venue,
          courtId: court.venueCourtId,
          date,
          slot,
          matchmakingSessionId,
        },
        {
          venues,
          bookings,
          registerMatch: (sessionId, bookingId) =>
            social.workspace.registerMatchBooking(sessionId, bookingId),
        },
      ),
  );
  const [booking, setBooking] = useState<Booking | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const lock = useRef(false);
  const costs = bookingCheckoutCosts(slot, booking);
  const terminal = ['SUCCEEDED', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUNDED'].includes(status);
  const submit = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      setBooking(await checkout.prepare());
      setReady(true);
    } catch (e) {
      setBooking(checkout.booking);
      const message = getErrorMessage(e);
      setError(message);
      if (
        !checkout.booking &&
        (/chọn lại|tạm ngưng|chọn sân khác/.test(message) ||
          (e as { statusCode?: number }).statusCode === 409)
      )
        setInvalid(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const syncMatch = async (next: 'BOOKED' | 'CANCELLED') => {
    if (!matchmakingSessionId) return;
    try {
      await social.workspace.updateMatchProposal(matchmakingSessionId, { status: next });
    } catch {
      showToast('Trạng thái kèo chưa kịp đồng bộ. Mở lại kèo để kiểm tra.', 'error');
    }
  };
  const cancelled = async () => {
    await syncMatch('CANCELLED');
    onRefresh();
    onClose();
  };
  const openBooking = () => {
    if (!booking) return;
    onClose();
    if (matchmakingSessionId)
      router.push({
        pathname: '/player/bookings/[id]',
        params: { id: booking.bookingId, matchmakingSessionId },
      });
    else onBooking(booking.bookingId);
  };
  const cancelHeld = async () => {
    if (!booking || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await bookings.cancel(booking.bookingId, 'Người dùng hủy tại màn hình thanh toán.');
      await cancelled();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <ModalPanel
      visible
      title="Xác nhận và thanh toán cọc"
      subtitle="Kiểm tra thông tin trước khi GOAT SPORTS giữ chỗ và chuyển khoản."
      closeDisabled={busy || paymentBusy || (!!booking && !terminal)}
      contentKey={ready ? 'payment' : 'selection'}
      onClose={() => {
        if (booking) onRefresh();
        onClose();
      }}
      footer={
        !ready ? (
          <View style={{ gap: 8 }}>
            <PrimaryButton
              label={
                invalid ? 'Chọn khung giờ khác' : booking ? 'Thử lại thanh toán' : 'Thanh toán'
              }
              loading={busy}
              disabled={costs.deposit == null || costs.deposit <= 0}
              onPress={() => {
                if (invalid) {
                  onRefresh();
                  onClose();
                } else void submit();
              }}
            />
            <PrimaryButton
              label={booking ? 'Hủy đơn giữ chỗ' : 'Hủy'}
              variant="ghost"
              disabled={busy}
              onPress={() => {
                if (booking) setCancelOpen(true);
                else onClose();
              }}
            />
          </View>
        ) : terminal ? (
          <View style={{ gap: 8 }}>
            <PrimaryButton label="Xem đơn đặt sân" disabled={paymentBusy} onPress={openBooking} />
            {matchmakingSessionId && booking?.depositPaymentId ? (
              <PrimaryButton
                label="Tiếp tục kèo đã xác nhận"
                variant="secondary"
                disabled={paymentBusy}
                onPress={() => {
                  onClose();
                  router.push({
                    pathname: '/player/matchmaking',
                    params: { sessionId: matchmakingSessionId },
                  });
                }}
              />
            ) : null}
            {['EXPIRED', 'CANCELLED'].includes(status) ? (
              <PrimaryButton
                label="Chọn khung giờ khác"
                variant="secondary"
                onPress={() => {
                  onRefresh();
                  onClose();
                }}
              />
            ) : null}
          </View>
        ) : undefined
      }
    >
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      {cancelOpen && !ready ? (
        <Card>
          <Title>Hủy đơn giữ chỗ?</Title>
          <Copy>Đơn đang giữ chỗ sẽ bị hủy và khung giờ sẽ được giải phóng.</Copy>
          <PrimaryButton
            label="Tiếp tục thanh toán"
            disabled={busy}
            variant="secondary"
            onPress={() => setCancelOpen(false)}
          />
          <PrimaryButton
            label="Xác nhận hủy đơn"
            loading={busy}
            variant="danger"
            onPress={() => void cancelHeld()}
          />
        </Card>
      ) : null}
      {ready && booking ? (
        <BookingPayment
          key={booking.bookingId}
          booking={booking}
          autoStart
          onStatusChange={setStatus}
          onCancelled={cancelled}
          onBusyChange={setPaymentBusy}
          onPaid={(next) => {
            if (next) {
              setBooking(next);
              if (
                next.depositPaymentId &&
                ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(next.status)
              )
                void syncMatch('BOOKED');
            }
          }}
        />
      ) : null}
      <View style={styles.heading}>
        <Text style={styles.index}>01</Text>
        <Title>Thông tin đặt sân</Title>
      </View>
      <Title>{venue.name}</Title>
      <Card>
        <Text style={styles.label}>Sân đã chọn</Text>
        <Title>{court.name}</Title>
        <Copy>
          {sportOptions.find((s) => s.value === court.sportType)?.label ?? court.sportType} ·{' '}
          {court.capacity} người
        </Copy>
        <Text style={styles.label}>Địa chỉ</Text>
        <Copy>{venueFullAddress(venue) || 'Chưa cập nhật địa chỉ'}</Copy>
      </Card>
      <View style={styles.heading}>
        <Text style={styles.index}>02</Text>
        <Title>Lịch thi đấu</Title>
      </View>
      <View style={styles.schedule}>
        <Text style={styles.label}>Ngày thi đấu</Text>
        <Text style={styles.value}>
          {new Date(`${date}T12:00:00`).toLocaleDateString('vi-VN', {
            weekday: 'long',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          })}
        </Text>
        <View style={styles.row}>
          {[
            ['Bắt đầu', formatTime(slot.startTime)],
            ['Kết thúc', formatTime(slot.endTime)],
            ['Thời lượng', `${costs.hours} giờ`],
          ].map(([label, value]) => (
            <View key={label} style={{ flex: 1, gap: 5 }}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value}>{value}</Text>
            </View>
          ))}
        </View>
      </View>
      <Card>
        <Text style={styles.label}>Phương thức thanh toán</Text>
        <Title>Chuyển khoản VietQR</Title>
        <View style={styles.heading}>
          <AppIcon name="verified" color={colors.primary} />
          <Copy>Đối soát tự động</Copy>
        </View>
      </Card>
      <View style={styles.heading}>
        <Text style={styles.index}>03</Text>
        <Title>Tóm tắt chi phí</Title>
      </View>
      <Card>
        <Cost label="Đơn giá mỗi giờ" value={slot.pricePerHour} />
        <View style={styles.row}>
          <Copy>Thời lượng</Copy>
          <Copy>{costs.hours} giờ</Copy>
        </View>
        <Cost label="Tổng tiền sân" value={costs.total} />
        <View style={styles.deposit}>
          <Text style={styles.label}>
            {booking ? 'Cần thanh toán cọc' : 'Cần thanh toán cọc 30%'}
          </Text>
          <Text style={styles.price}>
            {costs.deposit == null ? 'Liên hệ' : formatCurrency(costs.deposit)}
          </Text>
          <Copy>
            Còn lại {costs.remaining == null ? 'Liên hệ' : formatCurrency(costs.remaining)} thanh
            toán khi nhận sân.
          </Copy>
        </View>
        {!booking ? <Copy>Khung giờ chỉ được xác nhận sau khi thanh toán thành công.</Copy> : null}
      </Card>
    </ModalPanel>
  );
}
function Cost({ label, value }: { label: string; value: number | null }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value == null ? 'Liên hệ' : formatCurrency(value)}</Text>
    </View>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    index: { color: colors.primary, fontFamily: fonts.extrabold, fontSize: 13 },
    label: { color: colors.textMuted, fontFamily: fonts.semibold, fontSize: 12, flexShrink: 1 },
    value: { color: colors.text, fontFamily: fonts.bold, fontSize: 13, flexShrink: 1 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    schedule: { backgroundColor: colors.primarySoft, padding: 16, gap: 12, borderRadius: 12 },
    deposit: { backgroundColor: colors.primarySoft, padding: 16, gap: 8, borderRadius: 12 },
    price: { color: colors.primary, fontFamily: fonts.extrabold, fontSize: 25 },
    error: { color: colors.danger, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 20 },
  });
