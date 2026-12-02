import { BookingStatus, getErrorMessage, type Booking } from '@/application';
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../../components/app-icon';
import {
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { Pager } from '../../components/remote-data';
import { useApplication } from '../../providers/application-provider';
import { fonts, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { formatCurrency, formatDate, formatTime } from '../../utils/formatters';
import {
  bookingCountdown,
  bookingDay,
  bookingLabels,
  bookingMoneyLine,
  bookingTone,
} from '../../utils/booking-view';

export { bookingLabels, bookingTone } from '../../utils/booking-view';

type StatusFilter = 'ALL' | 'UPCOMING' | BookingStatus;
const filters: { value: StatusFilter; label: string; title: string; description: string }[] = [
  {
    value: 'ALL',
    label: 'Tất cả',
    title: 'Bạn chưa đặt sân nào',
    description: 'Tìm một sân gần bạn, chọn khung giờ và giữ chỗ trong vài bước.',
  },
  {
    value: 'UPCOMING',
    label: 'Sắp diễn ra',
    title: 'Chưa có trận nào sắp tới',
    description: 'Lượt đặt đã xác nhận sẽ nằm ở đây kèm vé QR để nhận sân.',
  },
  {
    value: BookingStatus.COMPLETED,
    label: 'Đã chơi',
    title: 'Chưa có lượt chơi hoàn thành',
    description: 'Sau mỗi lượt chơi, bạn có thể đánh giá sân ngay trên vé.',
  },
  {
    value: BookingStatus.NO_SHOW,
    label: 'Không đến',
    title: 'Không có lượt nào bỏ lỡ',
    description: 'Lượt đã cọc mà hết giờ chơi chưa nhận sân sẽ nằm ở đây.',
  },
  {
    value: BookingStatus.REFUND_PENDING,
    label: 'Chờ hoàn tiền',
    title: 'Không có khoản nào chờ hoàn',
    description: 'Yêu cầu hủy được chấp thuận sẽ hiện ở đây cho tới khi tiền về tài khoản.',
  },
  {
    value: BookingStatus.REFUNDED,
    label: 'Đã hoàn tiền',
    title: 'Chưa có khoản hoàn nào',
    description: 'Các lượt đã hoàn cọc sẽ được lưu ở đây.',
  },
  {
    value: BookingStatus.CANCELLED,
    label: 'Đã hủy',
    title: 'Không có lượt nào bị hủy',
    description: 'Lượt đặt bạn hủy hoặc hết giờ giữ chỗ sẽ nằm ở đây.',
  },
];

export function BookingsScreen({
  onBooking,
  onVenues,
}: {
  onBooking: (id: string) => void;
  onVenues: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const backgrounds = {
    success: colors.primarySoft,
    warning: colors.warningSoft,
    danger: colors.dangerSoft,
    info: colors.infoSoft,
    neutral: colors.surfaceMuted,
  };
  const { bookings } = useApplication();
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [items, setItems] = useState<Booking[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [counts, setCounts] = useState<Partial<Record<StatusFilter, number>>>({});
  const requestVersion = useRef(0);
  const countVersion = useRef(0);
  const activeFilter = filters.find((filter) => filter.value === status) ?? filters[0];

  useFocusEffect(
    useCallback(() => {
      const version = ++countVersion.current;
      void Promise.all(
        filters.map(async (filter) => {
          try {
            const result = await bookings.getMyHistory(filter.value, 0, 1);
            return [filter.value, result.meta.total] as const;
          } catch {
            return null;
          }
        }),
      ).then((result) => {
        if (version === countVersion.current)
          setCounts(Object.fromEntries(result.filter((item) => item !== null)));
      });
      return () => {
        countVersion.current++;
      };
    }, [bookings]),
  );

  const load = useCallback(
    async (targetPage = 0) => {
      const version = ++requestVersion.current;
      setLoading(true);
      setError('');
      setPage(targetPage);
      try {
        const result = await bookings.getMyHistory(status, targetPage, 12);
        if (version !== requestVersion.current) return;
        setItems(result.result);
        setPage(result.meta.page);
        setTotal(result.meta.total);
        setCounts((current) => ({ ...current, [status]: result.meta.total }));
      } catch (error) {
        if (version === requestVersion.current)
          setError(getErrorMessage(error, 'Kiểm tra kết nối mạng rồi thử lại.'));
      } finally {
        if (version === requestVersion.current) setLoading(false);
      }
    },
    [bookings, status],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        requestVersion.current++;
      };
    }, [load]),
  );

  return (
    <Screen>
      <PageHeader
        title="Vé đặt sân của tôi"
        subtitle="Vé điện tử nhận sân, yêu cầu hủy và tiến độ hoàn tiền."
      />
      <PrimaryButton label="Đặt sân mới" icon="add" variant="secondary" onPress={onVenues} />
      <SegmentedControl
        value={status}
        options={filters.map((filter) => ({
          value: filter.value,
          label: `${filter.label}${counts[filter.value] !== undefined ? ` (${counts[filter.value]})` : ''}`,
        }))}
        onChange={setStatus}
      />
      {loading ? (
        <LoadingState />
      ) : error ? (
        <Card style={styles.state}>
          <EmptyState title="Không tải được vé đặt sân" description={error} icon="warning" />
          <PrimaryButton label="Thử lại" icon="refresh" onPress={() => void load(page)} />
        </Card>
      ) : items.length === 0 ? (
        <Card style={styles.state}>
          <EmptyState
            title={activeFilter.title}
            description={activeFilter.description}
            icon="bookings"
          />
          <PrimaryButton label="Tìm sân" onPress={onVenues} icon="search" />
        </Card>
      ) : (
        <>
          <Text style={styles.count}>
            {total} vé · {activeFilter.label}
          </Text>
          {items.map((booking) => {
            const money = bookingMoneyLine(booking);
            const day = bookingDay(booking);
            const active = ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'].includes(booking.status);
            const countdown = bookingCountdown(booking);
            return (
              <Pressable
                key={booking.bookingId}
                accessibilityRole="button"
                accessibilityLabel={`${booking.courtName || 'Sân thể thao'}, ${booking.venueName || 'Cơ sở thể thao'}, ${formatDate(booking.playDate)}, ${bookingLabels[booking.status]}, ${booking.bookingCode}`}
                onPress={() => onBooking(booking.bookingId)}
                style={({ pressed }) => [styles.ticket, pressed && { opacity: 0.75 }]}
              >
                <View style={[styles.stub, active && styles.activeStub]}>
                  <Text style={styles.month}>TH {day.getMonth() + 1}</Text>
                  <Text style={[styles.day, active && styles.activeDay]}>
                    {String(day.getDate()).padStart(2, '0')}
                  </Text>
                  <Text style={styles.weekday}>
                    {new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(day)}
                  </Text>
                </View>
                <View style={styles.body}>
                  <View style={styles.main}>
                    <View style={styles.top}>
                      <StatusBadge
                        label={bookingLabels[booking.status] || booking.status}
                        tone={bookingTone(booking.status)}
                      />
                      {countdown ? <Text style={styles.countdown}>{countdown}</Text> : null}
                    </View>
                    <Text style={styles.court}>{booking.courtName || 'Sân thể thao'}</Text>
                    <Text style={styles.venue}>{booking.venueName || 'Cơ sở thể thao'}</Text>
                    <Text style={styles.time}>
                      {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                    </Text>
                    <View style={[styles.money, { backgroundColor: backgrounds[money.tone] }]}>
                      <Text style={styles.moneyLabel}>{money.label}</Text>
                      {money.amount !== undefined ? (
                        <Text style={styles.amount}>{formatCurrency(money.amount)}</Text>
                      ) : null}
                    </View>
                  </View>
                  <View style={styles.footer}>
                    <Text style={styles.code}>{booking.bookingCode}</Text>
                    <AppIcon name="chevronRight" size={20} color={colors.primary} />
                  </View>
                </View>
              </Pressable>
            );
          })}
          {total > 12 ? (
            <Pager
              page={page}
              total={total}
              size={12}
              loading={loading}
              onChange={(next) => void load(next)}
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    state: { gap: 12 },
    count: { color: colors.textMuted, fontFamily: fonts.semibold, fontSize: 13 },
    ticket: {
      flexDirection: 'row',
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 20,
      overflow: 'hidden',
    },
    stub: {
      width: 74,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 8,
      backgroundColor: colors.surfaceMuted,
      borderRightWidth: 1,
      borderColor: colors.border,
      borderStyle: 'dashed',
      gap: 4,
    },
    activeStub: { backgroundColor: colors.primarySoft },
    month: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 11 },
    day: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 30 },
    activeDay: { color: colors.primary },
    weekday: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 10,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    body: { flex: 1, minWidth: 0 },
    main: { padding: 14, gap: 7 },
    top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
    countdown: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 11 },
    court: { color: colors.text, fontFamily: fonts.bold, fontSize: 16 },
    venue: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13 },
    time: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
    money: {
      backgroundColor: colors.surfaceMuted,
      borderRadius: 12,
      padding: 10,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 6,
    },
    moneyLabel: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 11,
      flexShrink: 1,
    },
    amount: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 14 },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderTopWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    code: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.5 },
  });
