import {
  venueBasicFacilities,
  venueBookingDate,
  venueDetailReturnPath,
  venueFullAddress,
  venueSlotAvailable,
  venueSlotEstimate,
  venueSlotLabel,
  type TimeSlot,
  type Venue,
  type VenueCourt,
} from '@/application';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { VenueFacilityLayout } from '../../components/facility-layout';
import { BusinessChatButton } from '../../components/business-chat-button';
import { VenueAction } from '../../components/venue-action';
import { VenueGallery } from '../../components/venue-gallery';
import { VenueBookingDate } from '../../components/venue-booking-date';
import { VenueReviews } from '../../components/venue-reviews';
import { useVenueFavorites } from '../../components/use-venue-favorites';
import { VenueCheckout } from '../../components/venue-checkout';
import { AssistantMark } from '../../components/assistant-window';
import { Copy, sportOptions, useAction } from '../../components/feature-ui';
import { useRemote } from '../../components/remote-data';
import {
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
} from '../../components/ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { formatCurrency, formatDate, formatTime } from '../../utils/formatters';

type Props = { venueId: string; onBack: () => void; onBooking: (id: string) => void };
export function VenueDetailScreen(props: Props) {
  return <VenueDetails key={props.venueId} {...props} />;
}
function VenueDetails({ venueId, onBack, onBooking }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { venues } = useApplication();
  const { user } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{
    date?: string;
    courtId?: string;
    timeSlotId?: string;
    matchmakingSessionId?: string;
    checkout?: string;
  }>();
  const [date, setDate] = useState(() => venueBookingDate(params.date));
  const requestedCheckout = useRef(params.checkout === '1');
  const [courtId, setCourtId] = useState(params.courtId);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'layout' | 'reviews'>('overview');
  const [checkoutSelection, setCheckoutSelection] = useState<{
    venue: Venue;
    court: VenueCourt;
    slot: TimeSlot;
    date: string;
  } | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [bookingError, setBookingError] = useState('');
  const { busy, run } = useAction();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const bookingY = useRef(0);
  const requestedSlot = useRef(params.timeSlotId);
  const remote = useRemote(useCallback(() => venues.getById(venueId), [venueId, venues]));
  const venue = remote.data;
  const court =
    venue?.courts?.find((c) => c.venueCourtId === courtId && c.active) ??
    venue?.courts?.find((c) => c.active);
  const selectedCourtId = court?.venueCourtId;
  const isActive = venue?.active;
  const slotRemote = useRemote(
    useCallback(async () => {
      if (!selectedCourtId || !isActive)
        return { courtId: selectedCourtId, date, items: [] as TimeSlot[] };
      for (let attempt = 0; ; attempt++) {
        try {
          return {
            courtId: selectedCourtId,
            date,
            items: (await venues.getCourtSlots(selectedCourtId, date)).sort((a, b) =>
              a.startTime.localeCompare(b.startTime),
            ),
          };
        } catch (error) {
          const candidate = error as { statusCode?: number; message?: string };
          if (
            attempt >= 2 ||
            !(
              [502, 503, 504].includes(candidate.statusCode ?? 0) ||
              /temporarily unavailable|service.+unavailable/i.test(candidate.message ?? '')
            )
          )
            throw error;
          await new Promise<void>((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
        }
      }
    }, [date, selectedCourtId, isActive, venues]),
  );
  const slots =
    slotRemote.data?.courtId === selectedCourtId && slotRemote.data?.date === date
      ? slotRemote.data.items
      : [];
  const selected = slots.find(
    (slot) => slot.timeSlotId === selectedSlotId && venueSlotAvailable(slot, date, now),
  );
  const estimate = selected ? venueSlotEstimate(selected) : null;
  useEffect(() => {
    if (requestedCheckout.current && selected && venue && court && user) {
      requestedCheckout.current = false;
      setCheckoutSelection({ venue, court, slot: selected, date });
    }
  }, [selected, venue, court, user, date]);
  const returnTo = venueDetailReturnPath(
    venueId,
    date,
    selectedCourtId,
    selected?.timeSlotId,
    params.matchmakingSessionId,
  );
  const signIn = useCallback(
    () => router.push({ pathname: '/login', params: { redirect: returnTo } }),
    [returnTo, router],
  );
  const favorite = useVenueFavorites(venue ? [venueId] : [], signIn);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (
      requestedSlot.current &&
      selectedCourtId &&
      !slotRemote.loading &&
      slotRemote.data?.date === date &&
      slotRemote.data.courtId === selectedCourtId
    ) {
      const slot = slotRemote.data.items.find((s) => s.timeSlotId === requestedSlot.current);
      if (slot && venueSlotAvailable(slot, date)) setSelectedSlotId(slot.timeSlotId);
      requestedSlot.current = undefined;
    }
  }, [date, selectedCourtId, slotRemote.data, slotRemote.loading]);
  const changeDate = (value: string) => {
    requestedSlot.current = undefined;
    setSelectedSlotId(null);
    setBookingError('');
    setDate(value);
  };
  const changeCourt = (value: string) => {
    requestedSlot.current = undefined;
    setSelectedSlotId(null);
    setBookingError('');
    setCourtId(value);
  };
  const goBooking = () =>
    scroll.current?.scrollTo({ y: Math.max(0, bookingY.current - 12), animated: true });
  const share = () =>
    void run(async () => {
      const url = `https://goatsports.click/venues/${encodeURIComponent(venueId)}`;
      if (
        Platform.OS === 'web' &&
        typeof navigator.share !== 'function' &&
        navigator.clipboard?.writeText
      ) {
        await navigator.clipboard.writeText(url);
        showToast('Đã sao chép liên kết sân.', 'success');
        return;
      }
      try {
        await Share.share({
          title: venue?.name,
          message: `${venue?.name ?? 'GOAT Sports'}\n${url}`,
        });
      } catch (error) {
        if ((error as { name?: string }).name !== 'AbortError') throw error;
      }
    });
  const confirm = () => {
    if (!selected) {
      goBooking();
      return;
    }
    if (!user) {
      signIn();
      return;
    }
    setBookingError('');
    if (venue && court) setCheckoutSelection({ venue, court, slot: selected, date });
  };
  const assistantAction = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Mở trợ lý GOAT AI"
      onPress={() => router.push('/player/assistant')}
      style={{
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AssistantMark size={30} />
    </Pressable>
  );
  if (remote.loading)
    return (
      <Screen scrollRef={scroll}>
        <PageHeader title="Chi tiết sân" onBack={onBack} action={assistantAction} />
        <LoadingState label="Đang tải thông tin sân…" />
      </Screen>
    );
  if (!venue || remote.error)
    return (
      <Screen scrollRef={scroll}>
        <PageHeader title="Chi tiết sân" onBack={onBack} action={assistantAction} />
        <Card style={{ gap: 12 }}>
          <EmptyState
            title="Không tải được thông tin sân"
            description={remote.error || 'Sân không còn khả dụng.'}
            icon="stadium"
          />
          <PrimaryButton label="Thử lại thông tin sân" onPress={() => void remote.reload()} />
        </Card>
      </Screen>
    );
  const address = venueFullAddress(venue);
  const mapTarget =
    venue.latitude != null && venue.longitude != null
      ? `${venue.latitude},${venue.longitude}`
      : address;
  const sports = [
    ...new Set([...(venue.sportTypes ?? []), ...(venue.courts ?? []).map((c) => c.sportType)]),
  ];
  const findPlayers = () =>
    router.push({
      pathname: '/player/feed',
      params: {
        compose: 'find-players',
        venue: `partner:${venue.venueId}`,
        sportType: court?.sportType ?? sports[0],
      },
    });
  const footer = (
    <View style={[styles.footer, { paddingBottom: Math.max(12, insets.bottom) }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.muted}>{selected ? 'Tạm tính' : 'Giá sân từ'}</Text>
        <Text style={styles.footerPrice}>
          {selected
            ? estimate?.total == null
              ? 'Liên hệ'
              : formatCurrency(estimate.total)
            : venue.minPrice == null
              ? 'Liên hệ'
              : formatCurrency(venue.minPrice)}
          {!selected && venue.minPrice != null ? <Text style={styles.muted}>/giờ</Text> : null}
        </Text>
        <Text style={styles.small} numberOfLines={1}>
          {selected
            ? `${formatDate(date)} · ${formatTime(selected.startTime)}–${formatTime(selected.endTime)}`
            : 'Chọn sân và khung giờ phù hợp'}
        </Text>
      </View>
      <View style={{ maxWidth: '48%' }}>
        <PrimaryButton
          label={selected ? 'Đặt sân' : 'Chọn giờ'}
          icon="bookings"
          disabled={!venue.active || !court}
          loading={busy}
          onPress={confirm}
        />
      </View>
    </View>
  );
  return (
    <Screen scrollRef={scroll} contentStyle={{ gap: 14, paddingBottom: 28 }} footer={footer}>
      <PageHeader title="Chi tiết sân" onBack={onBack} action={assistantAction} />
      <VenueGallery images={venue.imageUrls} name={venue.name} />
      <View style={{ gap: 9 }}>
        <Text style={styles.name}>{venue.name}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Xem đánh giá sân"
          style={styles.inline}
          onPress={() => setTab('reviews')}
        >
          <AppIcon name="star" color={colors.gold} size={18} />
          <Text style={styles.meta}>
            {venue.totalReviews > 0
              ? `${(venue.averageRating ?? 0).toFixed(1)} (${venue.totalReviews} đánh giá)`
              : 'Chưa có đánh giá'}
          </Text>
        </Pressable>
        {mapTarget ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xem sân trên bản đồ"
            onPress={() =>
              void Linking.openURL(
                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapTarget)}`,
              )
            }
            style={[styles.inline, { alignItems: 'flex-start', minHeight: 36 }]}
          >
            <AppIcon name="location" color={colors.primary} size={18} />
            <Text style={[styles.meta, { color: colors.primary, flex: 1 }]}>
              {address || 'Xem vị trí sân trên bản đồ'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.actions}>
        <BusinessChatButton
          ownerId={venue.ownerId}
          subjectType="VENUE"
          subjectId={venue.venueId}
          compact
          returnTo={returnTo}
        />
        <VenueAction
          label={favorite.values[venueId] ? 'Đã lưu' : 'Lưu sân'}
          accessibilityLabel={
            favorite.values[venueId] ? 'Bỏ lưu sân yêu thích' : 'Lưu sân yêu thích'
          }
          icon={favorite.values[venueId] ? 'favorite' : 'favorite-border'}
          active={favorite.values[venueId]}
          busy={favorite.pending[venueId]}
          onPress={() => void favorite.toggle(venueId)}
        />
        <VenueAction
          label="Chia sẻ"
          accessibilityLabel="Chia sẻ sân"
          icon="share"
          onPress={share}
        />
        <VenueAction
          label="Tìm bạn chơi"
          accessibilityLabel="Tìm người chơi ở sân này"
          icon="group-add"
          onPress={findPlayers}
        />
      </View>
      <View style={styles.tags}>
        {sports.map((s) => (
          <Text key={s} style={styles.tag}>
            {sportOptions.find((o) => o.value === s)?.label ?? s}
          </Text>
        ))}
        {(venue.amenities ?? []).map((a) => (
          <Text key={a} style={styles.tag}>
            {a}
          </Text>
        ))}
      </View>
      <View style={styles.tabs}>
        {[
          { value: 'overview' as const, label: 'Tổng quan' },
          { value: 'layout' as const, label: 'Sơ đồ tiện ích' },
          { value: 'reviews' as const, label: `Đánh giá (${venue.totalReviews ?? 0})` },
        ].map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: tab === option.value }}
            onPress={() => setTab(option.value)}
            style={[styles.tab, tab === option.value && { borderBottomColor: colors.primary }]}
          >
            <Text style={[styles.tabText, tab === option.value && { color: colors.primary }]}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'overview' ? (
        <>
          <View style={styles.overview}>
            <Info icon="stadium" label={`${venue.totalCourts ?? venue.courts?.length ?? 0} sân`} />
            <Info
              icon="clock"
              label={`${formatTime(venue.openTime)}–${formatTime(venue.closeTime)}`}
            />
            {venueBasicFacilities(venue.facilityLayout?.items).map((item) => (
              <Info
                key={item.id}
                icon={
                  item.type === 'WC' ? 'users' : item.type === 'PARKING' ? 'business' : 'document'
                }
                label={item.label}
              />
            ))}
          </View>
          <Card style={{ gap: 12 }}>
            <Text style={styles.title}>Mô tả sân</Text>
            <Text style={styles.description}>
              {venue.description || 'Chủ sân chưa cập nhật mô tả chi tiết.'}
            </Text>
          </Card>
          <Card style={{ gap: 12 }}>
            <Text style={styles.title}>Liên hệ sân</Text>
            {venue.phone ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Gọi sân ${venue.phone}`}
                style={styles.contact}
                onPress={() => void Linking.openURL(`tel:${venue.phone!.replace(/[^+\d]/g, '')}`)}
              >
                <AppIcon name="phone" color={colors.primary} size={19} />
                <Text style={styles.link}>{venue.phone}</Text>
              </Pressable>
            ) : (
              <Text style={styles.muted}>Chưa có số điện thoại</Text>
            )}
            {venue.email ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gửi email cho sân"
                style={styles.contact}
                onPress={() => void Linking.openURL(`mailto:${venue.email}`)}
              >
                <AppIcon name="mail" color={colors.primary} size={19} />
                <Text style={[styles.link, { flexShrink: 1 }]}>{venue.email}</Text>
              </Pressable>
            ) : null}
            {mapTarget ? (
              <PrimaryButton
                label="Chỉ đường đến sân"
                variant="secondary"
                icon="location"
                onPress={() =>
                  void Linking.openURL(
                    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapTarget)}`,
                  )
                }
              />
            ) : null}
          </Card>
          <Card style={{ gap: 12 }}>
            <Text style={styles.title}>Quy tắc hoàn tiền</Text>
            <Policy venue={venue} />
          </Card>
        </>
      ) : tab === 'layout' ? (
        <>
          <Text style={styles.title}>Sơ đồ tiện ích cơ sở</Text>
          <Text style={styles.muted}>
            Bố trí sân và tiện ích do chủ sân cập nhật. Vuốt ngang để xem chi tiết.
          </Text>
          {venue.facilityLayout?.items?.length ? (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator>
                <View style={{ width: 700 }}>
                  <VenueFacilityLayout
                    layout={venue.facilityLayout}
                    courts={venue.courts ?? []}
                    largeLabels
                  />
                </View>
              </ScrollView>
              <View style={{ gap: 8 }}>
                {(venue.courts ?? []).map((c) => (
                  <Text key={c.venueCourtId} style={styles.meta}>
                    {c.name} ·{' '}
                    {!c.active || c.availabilityStatus === 'INACTIVE'
                      ? 'Tạm ngưng'
                      : c.availabilityStatus === 'MAINTENANCE'
                        ? 'Bảo trì'
                        : 'Đang hoạt động'}
                  </Text>
                ))}
              </View>
            </>
          ) : (
            <EmptyState title="Chủ sân chưa thiết lập sơ đồ tiện ích" icon="stadium" />
          )}
        </>
      ) : null}
      <VenueReviews
        venueId={venueId}
        enabled={tab === 'reviews'}
        average={venue.averageRating}
        total={venue.totalReviews ?? 0}
      />
      <View
        onLayout={(e) => {
          bookingY.current = e.nativeEvent.layout.y;
        }}
      >
        <Card style={{ gap: 14 }}>
          <View style={styles.between}>
            <Text style={styles.title}>Đặt sân ngay</Text>
            <AppIcon name="calendar" color={colors.primary} />
          </View>
          {!venue.active ? (
            <EmptyState title="Cơ sở tạm ngưng nhận đặt sân" icon="stadium" />
          ) : !court ? (
            <EmptyState
              title="Chưa có sân thi đấu đang hoạt động"
              description="Liên hệ chủ sân để biết thêm thông tin."
              icon="stadium"
            />
          ) : (
            <>
              <Text style={styles.label}>Ngày thi đấu</Text>
              <VenueBookingDate date={date} onChange={changeDate} />
              <Text style={styles.label}>Chọn sân thi đấu</Text>
              <View style={styles.courts}>
                {(venue.courts ?? []).map((item) => {
                  const active = court.venueCourtId === item.venueCourtId;
                  return (
                    <Pressable
                      key={item.venueCourtId}
                      accessibilityRole="button"
                      accessibilityLabel={`Chọn sân ${item.name}`}
                      accessibilityState={{ disabled: !item.active, selected: active }}
                      disabled={!item.active}
                      onPress={() => changeCourt(item.venueCourtId)}
                      style={[
                        styles.court,
                        active && styles.chosen,
                        !item.active && { opacity: 0.45 },
                      ]}
                    >
                      <Text style={[styles.courtName, active && { color: colors.primary }]}>
                        {item.name}
                      </Text>
                      <Text style={styles.small}>
                        {sportOptions.find((s) => s.value === item.sportType)?.label ??
                          item.sportType}{' '}
                        · {item.capacity} người
                      </Text>
                      <Text style={styles.small}>
                        {!item.active
                          ? 'Tạm ngưng'
                          : item.availabilityStatus === 'MAINTENANCE'
                            ? 'Bảo trì'
                            : item.indoor
                              ? 'Trong nhà'
                              : item.surfaceType || 'Đang hoạt động'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.between}>
                <Text style={styles.label}>Khung giờ</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Làm mới khung giờ"
                  disabled={slotRemote.loading}
                  style={styles.refresh}
                  onPress={() => {
                    setSelectedSlotId(null);
                    void slotRemote.reload();
                  }}
                >
                  <AppIcon name="refresh" size={17} color={colors.primary} />
                  <Text style={styles.link}>Làm mới</Text>
                </Pressable>
              </View>
              <Text style={styles.small}>
                Chọn giờ còn trống · Giờ đã đặt, giữ chỗ, bảo trì hoặc đã qua không thể chọn
              </Text>
              {slotRemote.loading ? (
                <LoadingState label="Đang tải lịch trống…" />
              ) : slotRemote.error ? (
                <>
                  <EmptyState
                    title="Chưa tải được khung giờ"
                    description={slotRemote.error}
                    icon="clock"
                  />
                  <PrimaryButton
                    label="Thử tải lại khung giờ"
                    variant="secondary"
                    onPress={() => void slotRemote.reload()}
                  />
                </>
              ) : !slots.length ? (
                <EmptyState
                  title="Ngày này chưa có khung giờ"
                  description="Thử chọn sân hoặc ngày khác."
                  icon="clock"
                />
              ) : (
                [
                  { label: 'Sáng', accepts: (s: TimeSlot) => Number(s.startTime.slice(0, 2)) < 12 },
                  {
                    label: 'Chiều',
                    accepts: (s: TimeSlot) =>
                      Number(s.startTime.slice(0, 2)) >= 12 && Number(s.startTime.slice(0, 2)) < 18,
                  },
                  { label: 'Tối', accepts: (s: TimeSlot) => Number(s.startTime.slice(0, 2)) >= 18 },
                ].map((period) => {
                  const rows = slots.filter(period.accepts);
                  return rows.length ? (
                    <View key={period.label} style={{ gap: 8 }}>
                      <Text style={styles.label}>{period.label}</Text>
                      <View style={styles.slots}>
                        {rows.map((slot) => {
                          const available = venueSlotAvailable(slot, date, now),
                            chosen = selected?.timeSlotId === slot.timeSlotId;
                          return (
                            <Pressable
                              key={slot.timeSlotId}
                              accessibilityRole="button"
                              accessibilityLabel={`Khung giờ ${formatTime(slot.startTime)}–${formatTime(slot.endTime)} · ${venueSlotLabel(slot, date, now)}`}
                              accessibilityState={{ disabled: !available, selected: chosen }}
                              disabled={!available}
                              onPress={() => {
                                setSelectedSlotId(chosen ? null : slot.timeSlotId);
                                setBookingError('');
                              }}
                              style={[
                                styles.slot,
                                chosen && styles.chosen,
                                !available && {
                                  backgroundColor: colors.surfaceMuted,
                                  opacity: 0.6,
                                },
                              ]}
                            >
                              <Text style={[styles.slotTime, chosen && { color: colors.primary }]}>
                                {formatTime(slot.startTime)}–{formatTime(slot.endTime)}
                              </Text>
                              <Text style={styles.small}>
                                {available
                                  ? `${slot.pricePerHour == null ? 'Liên hệ' : formatCurrency(slot.pricePerHour)}/giờ`
                                  : venueSlotLabel(slot, date, now)}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ) : null;
                })
              )}
              {selected ? (
                <View style={styles.selection}>
                  <Text style={styles.label}>Thông tin đặt sân</Text>
                  <Copy>
                    {court.name} · {formatDate(date)}
                  </Copy>
                  <Copy>
                    {formatTime(selected.startTime)}–{formatTime(selected.endTime)} ·{' '}
                    {estimate?.hours} giờ
                  </Copy>
                  <Text style={styles.muted}>
                    Đơn giá {formatCurrency(selected.pricePerHour)}/giờ
                  </Text>
                  <Text style={styles.total}>
                    Tạm tính: {estimate?.total == null ? 'Liên hệ' : formatCurrency(estimate.total)}
                  </Text>
                </View>
              ) : null}
            </>
          )}
          {bookingError ? (
            <Text style={{ color: colors.danger, fontFamily: fonts.semibold, fontSize: 12 }}>
              {bookingError}
            </Text>
          ) : null}
        </Card>
      </View>
      {checkoutSelection ? (
        <VenueCheckout
          venue={checkoutSelection.venue}
          court={checkoutSelection.court}
          date={checkoutSelection.date}
          slot={checkoutSelection.slot}
          matchmakingSessionId={params.matchmakingSessionId}
          onClose={() => setCheckoutSelection(null)}
          onBooking={onBooking}
          onRefresh={() => {
            setSelectedSlotId(null);
            void slotRemote.reload();
            void remote.reload();
          }}
        />
      ) : null}
    </Screen>
  );
}
function Policy({ venue }: { venue: Venue }) {
  const styles = useThemedStyles(createStyles),
    policy = venue.cancellationPolicy;
  return policy ? (
    <View style={{ gap: 8 }}>
      <Text style={styles.description}>
        Hủy trước từ {policy.fullRefundHoursBefore} giờ: hoàn 100% số tiền đủ điều kiện.
      </Text>
      <Text style={styles.description}>
        Hủy trước từ {policy.partialRefundHoursBefore} giờ: hoàn {policy.partialRefundPercentage}%.
      </Text>
      <Text style={styles.description}>
        Hủy trong vòng {policy.noRefundHoursBefore} giờ: không hoàn tiền.
      </Text>
      <Text style={styles.muted}>
        Yêu cầu gửi trong 60 phút từ lúc đặt được xét duyệt tự động; sau đó chủ sân xác nhận.
      </Text>
    </View>
  ) : (
    <Text style={styles.muted}>Chủ sân chưa thiết lập quy tắc hoàn tiền.</Text>
  );
}
function Info({ icon, label }: { icon: AppIconName; label: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Card style={styles.info}>
      <AppIcon name={icon} size={23} color={colors.primary} />
      <Text style={styles.infoLabel}>{label}</Text>
    </Card>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    name: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 25, lineHeight: 34 },
    title: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 17 },
    meta: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 20 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    actions: { flexDirection: 'row', gap: 8 },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tag: {
      color: colors.primaryDark,
      backgroundColor: colors.primarySoft,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
      fontSize: 11,
      fontFamily: fonts.semibold,
    },
    footer: {
      padding: 14,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    footerPrice: {
      color: colors.primary,
      fontFamily: fonts.extrabold,
      fontSize: 19,
      lineHeight: 28,
    },
    muted: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11, lineHeight: 18 },
    small: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 10, lineHeight: 16 },
    total: { color: colors.primary, fontFamily: fonts.extrabold, fontSize: 18 },
    label: { color: colors.text, fontFamily: fonts.bold, fontSize: 12 },
    between: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    courts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    court: {
      width: '48%',
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      gap: 5,
    },
    courtName: { color: colors.text, fontFamily: fonts.bold, fontSize: 12 },
    chosen: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
    slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    slot: {
      width: '48%',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 12,
      gap: 6,
      minHeight: 66,
    },
    slotTime: { color: colors.text, fontFamily: fonts.bold, fontSize: 12 },
    refresh: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44 },
    link: { color: colors.primary, fontFamily: fonts.bold, fontSize: 12 },
    selection: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: colors.primarySoft },
    tabs: { flexDirection: 'row', gap: 4, borderBottomWidth: 1, borderBottomColor: colors.border },
    tab: {
      flex: 1,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 6,
      borderBottomWidth: 3,
      borderBottomColor: 'transparent',
    },
    tabText: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 11, textAlign: 'center' },
    overview: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    info: {
      width: '48%',
      minHeight: 90,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      padding: 12,
    },
    infoLabel: { color: colors.text, fontFamily: fonts.bold, fontSize: 11, textAlign: 'center' },
    description: { color: colors.text, fontFamily: fonts.regular, fontSize: 12, lineHeight: 22 },
    contact: { flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44 },
  });
