import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { AppState, Keyboard, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getErrorMessage } from '@/application';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import type { OwnerTimeSlot } from '@/application/owner/owner-schedule';
import type { OwnerBooking } from '@/application/owner/owner-booking';
import type {
  ConfirmOwnerCheckIn,
  OwnerCheckInResult,
  PaymentCollectionMode,
} from '@/application/owner/owner-check-in';
import { validVenueDate } from '@/application/venue-detail';
import { loadCheckInDayBookings } from '@/application/owner/check-in-overview';
import {
  canConfirmCheckIn,
  checkInPaymentModes,
  pendingRemainingPaymentIds,
  remainingPaymentReceived,
} from '@/application/owner/check-in-payment';
import { BookingQr } from '../../components/booking-qr';
import { DateField } from '../../components/date-field';
import { AppIcon } from '../../components/app-icon';
import { ModalPanel } from '../../components/modal-panel';
import { OwnerBookingSummary } from '../../components/owner-booking-summary';
import {
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { Copy, Title, today, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../../theme/theme';
import { formatCurrency, formatDateTime, formatTime } from '../../utils/formatters';

const methodLabel = (method?: string) =>
  ({ QR_CODE: 'Mã QR', BOOKING_CODE: 'Mã đặt sân', MANUAL: 'Xác nhận thủ công' })[method ?? ''] ??
  '—';
type Evidence = Pick<ConfirmOwnerCheckIn, 'method' | 'qrCode' | 'bookingCode'>;

export function OwnerCheckInScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const focused = useIsFocused();
  const params = useLocalSearchParams<{ bookingCode?: string; mode?: string }>();
  const { owner, clientFeatures } = useApplication();
  const { run, busy } = useAction();
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const cameraSettingsRequired = !!permission && !permission.granted && !permission.canAskAgain;
  const [scan, setScan] = useState(false);
  const scanned = useRef(false);
  const [tab, setTab] = useState('lookup');
  const [lookupMode, setLookupMode] = useState(params.mode === 'qr' ? 'qr' : 'code');
  const [code, setCode] = useState(params.bookingCode ?? '');
  const [result, setResult] = useState<OwnerCheckInResult | null>(null);
  const [evidence, setEvidence] = useState<Evidence>({ method: 'BOOKING_CODE' });
  const [checkout, setCheckout] = useState<{ paymentId: string; qr: string } | null>(null);
  const [actionError, setActionError] = useState('');
  const confirming = useRef(false);
  const checkoutStarting = useRef(false);
  const lookupVersion = useRef(0);
  const [venues, setVenues] = useState<OwnerVenueOverview[]>([]);
  const [contextLoading, setContextLoading] = useState(true);
  const [contextError, setContextError] = useState('');
  const [todayBookings, setTodayBookings] = useState<OwnerBooking[]>([]);
  const [todayLoading, setTodayLoading] = useState(true);
  const [todayError, setTodayError] = useState('');
  const [date, setDate] = useState(today());
  const [history, setHistory] = useState<OwnerCheckInResult[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const historyVersion = useRef(0);
  const invalidateHistory = useCallback(() => {
    historyVersion.current++;
  }, []);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [venueId, setVenueId] = useState('');
  const [courtId, setCourtId] = useState('');
  const [slots, setSlots] = useState<OwnerTimeSlot[]>([]);
  const [slotId, setSlotId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [createdBooking, setCreatedBooking] = useState<OwnerBooking | null>(null);

  useEffect(() => {
    if (!focused) return;
    const refreshPermission = () => void getPermission().catch(() => undefined);
    refreshPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermission();
      else setScan(false);
    });
    return () => subscription.remove();
  }, [focused, getPermission]);

  const loadToday = useCallback(async () => {
    setTodayLoading(true);
    setTodayError('');
    try {
      setTodayBookings(await loadCheckInDayBookings(owner.workspace, today()));
    } catch (error) {
      setTodayError(getErrorMessage(error, 'Không thể tải đơn đặt sân hôm nay.'));
    } finally {
      setTodayLoading(false);
    }
  }, [owner]);
  const loadContext = useCallback(async () => {
    setContextLoading(true);
    setContextError('');
    try {
      setVenues(await owner.workspace.getVenues());
    } catch (error) {
      setContextError(getErrorMessage(error, 'Không thể tải cơ sở của bạn.'));
    } finally {
      setContextLoading(false);
    }
  }, [owner]);
  useFocusEffect(
    useCallback(() => {
      void loadContext();
      void loadToday();
      return () => {
        setScan(false);
        lookupVersion.current++;
      };
    }, [loadContext, loadToday]),
  );
  useEffect(() => {
    if (params.bookingCode) {
      setCode(params.bookingCode);
      setLookupMode('code');
      setTab('lookup');
    }
  }, [params.bookingCode]);
  const loadHistory = useCallback(
    async (target = 0) => {
      const version = ++historyVersion.current;
      if (!validVenueDate(date)) {
        setHistoryLoading(false);
        return;
      }
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const response = await owner.workspace.checkInHistory({ page: target, size: 20, date });
        if (version !== historyVersion.current) return;
        setHistory(response.result);
        setPage(target);
        setPages(response.meta?.pages ?? 0);
        setHistoryTotal(response.meta?.total ?? response.result.length);
      } catch (error) {
        if (version === historyVersion.current)
          setHistoryError(getErrorMessage(error, 'Không thể tải lịch sử nhận sân.'));
      } finally {
        if (version === historyVersion.current) setHistoryLoading(false);
      }
    },
    [date, owner],
  );
  useEffect(() => {
    if (tab !== 'history' || !focused) return;
    const timer = setTimeout(() => void loadHistory(), 300);
    return () => {
      clearTimeout(timer);
      invalidateHistory();
    };
  }, [focused, invalidateHistory, loadHistory, tab]);

  const lookup = (value: string, method: 'BOOKING_CODE' | 'QR_CODE') => {
    const version = ++lookupVersion.current;
    Keyboard.dismiss();
    setScan(false);
    setResult(null);
    setCheckout(null);
    setActionError('');
    const proof: Evidence =
      method === 'QR_CODE' ? { method, qrCode: value } : { method, bookingCode: value.trim() };
    void run(async () => {
      try {
        const response = await owner.workspace.lookupCheckIn(
          method === 'QR_CODE' ? { qrCode: value } : { bookingCode: value.trim() },
        );
        if (version !== lookupVersion.current) return;
        setEvidence(proof);
        setResult(response);
      } catch (error) {
        if (version === lookupVersion.current)
          setActionError(getErrorMessage(error, 'Không thể đối chiếu đơn đặt sân.'));
      }
    });
  };
  const confirmCheckIn = useCallback(
    async (paymentMode: PaymentCollectionMode) => {
      if (!result || confirming.current || !checkInPaymentModes(result).includes(paymentMode))
        return;
      confirming.current = true;
      setActionError('');
      try {
        const booking = await owner.workspace.getBooking(result.booking.bookingId);
        if (paymentMode === 'ONLINE' && !remainingPaymentReceived(booking))
          throw new Error('payOS chưa xác nhận khoản còn lại. Vui lòng chờ thanh toán.');
        if (paymentMode === 'CASH' && !remainingPaymentReceived(booking)) {
          for (const id of pendingRemainingPaymentIds(booking, checkout?.paymentId))
            await clientFeatures.cancelPayment(id);
        }
        const checkedIn = await owner.workspace.confirmCheckIn({
          bookingId: booking.bookingId,
          paymentMode,
          ...evidence,
        });
        setResult(checkedIn);
        setCheckout(null);
        void loadToday();
        if (tab === 'history') void loadHistory();
      } catch (error) {
        setActionError(getErrorMessage(error, 'Không thể xác nhận nhận sân.'));
        throw error;
      } finally {
        confirming.current = false;
      }
    },
    [checkout?.paymentId, clientFeatures, evidence, loadHistory, loadToday, owner, result, tab],
  );
  useEffect(() => {
    if (!checkout || !result || !canConfirmCheckIn(result) || !focused) return;
    let active = true,
      polling = false;
    const poll = async () => {
      if (!active || polling || confirming.current || AppState.currentState === 'background')
        return;
      polling = true;
      try {
        const booking = await owner.workspace.getBooking(result.booking.bookingId);
        if (active && remainingPaymentReceived(booking)) await run(() => confirmCheckIn('ONLINE'));
      } catch {
        /* Keep the QR visible and retry transient network failures. */
      } finally {
        polling = false;
      }
    };
    const timer = setInterval(() => void poll(), 2000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void poll();
    });
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [checkout, confirmCheckIn, focused, owner, result, run]);
  const closeResult = () => {
    if (busy) return;
    lookupVersion.current++;
    setResult(null);
    setCheckout(null);
    setActionError('');
  };
  const startCheckout = () =>
    void run(async () => {
      if (
        !result ||
        checkout ||
        confirming.current ||
        checkoutStarting.current ||
        !canConfirmCheckIn(result)
      )
        return;
      checkoutStarting.current = true;
      setActionError('');
      try {
        const payment = await owner.workspace.collectPayment(result.booking.bookingId, 'PAYOS');
        if (payment.status === 'SUCCEEDED') {
          await confirmCheckIn('ONLINE');
          return;
        }
        if (!payment.qrCodeContent) throw new Error('Dịch vụ thanh toán không trả mã QR payOS.');
        setCheckout({ paymentId: payment.paymentId, qr: payment.qrCodeContent });
      } catch (error) {
        setActionError(getErrorMessage(error));
        throw error;
      } finally {
        checkoutStarting.current = false;
      }
    });
  const notice = (text: string, success = false) => (
    <View
      accessibilityRole={success ? undefined : 'alert'}
      style={[styles.notice, success && styles.success]}
    >
      <AppIcon
        name={success ? 'check' : 'warning'}
        color={success ? colors.primary : colors.warning}
        size={21}
      />
      <Text style={[styles.noticeText, success && { color: colors.primary }]}>{text}</Text>
    </View>
  );
  const selectedVenue = venues.find((v) => v.venueId === venueId);
  const showBooking = (booking: OwnerBooking) =>
    router.push({ pathname: '/owner/bookings/[id]', params: { id: booking.bookingId } });
  return (
    <Screen>
      <PageHeader title="Nhận sân cho khách" subtitle="Đối chiếu vé, khách hàng và thanh toán" />
      <SegmentedControl
        value={tab}
        onChange={(value) => {
          setTab(value);
          setScan(false);
          setActionError('');
        }}
        options={[
          { value: 'lookup', label: 'Đối soát' },
          { value: 'history', label: 'Lịch sử' },
        ]}
      />
      {contextLoading ? (
        <LoadingState label="Đang tải dữ liệu nhận sân…" />
      ) : contextError ? (
        <>
          {notice(contextError)}
          <PrimaryButton
            label="Thử tải lại cơ sở"
            variant="secondary"
            onPress={() => void loadContext()}
          />
        </>
      ) : !venues.length ? (
        <EmptyState
          title="Chưa có sân để nhận khách"
          description="Hoàn thiện cơ sở và sân thi đấu trước khi tiếp nhận khách."
        />
      ) : tab === 'lookup' ? (
        <>
          <Card style={styles.card}>
            <Title>Tra cứu vé đặt sân</Title>
            <Text style={styles.muted}>
              Mã vé tự xác định cơ sở và sân thuộc phạm vi quản lý của bạn.
            </Text>
            <SegmentedControl
              value={lookupMode}
              onChange={(value) => {
                lookupVersion.current++;
                setLookupMode(value);
                setScan(false);
                setCode('');
                setActionError('');
              }}
              options={[
                { value: 'code', label: 'Mã đặt sân' },
                { value: 'qr', label: 'Mã QR' },
              ]}
            />
            {lookupMode === 'code' ? (
              <>
                <FormField
                  label="Mã đặt sân"
                  placeholder="Ví dụ GS12AB34"
                  helper="Nhập mã trên vé điện tử, không phân biệt hoa thường."
                  value={code}
                  editable={!busy}
                  onChangeText={setCode}
                  maxLength={500}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="search"
                  onSubmitEditing={() => {
                    if (code.trim() && !busy) lookup(code, 'BOOKING_CODE');
                  }}
                />
                <PrimaryButton
                  label="Tra cứu"
                  icon="search"
                  loading={busy}
                  disabled={!code.trim()}
                  onPress={() => lookup(code, 'BOOKING_CODE')}
                />
              </>
            ) : (
              <>
                {scan && permission?.granted && focused ? (
                  <View style={styles.camera}>
                    <CameraView
                      style={{ flex: 1 }}
                      facing="back"
                      barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                      onMountError={() => {
                        setScan(false);
                        setActionError(
                          'Không thể mở máy quay. Hãy kiểm tra quyền camera hoặc nhập mã đặt sân.',
                        );
                      }}
                      onBarcodeScanned={({ data }) => {
                        if (scanned.current) return;
                        scanned.current = true;
                        lookup(data, 'QR_CODE');
                      }}
                    />
                  </View>
                ) : (
                  <View style={styles.cameraGuide}>
                    <AppIcon name="camera" color={colors.primary} size={36} />
                    <Title>Đưa mã QR vào giữa khung hình</Title>
                    <Text style={styles.muted}>
                      {cameraSettingsRequired
                        ? 'Bật quyền Máy ảnh trong Cài đặt → Quyền, rồi quay lại để quét vé.'
                        : 'Quét mã trên vé đặt sân của khách.'}
                    </Text>
                  </View>
                )}
                <PrimaryButton
                  label={
                    scan
                      ? 'Dừng máy quay'
                      : cameraSettingsRequired
                        ? 'Mở cài đặt camera'
                        : 'Mở máy quay'
                  }
                  icon="camera"
                  variant="secondary"
                  disabled={busy}
                  onPress={() =>
                    void run(async () => {
                      if (scan) {
                        setScan(false);
                        return;
                      }
                      setActionError('');
                      const currentPermission = await getPermission();
                      if (!currentPermission.granted && !currentPermission.canAskAgain) {
                        await Linking.openSettings();
                        return;
                      }
                      if (!currentPermission.granted && !(await requestPermission()).granted) {
                        setActionError(
                          'Cần quyền camera để quét mã. Bạn có thể chuyển sang nhập mã đặt sân.',
                        );
                        return;
                      }
                      scanned.current = false;
                      setScan(true);
                    })
                  }
                />
              </>
            )}
            {actionError && !result ? notice(actionError) : null}
          </Card>
          <Card style={styles.card}>
            <Title>Quy trình đối soát</Title>
            {[
              'Quét QR hoặc nhập mã vé',
              'Kiểm tra đúng sân và khung giờ',
              'Đối chiếu khách và thanh toán',
              'Xác nhận nhận sân',
            ].map((step, index) => (
              <View key={step} style={styles.step}>
                <Text style={styles.stepNumber}>{index + 1}</Text>
                <Text style={styles.text}>{step}</Text>
              </View>
            ))}
          </Card>
          <Card style={styles.card}>
            <Title>Đơn đặt sân hôm nay</Title>
            <Text style={styles.muted}>
              Theo dõi {todayBookings.length} đơn trên toàn bộ cơ sở.
            </Text>
            {todayLoading ? (
              <LoadingState />
            ) : todayError ? (
              <>
                {notice(todayError)}
                <PrimaryButton
                  label="Thử tải lại đơn hôm nay"
                  variant="secondary"
                  onPress={() => void loadToday()}
                />
              </>
            ) : !todayBookings.length ? (
              <EmptyState title="Chưa có đơn đặt sân hôm nay" />
            ) : (
              todayBookings.slice(0, 5).map((booking) => (
                <Pressable
                  key={booking.bookingId}
                  accessibilityRole="button"
                  accessibilityLabel={`Xem đơn ${booking.bookingCode}`}
                  style={styles.bookingRow}
                  onPress={() => showBooking(booking)}
                >
                  <View style={styles.flex}>
                    <Text style={styles.strong}>
                      {formatTime(booking.startTime)} – {formatTime(booking.endTime)} ·{' '}
                      {booking.courtName}
                    </Text>
                    <Text style={styles.text}>{booking.bookingCode}</Text>
                    <Text style={styles.muted}>
                      {booking.customerName || booking.walkInCustomerName || 'Khách đặt sân'}
                    </Text>
                    <StatusBadge label={booking.status} />
                  </View>
                  <AppIcon name="chevronRight" color={colors.textMuted} size={20} />
                </Pressable>
              ))
            )}
            {todayBookings.length > 5 ? (
              <PrimaryButton
                label={`Xem tất cả ${todayBookings.length} đơn hôm nay`}
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/owner/bookings',
                    params: { fromDate: today(), toDate: today() },
                  })
                }
              />
            ) : null}
            <PrimaryButton
              label="Tạo đơn khách vãng lai"
              icon="add"
              variant="secondary"
              onPress={() => {
                setCreatedBooking(null);
                setActionError('');
                setWalkInOpen(true);
              }}
            />
          </Card>
        </>
      ) : (
        <Card style={styles.card}>
          <Title>Lịch sử nhận sân</Title>
          <DateField label="Ngày nhận sân" value={date} onChange={setDate} clearable={false} />
          <PrimaryButton
            label="Tải lại lịch sử"
            icon="refresh"
            variant="secondary"
            disabled={!validVenueDate(date)}
            loading={historyLoading}
            onPress={() => void loadHistory()}
          />
          {historyLoading ? (
            <LoadingState />
          ) : historyError ? (
            notice(historyError)
          ) : !history.length ? (
            <EmptyState title="Chưa có lượt nhận sân trong ngày đã chọn" />
          ) : (
            history.map((item) => (
              <Pressable
                key={item.checkIn?.checkInId ?? item.booking.bookingId}
                accessibilityRole="button"
                accessibilityLabel={`Xem đơn ${item.booking.bookingCode}`}
                style={styles.bookingRow}
                onPress={() => showBooking(item.booking)}
              >
                <View style={styles.flex}>
                  <Text style={styles.strong}>
                    {item.booking.bookingCode} · {item.booking.courtName}
                  </Text>
                  <Text style={styles.text}>
                    {item.booking.customerName ||
                      item.booking.walkInCustomerName ||
                      'Khách đặt sân'}
                  </Text>
                  <Text style={styles.muted}>
                    {formatTime(item.booking.startTime)} – {formatTime(item.booking.endTime)}
                  </Text>
                  <Text style={styles.muted}>
                    {methodLabel(item.checkIn?.method)} ·{' '}
                    {formatDateTime(item.checkIn?.checkedInAt)}
                  </Text>
                  <Text style={styles.strong}>
                    {formatCurrency(item.checkIn?.remainingAmountCollected ?? 0)} đã đối soát
                  </Text>
                </View>
                <AppIcon name="chevronRight" color={colors.textMuted} size={20} />
              </Pressable>
            ))
          )}
          {pages > 1 ? (
            <>
              <Copy>
                Trang {page + 1}/{pages} · {historyTotal} lượt nhận sân
              </Copy>
              <View style={styles.pager}>
                <View style={styles.flex}>
                  <PrimaryButton
                    label="Trang trước"
                    variant="secondary"
                    disabled={page === 0 || historyLoading}
                    onPress={() => void loadHistory(page - 1)}
                  />
                </View>
                <View style={styles.flex}>
                  <PrimaryButton
                    label="Trang sau"
                    variant="secondary"
                    disabled={page + 1 >= pages || historyLoading}
                    onPress={() => void loadHistory(page + 1)}
                  />
                </View>
              </View>
            </>
          ) : null}
        </Card>
      )}
      <ModalPanel
        visible={!!result}
        title="Thông tin nhận sân"
        subtitle="Đối chiếu đơn đặt sân"
        onClose={closeResult}
        closeDisabled={busy}
        contentKey={result?.booking.bookingId}
        footer={
          result && !result.checkIn ? (
            <View style={styles.card}>
              {result.checkInEligible === false
                ? notice(
                    `Chưa thể xác nhận nhận sân\n${result.checkInMessage || 'Vé chưa đủ điều kiện nhận sân.'}`,
                  )
                : null}
              {result.outstandingAmount > 0 ? (
                <>
                  <PrimaryButton
                    label="Đã thu tiền mặt · Nhận sân"
                    icon="bank"
                    loading={busy}
                    disabled={!canConfirmCheckIn(result)}
                    onPress={() =>
                      void run(
                        () => confirmCheckIn('CASH'),
                        'Đã thu tiền mặt và nhận sân thành công.',
                      )
                    }
                  />
                  <PrimaryButton
                    label="Chuyển khoản payOS"
                    icon="camera"
                    variant="secondary"
                    disabled={busy || !!checkout || !canConfirmCheckIn(result)}
                    onPress={startCheckout}
                  />
                </>
              ) : (
                <PrimaryButton
                  label="Xác nhận nhận sân"
                  icon="check"
                  loading={busy}
                  disabled={!canConfirmCheckIn(result)}
                  onPress={() => void run(() => confirmCheckIn('NONE'), 'Nhận sân thành công.')}
                />
              )}
            </View>
          ) : undefined
        }
      >
        {result ? (
          <>
            <OwnerBookingSummary
              booking={result.booking}
              outstandingAmount={result.outstandingAmount}
              badge={
                <StatusBadge
                  label={
                    result.checkIn
                      ? 'Đã nhận sân'
                      : result.checkInEligible === false
                        ? 'Chưa thể nhận sân'
                        : 'Đủ điều kiện nhận sân'
                  }
                  tone={result.checkInEligible === false && !result.checkIn ? 'warning' : 'success'}
                />
              }
            />
            {result.checkIn ? (
              notice(
                `Nhận sân thành công\n${methodLabel(result.checkIn.method)} · ${formatDateTime(result.checkIn.checkedInAt)}`,
                true,
              )
            ) : (
              <>
                {result.outstandingAmount > 0
                  ? notice(
                      `Thu ${formatCurrency(result.outstandingAmount)} còn lại trước khi nhận sân. Khách thanh toán bằng tiền mặt hoặc chuyển khoản payOS.`,
                    )
                  : null}
                {checkout ? (
                  <>
                    <BookingQr
                      value={checkout.qr}
                      code={result.booking.bookingCode}
                      showSaveAction={false}
                    />
                    <Text accessibilityLiveRegion="polite" style={styles.text}>
                      Đang chờ payOS xác nhận {formatCurrency(result.outstandingAmount)}. Sân tự
                      nhận khi khách chuyển khoản xong.
                    </Text>
                  </>
                ) : null}
              </>
            )}
            {actionError ? notice(actionError) : null}
          </>
        ) : null}
      </ModalPanel>
      <ModalPanel
        visible={walkInOpen}
        title={createdBooking ? 'Đã tạo đơn khách vãng lai' : 'Khách vãng lai'}
        subtitle={
          createdBooking
            ? 'Vé đã được phát hành, cần đối soát trước khi nhận sân.'
            : 'Chọn sân và khung giờ trống trong hôm nay'
        }
        closeDisabled={busy}
        onClose={() => setWalkInOpen(false)}
      >
        {createdBooking ? (
          <>
            <OwnerBookingSummary booking={createdBooking} />
            {createdBooking.qrCode ? (
              <BookingQr value={createdBooking.qrCode} code={createdBooking.bookingCode} />
            ) : null}
            <PrimaryButton
              label="Đối soát nhận sân"
              onPress={() => {
                setWalkInOpen(false);
                setCode(createdBooking.bookingCode);
                setLookupMode('code');
                setTab('lookup');
                lookup(createdBooking.bookingCode, 'BOOKING_CODE');
              }}
            />
          </>
        ) : (
          <>
            <SegmentedControl
              value={venueId}
              onChange={(value) => {
                setVenueId(value);
                setCourtId('');
                setSlots([]);
                setSlotId('');
              }}
              options={[
                { value: '', label: 'Chọn cơ sở' },
                ...venues.map((v) => ({ value: v.venueId, label: v.name })),
              ]}
            />
            <SegmentedControl
              value={courtId}
              onChange={(value) => {
                setCourtId(value);
                setSlots([]);
                setSlotId('');
              }}
              options={(selectedVenue?.courts ?? [])
                .filter((c) => c.active)
                .map((c) => ({ value: c.venueCourtId, label: c.name }))}
            />
            <PrimaryButton
              label="Xem khung giờ trống hôm nay"
              variant="secondary"
              disabled={!courtId}
              loading={busy}
              onPress={() =>
                void run(async () => {
                  setSlotId('');
                  setSlots(await owner.workspace.getSlots(courtId, today(), today()));
                })
              }
            />
            <SegmentedControl
              value={slotId}
              onChange={setSlotId}
              options={slots
                .filter((s) => s.status === 'AVAILABLE' && !s.tournamentId)
                .map((s) => ({
                  value: s.timeSlotId,
                  label: `${formatTime(s.startTime)}–${formatTime(s.endTime)} · ${formatCurrency(s.pricePerHour)}/giờ`,
                }))}
            />
            <FormField label="Tên khách" value={name} onChangeText={setName} maxLength={120} />
            <FormField
              label="Điện thoại khách"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={20}
            />
            <PrimaryButton
              label="Tạo đơn khách vãng lai"
              loading={busy}
              disabled={
                !slotId || name.trim().length < 2 || !/^\+?[0-9 .-]{8,20}$/.test(phone.trim())
              }
              onPress={() =>
                void run(async () => {
                  const response = await owner.workspace.walkIn({
                    venueCourtId: courtId,
                    timeSlotId: slotId,
                    customerName: name.trim(),
                    customerPhone: phone.trim(),
                  });
                  setCreatedBooking(response.booking);
                  setName('');
                  setPhone('');
                  setSlotId('');
                  setSlots([]);
                  void loadToday();
                }, 'Đã tạo đơn và phát hành vé nhận sân.')
              }
            />
          </>
        )}
      </ModalPanel>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: { gap: 14 },
    flex: { flex: 1, minWidth: 0, gap: 5 },
    text: {
      fontFamily: fonts.regular,
      fontSize: 13,
      lineHeight: 21,
      color: colors.text,
      flexShrink: 1,
    },
    muted: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 20, color: colors.textMuted },
    strong: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 21, color: colors.text },
    camera: { height: 260, borderRadius: 16, overflow: 'hidden' },
    cameraGuide: { alignItems: 'center', gap: 10, paddingVertical: 26 },
    notice: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      padding: 14,
      borderRadius: 14,
      backgroundColor: colors.warningSoft,
    },
    noticeText: {
      flex: 1,
      fontFamily: fonts.regular,
      fontSize: 13,
      lineHeight: 21,
      color: colors.warning,
    },
    success: { backgroundColor: colors.primarySoft },
    step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    stepNumber: {
      width: 28,
      height: 28,
      borderRadius: 14,
      textAlign: 'center',
      lineHeight: 28,
      fontFamily: fonts.bold,
      color: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    bookingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
      minHeight: 52,
      borderTopWidth: 1,
      borderColor: colors.border,
    },
    pager: { flexDirection: 'row', gap: 10 },
  });
