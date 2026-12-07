import {
  ApplicationError,
  BookingStatus,
  bookingRefundEstimate,
  getErrorMessage,
  type Booking,
} from '@/application';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AppIcon } from '../../components/app-icon';
import {
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  StatusBadge,
  SegmentedControl,
} from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { formatCurrency, formatDate, formatDateTime, formatTime } from '../../utils/formatters';
import {
  bookingLabels,
  bookingDepositLine,
  bookingTone,
  bookingTicketNote,
  cancellationLabels,
  cancellationTone,
  canClaimBookingRefund,
} from '../../utils/booking-view';
import { BookingPayment } from '../../components/booking-payment';
import { BookingQr } from '../../components/booking-qr';
import { BusinessChatButton } from '../../components/business-chat-button';
import { useAction } from '../../components/feature-ui';
import { ModalPanel } from '../../components/modal-panel';

function Info({
  icon,
  label,
  value,
}: {
  icon: 'calendar' | 'clock' | 'stadium' | 'business';
  label: string;
  value: string;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.info}>
      <View style={styles.infoIcon}>
        <AppIcon name={icon} color={colors.primary} size={18} />
      </View>
      <View>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

export function BookingDetailScreen({
  bookingId,
  onBack,
}: {
  bookingId: string;
  onBack: () => void;
}) {
  const styles = useStyles();

  const { bookings, clientFeatures, venues, social } = useApplication();
  const { matchmakingSessionId } = useLocalSearchParams<{ matchmakingSessionId?: string }>();
  const [proposalError, setProposalError] = useState(false);
  const [matchReady, setMatchReady] = useState(!matchmakingSessionId);
  const registerMatch = useCallback(async () => {
    if (!matchmakingSessionId) {
      setMatchReady(true);
      return;
    }
    try {
      const match = await social.workspace.getMatchSession(matchmakingSessionId);
      if (match.proposal?.bookingId !== bookingId)
        await social.workspace.registerMatchBooking(matchmakingSessionId, bookingId);
      setMatchReady(true);
    } catch {
      setMatchReady(false);
    }
  }, [social, bookingId, matchmakingSessionId]);
  useEffect(() => {
    setMatchReady(!matchmakingSessionId);
    void registerMatch();
  }, [registerMatch, matchmakingSessionId]);
  const [ownerId, setOwnerId] = useState<string | undefined>();
  const { busy, run } = useAction();
  const [rating, setRating] = useState('5');
  const [reviewContent, setReviewContent] = useState('');
  const { showToast } = useToast();
  const [booking, setBooking] = useState<Booking | null>(null);
  const previousBooking = useRef<Booking | null>(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);
  const [now, setNow] = useState(Date.now());
  const applyBooking = useCallback(
    (next: Booking) => {
      const previous = previousBooking.current;
      previousBooking.current = next;
      setBooking(next);
      if (
        previous?.bookingId !== next.bookingId ||
        previous.cancellation?.status !== 'REFUND_PROCESSING'
      )
        return;
      if (next.cancellation?.status === 'REFUNDED')
        showToast('Tiền hoàn đã được chuyển về tài khoản ngân hàng.', 'success');
      else if (
        ['REFUND_FAILED', 'REFUND_AWAITING_BANK_ACCOUNT'].includes(next.cancellation?.status ?? '')
      )
        showToast(
          next.cancellation?.refundFailureReason ||
            'Lệnh hoàn tiền thất bại. Vui lòng kiểm tra tài khoản ngân hàng.',
          'error',
        );
    },
    [showToast],
  );
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError('');
    try {
      const next = await bookings.getById(bookingId);
      if (version === requestVersion.current) applyBooking(next);
    } catch (error) {
      if (version === requestVersion.current) {
        setBooking(null);
        setError(
          getErrorMessage(error, 'Không thể tải vé đặt sân hoặc vé không thuộc tài khoản của bạn.'),
        );
      }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [bookingId, bookings, applyBooking]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        requestVersion.current++;
      };
    }, [load]),
  );
  const syncProposal = useCallback(async () => {
    if (!matchmakingSessionId || !booking || !matchReady) return;
    const status =
      booking.status === BookingStatus.CANCELLED
        ? 'CANCELLED'
        : booking.depositPaymentId &&
            [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN, BookingStatus.COMPLETED].includes(
              booking.status,
            )
          ? 'BOOKED'
          : null;
    if (!status) return;
    try {
      await social.workspace.updateMatchProposal(matchmakingSessionId, { status });
      setProposalError(false);
    } catch {
      setProposalError(true);
    }
  }, [booking, matchmakingSessionId, social, matchReady]);
  useEffect(() => {
    void syncProposal();
  }, [syncProposal]);
  useEffect(() => {
    let active = true;
    setOwnerId(undefined);
    if (booking?.venueId)
      void venues
        .getById(booking.venueId)
        .then((venue) => {
          if (active) setOwnerId(venue.ownerId);
        })
        .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [booking?.venueId, venues]);
  useEffect(() => {
    const pendingPayment = booking?.status === BookingStatus.PENDING_PAYMENT;
    if (!pendingPayment && booking?.cancellation?.status !== 'REFUND_PROCESSING') return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        if (AppState.currentState === 'active') {
          const next = await bookings.getById(bookingId);
          if (active) applyBooking(next);
        }
      } catch {
        /* Keep the last server state while reconnecting. */
      } finally {
        if (active) timer = setTimeout(poll, pendingPayment ? 2000 : 5000);
      }
    };
    timer = setTimeout(poll, pendingPayment ? 2000 : 5000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [booking?.status, booking?.cancellation?.status, bookingId, bookings, applyBooking]);

  const canCancel =
    booking &&
    !booking.cancellation &&
    [BookingStatus.CONFIRMED, BookingStatus.PENDING_PAYMENT].includes(booking.status) &&
    new Date(`${booking.playDate}T${booking.startTime}`).getTime() > now;
  const openBankLinking = () =>
    router.push({
      pathname: '/player/banking',
      params: { reason: 'refund', returnBookingId: bookingId },
    });
  const claimRefund = async () => {
    if (!canClaimBookingRefund(booking?.cancellation) || claiming) return;
    setClaiming(true);
    try {
      const refund = await clientFeatures.claimRefund(booking!.cancellation!.refundId!);
      if (refund.status === 'SUCCEEDED')
        showToast('Tiền hoàn đã được chuyển về tài khoản ngân hàng.', 'success');
      else if (refund.status === 'PROCESSING')
        showToast('Lệnh hoàn tiền đã được tiếp nhận và đang xử lý.', 'info');
      else
        showToast(
          refund.failureReason ||
            (refund.status === 'AWAITING_BANK_ACCOUNT'
              ? 'Vui lòng liên kết tài khoản ngân hàng để nhận hoàn tiền.'
              : 'Lệnh hoàn tiền chưa thể thực hiện. Vui lòng thử lại sau.'),
          'error',
        );
      await load();
    } catch (error) {
      if (error instanceof ApplicationError && error.code === 'BANK_ACCOUNT_REQUIRED')
        openBankLinking();
      else showToast(getErrorMessage(error, 'Không thể nhận hoàn tiền lúc này.'), 'error');
    } finally {
      setClaiming(false);
    }
  };
  const cancel = async () => {
    if (!reason.trim()) {
      showToast('Vui lòng nhập lý do hủy sân.', 'error');
      return;
    }
    setCancelling(true);
    try {
      const cancellation = await bookings.cancel(bookingId, reason);
      showToast(
        cancellation.reviewMode === 'AUTOMATIC'
          ? 'Yêu cầu đã được tự động chấp thuận. Theo dõi khoản hoàn ngay trên vé.'
          : 'Đã gửi yêu cầu hủy sân đến chủ sân.',
        'success',
      );
      setReason('');
      setCancelOpen(false);
      await load();
    } catch (error) {
      setError(getErrorMessage(error, 'Không thể hủy sân.'));
    } finally {
      setCancelling(false);
    }
  };

  if (loading)
    return (
      <Screen>
        <PageHeader title="Chi tiết vé" onBack={onBack} />
        <LoadingState />
      </Screen>
    );
  if (!booking)
    return (
      <Screen>
        <PageHeader title="Chi tiết vé" onBack={onBack} />
        <EmptyState title="Không mở được vé đặt sân" description={error} icon="bookings" />
        <PrimaryButton label="Thử lại" onPress={() => void load()} />
      </Screen>
    );
  const estimate = bookingRefundEstimate(booking, now);
  const ticketNote = bookingTicketNote(booking);

  return (
    <Screen>
      <PageHeader
        title={`Vé #${booking.bookingCode}`}
        subtitle={`Tạo lúc ${formatDateTime(booking.createdAt)}`}
        onBack={onBack}
        action={
          <StatusBadge
            label={bookingLabels[booking.status] || booking.status}
            tone={bookingTone(booking.status)}
          />
        }
      />
      <Card style={styles.ticket}>
        <Text style={styles.brand}>GOAT SPORTS PASS · Vé điện tử nhận sân</Text>
        <Text style={styles.venue}>{booking.venueName || 'GOAT Sports'}</Text>
        <Text style={styles.court}>{booking.courtName || 'Sân thi đấu'}</Text>
        <View style={styles.divider} />
        <Info icon="calendar" label="Ngày chơi" value={formatDate(booking.playDate)} />
        <Info
          icon="clock"
          label="Khung giờ"
          value={`${formatTime(booking.startTime)} - ${formatTime(booking.endTime)}`}
        />
        <Info icon="stadium" label="Mã đặt sân" value={booking.bookingCode} />
        {booking.checkedInAt ? (
          <Info icon="clock" label="Đã nhận sân lúc" value={formatDateTime(booking.checkedInAt)} />
        ) : null}
      </Card>
      {booking.venueId ? (
        <PrimaryButton
          label="Đặt lại sân này"
          variant="secondary"
          icon="stadium"
          onPress={() =>
            router.push({ pathname: '/player/venues/[id]', params: { id: booking.venueId! } })
          }
        />
      ) : null}
      <BusinessChatButton ownerId={ownerId} subjectType="BOOKING" subjectId={booking.bookingId} />
      {proposalError ? (
        <Card>
          <Text style={styles.cancelText}>Đơn sân đã cập nhật nhưng kèo chưa đồng bộ.</Text>
          <PrimaryButton
            label="Đồng bộ lại kèo"
            variant="secondary"
            loading={busy}
            onPress={() => void run(syncProposal)}
          />
        </Card>
      ) : null}
      {matchmakingSessionId ? (
        <PrimaryButton
          label="Quay lại kèo"
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/player/matchmaking',
              params: { sessionId: matchmakingSessionId },
            })
          }
        />
      ) : null}
      {ticketNote ? (
        <Card>
          <Text style={styles.sectionTitle}>{ticketNote.title}</Text>
          <Text style={styles.cancelText}>{ticketNote.text}</Text>
        </Card>
      ) : null}
      {booking.qrCode &&
      [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN, BookingStatus.COMPLETED].includes(
        booking.status,
      ) ? (
        <Card>
          <BookingQr value={booking.qrCode} code={booking.bookingCode} />
        </Card>
      ) : null}
      {!matchReady ? (
        <Card>
          <Text style={styles.cancelText}>
            Đơn đã tạo. Cần gắn đơn với kèo trước khi thanh toán.
          </Text>
          <PrimaryButton
            label="Thử lại gắn đơn với kèo"
            loading={busy}
            onPress={() => void run(registerMatch)}
          />
        </Card>
      ) : null}
      {booking.status === BookingStatus.PENDING_PAYMENT && matchReady ? (
        <BookingPayment booking={booking} onPaid={() => void load()} />
      ) : null}
      <Text style={styles.sectionTitle}>Thanh toán</Text>
      <Card>
        <View style={styles.moneyRow}>
          <Text style={styles.moneyLabel}>Tổng tiền sân</Text>
          <Text style={styles.moneyValue}>{formatCurrency(booking.totalPrice)}</Text>
        </View>
        <View style={styles.moneyRow}>
          <Text style={styles.moneyLabel}>{bookingDepositLine(booking).label}</Text>
          <Text style={styles.moneyValue}>
            {formatCurrency(bookingDepositLine(booking).amount)}
          </Text>
        </View>
        <View style={styles.moneyRow}>
          <Text style={styles.moneyLabel}>Trả tại sân</Text>
          <Text style={styles.moneyValue}>
            {booking.status === BookingStatus.NO_SHOW
              ? 'Không thu'
              : formatCurrency(booking.remainingAmount)}
          </Text>
        </View>
      </Card>
      {booking.lateRefundPaymentId ? (
        <Card>
          <Text style={styles.sectionTitle}>Hoàn tiền cọc về trễ</Text>
          <Text style={styles.cancelText}>
            Khoản cọc {formatCurrency(booking.lateRefundAmount ?? 0)} được hoàn vì đơn không còn
            nhận thanh toán.
          </Text>
          <PrimaryButton
            label="Theo dõi khoản hoàn"
            variant="secondary"
            onPress={() => router.push('/player/banking')}
          />
        </Card>
      ) : null}
      {booking.cancellation ? (
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>Yêu cầu hủy sân</Text>
          <StatusBadge
            label={cancellationLabels[booking.cancellation.status] || 'Đang xử lý yêu cầu'}
            tone={cancellationTone(booking.cancellation.status)}
          />
          <Text style={styles.moneyValue}>
            {booking.cancellation.refundAmount > 0
              ? `Số tiền hoàn: ${formatCurrency(booking.cancellation.refundAmount)} · ${booking.cancellation.refundPercentage}% tiền cọc`
              : 'Không hoàn cọc'}
          </Text>
          <Text style={styles.cancelText}>
            Đã gửi yêu cầu: {formatDateTime(booking.cancellation.createdAt)}
          </Text>
          <Text style={styles.cancelText}>
            {booking.cancellation.status === 'REJECTED'
              ? 'Không được chấp thuận'
              : booking.cancellation.reviewMode === 'AUTOMATIC'
                ? 'Hệ thống tự động duyệt'
                : 'Chủ sân xét duyệt'}{' '}
            ·{' '}
            {booking.cancellation.processedAt
              ? formatDateTime(booking.cancellation.processedAt)
              : 'Đang chờ'}
          </Text>
          {booking.cancellation.refundId ? (
            <Text style={styles.cancelText}>Mã hoàn: {booking.cancellation.refundId}</Text>
          ) : null}
          <Text style={styles.labelDark}>Lý do của bạn</Text>
          <Text style={styles.cancelText}>{booking.cancellation.reason}</Text>
          {booking.cancellation.decisionReason ? (
            <Text style={styles.cancelText}>
              Phản hồi của chủ sân: {booking.cancellation.decisionReason}
            </Text>
          ) : null}
          {booking.cancellation.status === 'REFUND_MANUAL_REVIEW' ? (
            <Text style={styles.cancelText}>
              Chủ sân đang chuyển hoàn thủ công và sẽ xác nhận mã giao dịch trên hệ thống.
            </Text>
          ) : null}
          {booking.cancellation.status === 'REFUND_AWAITING_BANK_ACCOUNT' ? (
            <PrimaryButton
              label="Liên kết ngân hàng"
              variant="secondary"
              onPress={openBankLinking}
            />
          ) : null}
          {canClaimBookingRefund(booking.cancellation) ? (
            <PrimaryButton
              label={
                booking.cancellation.status === 'REFUND_FAILED'
                  ? 'Thử hoàn tiền lại'
                  : 'Nhận hoàn tiền'
              }
              loading={claiming}
              onPress={() => void claimRefund()}
            />
          ) : null}
          {booking.cancellation.refundFailureReason ? (
            <Text style={styles.cancelText}>{booking.cancellation.refundFailureReason}</Text>
          ) : null}
          <PrimaryButton
            label="Ngân hàng & hoàn tiền"
            variant="secondary"
            onPress={() => router.push('/player/banking')}
          />
        </Card>
      ) : null}
      {booking.status === BookingStatus.COMPLETED || booking.review ? (
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>Đánh giá sân</Text>
          {booking.review ? (
            <>
              <Text style={styles.moneyValue}>{'★'.repeat(booking.review.rating)}</Text>
              <Text style={styles.cancelText}>
                {booking.review.content || 'Bạn đã gửi đánh giá không kèm nội dung.'}
              </Text>
              <Text style={styles.cancelText}>Đã gửi {formatDate(booking.review.createdAt)}</Text>
            </>
          ) : (
            <>
              <SegmentedControl
                value={rating}
                onChange={setRating}
                options={['1', '2', '3', '4', '5'].map((value) => ({
                  value,
                  label: `${value} ★`,
                }))}
              />
              <FormField
                label="Nhận xét"
                value={reviewContent}
                onChangeText={setReviewContent}
                multiline
                maxLength={2000}
              />
              <PrimaryButton
                label="Gửi đánh giá"
                loading={busy}
                onPress={() =>
                  void run(async () => {
                    const review = await clientFeatures.review(
                      bookingId,
                      Number(rating),
                      reviewContent,
                    );
                    setBooking((current) => (current ? { ...current, review } : current));
                  }, 'Đã gửi đánh giá.')
                }
              />
            </>
          )}
        </Card>
      ) : null}
      {!booking.cancellation ? (
        <Card style={{ gap: 8 }}>
          <Text style={styles.sectionTitle}>Chính sách hủy · Theo cơ sở đã đặt</Text>
          {booking.cancellationPolicy ? (
            <>
              <Text style={styles.cancelText}>
                Trước {booking.cancellationPolicy.fullRefundHoursBefore} giờ: hoàn 100% tiền cọc.
              </Text>
              <Text style={styles.cancelText}>
                Trước {booking.cancellationPolicy.partialRefundHoursBefore} giờ: hoàn{' '}
                {booking.cancellationPolicy.partialRefundPercentage}% tiền cọc.
              </Text>
              <Text style={styles.cancelText}>Muộn hơn: không hoàn cọc.</Text>
            </>
          ) : (
            <Text style={styles.cancelText}>Cơ sở chưa cấu hình chính sách hoàn cọc.</Text>
          )}
        </Card>
      ) : null}
      {booking.status !== BookingStatus.COMPLETED && !booking.review ? (
        <Card>
          <Text style={styles.sectionTitle}>Đánh giá sân</Text>
          <Text style={styles.cancelText}>Mở sau khi lượt chơi hoàn thành.</Text>
        </Card>
      ) : null}
      {canCancel ? (
        <>
          <PrimaryButton
            label="Yêu cầu hủy sân"
            variant="danger"
            onPress={() => {
              setReason('');
              setError('');
              setCancelOpen(true);
            }}
          />
          <ModalPanel
            visible={cancelOpen}
            title="Yêu cầu hủy sân"
            subtitle={`${booking.venueName || 'Cơ sở thể thao'} · ${booking.bookingCode}`}
            onClose={() => {
              if (!cancelling) setCancelOpen(false);
            }}
            footer={
              <PrimaryButton
                label={estimate.automatic ? 'Hủy sân và hoàn tiền' : 'Gửi chủ sân xét duyệt'}
                variant="danger"
                disabled={!reason.trim()}
                loading={cancelling}
                onPress={() => void cancel()}
              />
            }
          >
            <Card>
              {booking.cancellationPolicy ? (
                <>
                  <Text style={styles.cancelText}>
                    Hoàn 100% khi hủy trước {booking.cancellationPolicy.fullRefundHoursBefore} giờ.
                  </Text>
                  <Text style={styles.cancelText}>
                    Hoàn {booking.cancellationPolicy.partialRefundPercentage}% khi hủy trước{' '}
                    {booking.cancellationPolicy.partialRefundHoursBefore} giờ; muộn hơn không hoàn
                    cọc.
                  </Text>
                </>
              ) : null}
              {estimate.automatic ? (
                <Text style={styles.cancelText}>
                  Yêu cầu hủy trong thời gian cho phép được xử lý tự động.
                </Text>
              ) : null}
              {estimate.percentage !== null ? (
                <Text style={styles.moneyValue}>
                  Hoàn dự kiến nếu hủy lúc này: {formatCurrency(estimate.amount)}
                </Text>
              ) : null}
              <Text style={styles.cancelText}>
                Khoản hoàn chính thức được xác nhận khi yêu cầu hủy được xử lý.
              </Text>
            </Card>
            <FormField
              label="Lý do"
              value={reason}
              onChangeText={setReason}
              multiline
              placeholder="Cho chủ sân biết lý do bạn cần hủy"
              maxLength={1000}
            />
            <Text style={styles.cancelText}>{reason.length}/1000</Text>
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
          </ModalPanel>
        </>
      ) : null}
      <PrimaryButton
        label="Tải lại trạng thái vé"
        variant="secondary"
        onPress={() => void load()}
      />
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    ticket: { backgroundColor: '#0B2536', borderColor: '#17394B', gap: 12 },
    brand: { color: '#BDE2D2', fontFamily: fonts.bold, fontSize: 10 },
    labelDark: { color: colors.text, fontFamily: fonts.bold, fontSize: 12 },
    error: { color: colors.danger, fontFamily: fonts.regular, fontSize: 12 },
    venue: { color: colors.white, fontFamily: fonts.extrabold, fontSize: 20 },
    court: { color: '#BDE2D2', fontFamily: fonts.semibold, fontSize: 12 },
    divider: { height: 1, backgroundColor: '#2A735B' },
    info: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    infoIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      color: '#A6D6C2',
      fontFamily: fonts.regular,
      fontSize: 9,
      textTransform: 'uppercase',
    },
    value: {
      color: colors.white,
      fontFamily: fonts.bold,
      fontSize: 12,
      marginTop: 2,
    },
    sectionTitle: {
      color: colors.text,
      fontFamily: fonts.extrabold,
      fontSize: 16,
    },
    moneyRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 7,
    },
    moneyLabel: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 12,
    },
    moneyValue: { color: colors.text, fontFamily: fonts.bold, fontSize: 12 },
    cancelText: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 11,
      lineHeight: 18,
      marginTop: 6,
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
