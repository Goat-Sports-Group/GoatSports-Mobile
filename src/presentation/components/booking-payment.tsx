import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { getErrorMessage, type Booking, type Payment, type PaymentAttempt } from '@/application';
import { Card, PrimaryButton } from './ui';
import { BookingQr } from './booking-qr';
import { Copy, Title } from './feature-ui';
import { AppIcon } from './app-icon';
import { useApplication } from '../providers/application-provider';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';
import { formatCurrency } from '../utils/formatters';

const finished = (status?: string) =>
  !!status && ['SUCCEEDED', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUNDED'].includes(status);
type Outcome = 'checking' | 'confirmed' | 'refunded' | 'unresolved' | null;

export function BookingPayment({
  booking,
  onPaid,
  autoStart = false,
  onStatusChange,
  onCancelled,
  onBusyChange,
}: {
  booking: Booking;
  onPaid: (booking?: Booking | null) => void;
  autoStart?: boolean;
  onStatusChange?: (status: string) => void;
  onCancelled?: () => void | Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const { clientFeatures, bookings } = useApplication();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [attempt, setAttempt] = useState<PaymentAttempt | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [resolvedBooking, setResolvedBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [copyFeedback, setCopyFeedback] = useState('');
  const active = useRef(true);
  const lock = useRef(false);
  const checking = useRef(false);
  const resolving = useRef(false);
  const notified = useRef(false);
  const started = useRef(false);
  const version = useRef(0);
  const currentPayment = useRef<Payment | null>(null);
  const callbacks = useRef({ onPaid, onStatusChange, onCancelled, onBusyChange });
  callbacks.current = { onPaid, onStatusChange, onCancelled, onBusyChange };
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const act = useCallback(async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    callbacks.current.onBusyChange?.(true);
    setError('');
    try {
      await action();
    } catch (e) {
      if (active.current) setError(getErrorMessage(e));
    } finally {
      lock.current = false;
      if (active.current) {
        setBusy(false);
        callbacks.current.onBusyChange?.(false);
      }
    }
  }, []);
  const confirm = useCallback(
    async (paymentId: string) => {
      if (resolving.current || notified.current) return;
      resolving.current = true;
      if (active.current) setOutcome('checking');
      try {
        const result = await bookings.resolvePayment(booking.bookingId, paymentId);
        if (!active.current) return;
        setOutcome(result.kind);
        setResolvedBooking(result.booking);
        if (result.kind !== 'unresolved') {
          notified.current = true;
          callbacks.current.onPaid(result.booking);
        }
      } finally {
        resolving.current = false;
      }
    },
    [bookings, booking.bookingId],
  );
  const accept = useCallback(
    async (next: Payment) => {
      if (!active.current) return;
      currentPayment.current = next;
      setPayment(next);
      callbacks.current.onStatusChange?.(next.status);
      if (next.status === 'SUCCEEDED') await confirm(next.paymentId);
    },
    [confirm],
  );
  const check = useCallback(async () => {
    if (checking.current || !currentPayment.current || finished(currentPayment.current.status))
      return;
    checking.current = true;
    const token = version.current;
    const id = currentPayment.current.paymentId;
    try {
      const next = await clientFeatures.getPayment(id);
      if (token === version.current && id === currentPayment.current?.paymentId) await accept(next);
    } finally {
      checking.current = false;
    }
  }, [clientFeatures, accept]);
  const start = useCallback(
    () =>
      act(async () => {
        // Retries reuse this booking and its deposit idempotency key.
        const checkout = await clientFeatures.checkout(
          booking,
          `booking-deposit:${booking.bookingId}`,
        );
        if (!active.current) return;
        setAttempt(checkout.attempt);
        await accept(checkout.payment);
      }),
    [act, clientFeatures, booking, accept],
  );
  useEffect(() => {
    if (autoStart && !started.current) {
      started.current = true;
      void start();
    }
  }, [autoStart, start]);
  const terminal = finished(payment?.status);
  const paymentId = payment?.paymentId;
  useEffect(() => {
    if (!paymentId || terminal) return;
    const timer = setInterval(() => {
      void check().catch(() => undefined);
    }, 2000);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active')
        void check().catch((e) => {
          if (active.current) setError(getErrorMessage(e));
        });
    });
    void check().catch(() => undefined);
    return () => {
      clearInterval(timer);
      clearInterval(clock);
      listener.remove();
    };
  }, [paymentId, terminal, check]);

  const cancel = () =>
    act(async () => {
      version.current++;
      const current = currentPayment.current;
      if (current) {
        const next = await clientFeatures.cancelPayment(current.paymentId);
        version.current++;
        await accept(next);
        if (next.status === 'SUCCEEDED') {
          setCancelOpen(false);
          return;
        }
        if (!['CANCELLED', 'EXPIRED'].includes(next.status))
          throw new Error(
            next.failureReason || 'Chưa thể xác nhận hủy giao dịch. Vui lòng thử lại.',
          );
      } else {
        await bookings.cancel(booking.bookingId, 'Người dùng hủy tại màn hình thanh toán.');
        callbacks.current.onStatusChange?.('CANCELLED');
      }
      if (active.current) {
        setCancelOpen(false);
        if (callbacks.current.onCancelled) await callbacks.current.onCancelled();
        else callbacks.current.onPaid();
      }
    });
  const expiry = payment?.expiresAt || booking.holdExpiresAt;
  const seconds = expiry ? Math.max(0, Math.ceil((Date.parse(expiry) - now) / 1000)) : null;
  const countdown =
    seconds == null || !Number.isFinite(seconds)
      ? ''
      : `${Math.floor(seconds / 60)
          .toString()
          .padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
  const canRetry = !payment || payment.status === 'FAILED';
  const holdValid = !booking.holdExpiresAt || Date.parse(booking.holdExpiresAt) > now;
  const copyAmount = () =>
    act(async () => {
      const copied = await Clipboard.setStringAsync(String(Math.round(booking.depositAmount)));
      if (!copied)
        throw new Error('Không thể sao chép tự động. Vui lòng nhập đúng số tiền hiển thị.');
      setCopyFeedback('Đã sao chép số tiền thanh toán.');
    });
  return (
    <Card style={styles.card}>
      {outcome === 'confirmed' ? (
        <>
          <Title>Sân đã được xác nhận</Title>
          <Copy>Khoản cọc {formatCurrency(booking.depositAmount)} đã được ghi nhận.</Copy>
          <Copy>Mã đặt sân: {booking.bookingCode}</Copy>
        </>
      ) : outcome === 'refunded' || payment?.status === 'REFUNDED' ? (
        <>
          <Title>
            {resolvedBooking?.status === 'CONFIRMED'
              ? 'Sân vẫn được giữ, khoản trùng đang được hoàn'
              : 'Chưa giữ được sân, tiền đang được hoàn'}
          </Title>
          <Copy>
            Khoản {formatCurrency(resolvedBooking?.lateRefundAmount ?? booking.depositAmount)} được
            hoàn toàn bộ về tài khoản ngân hàng đã liên kết.
          </Copy>
          <PrimaryButton
            label="Theo dõi khoản hoàn"
            variant="secondary"
            onPress={() => router.push('/player/banking')}
          />
        </>
      ) : payment?.status === 'SUCCEEDED' ? (
        <>
          <Title>
            {outcome === 'unresolved' ? 'Chưa xác nhận xong chỗ' : 'Đang xác nhận chỗ của bạn'}
          </Title>
          <Copy>
            {outcome === 'unresolved'
              ? 'Hệ thống cần thêm thời gian để xác nhận. Nếu không giữ được sân, tiền cọc sẽ được hoàn toàn bộ.'
              : 'Đã nhận tiền cọc. Hệ thống đang kiểm tra đơn giữ sân.'}
          </Copy>
          {outcome === 'unresolved' ? (
            <PrimaryButton
              label="Kiểm tra lại"
              loading={busy}
              onPress={() => void act(() => confirm(payment.paymentId))}
            />
          ) : null}
        </>
      ) : terminal ? (
        <>
          <Title>
            {payment?.status === 'EXPIRED'
              ? 'Mã thanh toán đã hết hạn'
              : payment?.status === 'CANCELLED'
                ? 'Thanh toán đã bị hủy'
                : 'Chưa thể hoàn tất thanh toán'}
          </Title>
          <Copy>{payment?.failureReason || 'Kiểm tra lại trạng thái đơn trước khi tiếp tục.'}</Copy>
        </>
      ) : (
        <>
          <View style={styles.heading}>
            <View style={{ flex: 1, gap: 4 }}>
              {payment ? <Text style={styles.step}>Thanh toán cọc</Text> : null}
              <Title>{payment ? 'Quét mã VietQR' : 'Thanh toán cọc'}</Title>
            </View>
            {payment ? (
              <View style={styles.badge}>
                <View style={styles.dot} />
                <Text style={styles.badgeText}>Đang chờ</Text>
              </View>
            ) : null}
          </View>
          <Copy>Mở ứng dụng ngân hàng và quét mã để hoàn tất giữ sân.</Copy>
          {payment ? (
            <View style={styles.qrFrame}>
              {attempt?.qrCodeContent ? (
                <BookingQr
                  value={attempt.qrCodeContent}
                  code={booking.bookingCode}
                  showSaveAction={false}
                  size={200}
                />
              ) : (
                <View style={styles.qrMissing}>
                  <AppIcon name="bookings" color={colors.textMuted} size={40} />
                  <Copy>Không tải được mã QR</Copy>
                </View>
              )}
            </View>
          ) : null}
          <View style={styles.amount}>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={styles.muted}>Số tiền cần chuyển</Text>
              <Text style={styles.price}>{formatCurrency(booking.depositAmount)}</Text>
            </View>
            {payment ? (
              <PrimaryButton
                label="Sao chép"
                variant="secondary"
                disabled={busy}
                onPress={() => void copyAmount()}
              />
            ) : null}
            {copyFeedback ? (
              <Text accessibilityLiveRegion="polite" style={styles.copied}>
                {copyFeedback}
              </Text>
            ) : null}
          </View>
          {payment ? (
            <>
              <View style={styles.guidance}>
                <AppIcon name="verified" color={colors.primary} size={18} />
                <Text style={styles.guidanceText}>
                  Số tiền và nội dung chuyển khoản đã được điền sẵn trong mã QR.
                </Text>
              </View>
              <View style={styles.waiting}>
                <ActivityIndicator
                  size="small"
                  color={colors.primary}
                  accessibilityLabel="Đang kiểm tra thanh toán"
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.waitingTitle}>Đang kiểm tra thanh toán</Text>
                  <Text style={styles.waitingNote}>
                    Tự động cập nhật sau khi ngân hàng xác nhận
                  </Text>
                </View>
                <Text style={styles.countdown}>{countdown || '…'}</Text>
              </View>
            </>
          ) : null}
        </>
      )}
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      {canRetry && holdValid ? (
        <PrimaryButton
          label={payment || autoStart ? 'Thử lại thanh toán' : 'Thanh toán cọc'}
          loading={busy}
          onPress={() => void start()}
        />
      ) : null}
      {!holdValid && !payment ? (
        <Copy>Thời gian giữ sân đã hết. Vui lòng chọn lại khung giờ.</Copy>
      ) : null}
      {!terminal ? (
        cancelOpen ? (
          <View style={{ gap: 10 }}>
            <Title>Hủy thanh toán?</Title>
            <Copy>Mã QR sẽ bị vô hiệu hóa và khung giờ sẽ được giải phóng.</Copy>
            <PrimaryButton
              label="Thanh toán"
              variant="secondary"
              disabled={busy}
              onPress={() => setCancelOpen(false)}
            />
            <PrimaryButton
              label="Xác nhận hủy"
              variant="danger"
              loading={busy}
              onPress={() => void cancel()}
            />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hủy thanh toán"
            accessibilityState={{ disabled: busy }}
            style={[styles.cancelButton, busy && { opacity: 0.5 }]}
            disabled={busy}
            onPress={() => setCancelOpen(true)}
          >
            <Text style={styles.cancelText}>Hủy thanh toán</Text>
          </Pressable>
        )
      ) : null}
    </Card>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: { gap: 12 },
    heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    step: {
      fontFamily: fonts.extrabold,
      fontSize: 10,
      color: colors.primary,
      textTransform: 'uppercase',
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.primarySoft,
      borderRadius: 10,
      padding: 8,
    },
    badgeText: { fontFamily: fonts.bold, fontSize: 10, color: colors.primary },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
    qrFrame: {
      alignSelf: 'center',
      alignItems: 'center',
      width: '100%',
      maxWidth: 264,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingVertical: 6,
      backgroundColor: '#FFFFFF',
    },
    qrMissing: { minHeight: 240, justifyContent: 'center', alignItems: 'center', gap: 12 },
    amount: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 14,
      paddingBottom: 20,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.border,
    },
    price: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.text },
    copied: {
      position: 'absolute',
      left: 0,
      bottom: 2,
      fontFamily: fonts.semibold,
      fontSize: 10,
      lineHeight: 14,
      color: colors.primary,
    },
    guidance: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
    guidanceText: {
      flex: 1,
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 20,
      paddingVertical: 2,
      color: colors.primaryDark,
    },
    waiting: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      backgroundColor: colors.surfaceMuted,
      borderRadius: 12,
    },
    waitingTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.text },
    waitingNote: {
      fontFamily: fonts.regular,
      fontSize: 10,
      lineHeight: 16,
      color: colors.textMuted,
    },
    countdown: {
      fontFamily: fonts.extrabold,
      fontSize: 12,
      color: colors.primary,
      fontVariant: ['tabular-nums'],
    },
    cancelButton: {
      minHeight: 48,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.surface,
    },
    cancelText: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
    muted: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, lineHeight: 19 },
    error: { fontFamily: fonts.semibold, fontSize: 12, color: colors.danger, lineHeight: 19 },
  });
