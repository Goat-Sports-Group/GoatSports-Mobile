import { useCallback, useEffect, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type {
  CourtPricingRule,
  OwnerTimeSlot,
  ScheduleDayOfWeek,
} from '@/application/owner/owner-schedule';
import type { OwnerBooking } from '@/application/owner/owner-booking';
import {
  Card,
  EmptyState,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { ModalPanel } from '../../components/modal-panel';
import {
  Copy,
  dayOptions,
  useFeatureStyles,
  Title,
  today,
  useAction,
} from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { DateField } from '../../components/date-field';
import { TimeField } from '../../components/time-field';
import { formatCurrency } from '../../utils/formatters';
import { statusLabel } from '../../utils/labels';
export function OwnerScheduleScreen() {
  const featureStyles = useFeatureStyles();

  const { courtId, name } = useLocalSearchParams<{
    courtId: string;
    name: string;
  }>();
  const router = useRouter();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [tab, setTab] = useState('slots');
  const [rules, setRules] = useState<CourtPricingRule[]>([]);
  const [slots, setSlots] = useState<OwnerTimeSlot[]>([]);
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [duration, setDuration] = useState('60');
  const [selected, setSelected] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [day, setDay] = useState<ScheduleDayOfWeek>('MONDAY');
  const [start, setStart] = useState('06:00');
  const [end, setEnd] = useState('22:00');
  const [price, setPrice] = useState('100000');
  const [base, setBase] = useState('100000');
  const [effectiveFrom, setEffectiveFrom] = useState(today());
  const [effectiveTo, setEffectiveTo] = useState(`${today().slice(0, 4)}-12-31`);
  const [openedSlot, setOpenedSlot] = useState<OwnerTimeSlot | null>(null);
  const [slotBooking, setSlotBooking] = useState<OwnerBooking | null>(null);
  const [slotError, setSlotError] = useState('');
  const [slotLoading, setSlotLoading] = useState(false);
  const [tournamentName, setTournamentName] = useState('');
  useEffect(() => {
    if (!openedSlot) return;
    let active = true;
    const slot = openedSlot;
    setSlotBooking(null);
    setTournamentName('');
    setSlotError('');
    setSlotLoading(true);
    void (async () => {
      if (slot.tournamentId) {
        const tournament = await owner.workspace.getTournament(slot.tournamentId);
        if (active) setTournamentName(tournament.name);
        return;
      }
      let page = 0,
        pages = 1;
      while (page < pages) {
        const result = await owner.workspace.getBookings({
          venueCourtId: slot.venueCourtId,
          fromDate: slot.date,
          toDate: slot.date,
          page,
          size: 20,
        });
        if (!active) return;
        const booking = (result.result ?? []).find(
          (item) =>
            !['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(item.status) &&
            item.startTime.slice(0, 5) < slot.endTime.slice(0, 5) &&
            item.endTime.slice(0, 5) > slot.startTime.slice(0, 5),
        );
        if (booking) {
          const detail = await owner.workspace.getBooking(booking.bookingId);
          if (active) setSlotBooking(detail);
          return;
        }
        pages = result.meta?.pages ?? 1;
        page++;
      }
      if (active)
        setSlotError('Chưa tìm thấy đơn gắn với khung giờ này. Tải lại lịch để cập nhật.');
    })()
      .catch(() => {
        if (active) setSlotError('Không tải được thông tin lịch. Vui lòng thử lại.');
      })
      .finally(() => {
        if (active) setSlotLoading(false);
      });
    return () => {
      active = false;
    };
  }, [openedSlot, owner]);
  const load = useCallback(async () => {
    if (!courtId) return;
    const [r, s] = await Promise.all([
      owner.workspace.getPricingRules(courtId),
      owner.workspace.getSlots(courtId, from, to),
    ]);
    setRules(r);
    setSlots(s);
  }, [courtId, from, owner, to]);
  useEffect(() => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to)) void run(load);
  }, [from, load, run, to]);
  const edit = (r?: CourtPricingRule) => {
    setEditing(r?.pricingRuleId);
    setDay(r?.dayOfWeek ?? 'MONDAY');
    setStart(r?.startTime.slice(0, 5) ?? '06:00');
    setEnd(r?.endTime.slice(0, 5) ?? '22:00');
    setPrice(String(r?.pricePerHour ?? 100000));
    setBase(String(r?.basePricePerHour ?? 100000));
    setEffectiveFrom(r?.effectiveFrom ?? today());
    setEffectiveTo(r?.effectiveTo ?? `${today().slice(0, 4)}-12-31`);
    setVisible(true);
  };
  if (!courtId)
    return (
      <Screen>
        <PageHeader title="Lịch và bảng giá" />
        <Copy>Chọn sân thi đấu để xem lịch và cấu hình giá.</Copy>
        <PrimaryButton label="Chọn sân thi đấu" onPress={() => router.replace('/owner/courts')} />
      </Screen>
    );
  return (
    <Screen>
      <PageHeader title="Lịch & giá sân" subtitle={name} onBack={() => router.back()} />
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'slots', label: 'Khung giờ' },
          { value: 'rules', label: 'Quy tắc giá' },
          { value: 'generate', label: 'Tạo lịch' },
        ]}
      />
      <DateField label="Từ ngày" value={from} onChange={setFrom} max={to} clearable={false} />
      <DateField label="Đến ngày" value={to} onChange={setTo} min={from} clearable={false} />
      <PrimaryButton
        label="Tải lại"
        loading={busy}
        variant="secondary"
        onPress={() => void run(load)}
      />
      {tab === 'slots' ? (
        slots.length ? (
          slots.map((s) => (
            <Card key={s.timeSlotId} style={featureStyles.card}>
              <Title>
                {s.date} · {s.startTime.slice(0, 5)}–{s.endTime.slice(0, 5)}
              </Title>
              <Copy>{formatCurrency(s.pricePerHour)}/giờ</Copy>
              <StatusBadge
                label={s.tournamentId ? 'Giải đấu giữ sân' : s.status}
                tone={s.status === 'AVAILABLE' && !s.tournamentId ? 'success' : 'warning'}
              />
              {!s.tournamentId && ['AVAILABLE', 'MAINTENANCE'].includes(s.status) ? (
                <>
                  <PrimaryButton
                    label={s.status === 'AVAILABLE' ? 'Chuyển sang bảo trì' : 'Mở lại khung giờ'}
                    loading={busy}
                    variant="secondary"
                    onPress={() =>
                      void run(async () => {
                        await owner.workspace.changeSlot(
                          s.timeSlotId,
                          s.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE',
                        );
                        await load();
                      })
                    }
                  />
                  <PrimaryButton
                    label="Xóa khung giờ"
                    variant="danger"
                    onPress={() =>
                      Alert.alert('Xóa khung giờ', 'Xác nhận xóa khung giờ chưa đặt?', [
                        { text: 'Quay lại', style: 'cancel' },
                        {
                          text: 'Xóa',
                          style: 'destructive',
                          onPress: () =>
                            void run(async () => {
                              await owner.workspace.deleteSlot(s.timeSlotId);
                              await load();
                            }),
                        },
                      ])
                    }
                  />
                </>
              ) : null}
              {s.tournamentId || ['BOOKED', 'LOCKED'].includes(s.status) ? (
                <PrimaryButton
                  label="Xem chi tiết lịch"
                  variant="secondary"
                  onPress={() => setOpenedSlot(s)}
                />
              ) : null}
            </Card>
          ))
        ) : (
          <EmptyState title="Chưa có khung giờ trong khoảng ngày" />
        )
      ) : tab === 'rules' ? (
        <>
          <PrimaryButton label="Thêm quy tắc giá" onPress={() => edit()} />
          {rules.map((r) => (
            <Card key={r.pricingRuleId} style={featureStyles.card}>
              <Title>
                {dayOptions.find((d) => d.value === r.dayOfWeek)?.label} · {r.startTime.slice(0, 5)}
                –{r.endTime.slice(0, 5)}
              </Title>
              <Copy>
                {formatCurrency(r.pricePerHour)}/giờ · {r.effectiveFrom}–{r.effectiveTo}
              </Copy>
              <PrimaryButton label="Sửa quy tắc" variant="secondary" onPress={() => edit(r)} />
              <PrimaryButton
                label="Xóa quy tắc"
                variant="danger"
                onPress={() =>
                  Alert.alert('Xóa quy tắc giá', 'Lịch đã sinh giữ nguyên giá hiện tại.', [
                    { text: 'Quay lại', style: 'cancel' },
                    {
                      text: 'Xóa',
                      style: 'destructive',
                      onPress: () =>
                        void run(async () => {
                          await owner.workspace.deletePricingRule(courtId, r.pricingRuleId);
                          await load();
                        }),
                    },
                  ])
                }
              />
            </Card>
          ))}
        </>
      ) : (
        <Card style={featureStyles.card}>
          <Title>Tạo khung giờ từ quy tắc giá</Title>
          {rules.map((r) => (
            <View key={r.pricingRuleId} style={featureStyles.row}>
              <Switch
                value={selected.includes(r.pricingRuleId)}
                onValueChange={(value) =>
                  setSelected((v) =>
                    value ? [...v, r.pricingRuleId] : v.filter((id) => id !== r.pricingRuleId),
                  )
                }
              />
              <Copy>
                {dayOptions.find((d) => d.value === r.dayOfWeek)?.label} · {r.startTime.slice(0, 5)}
                –{r.endTime.slice(0, 5)}
              </Copy>
            </View>
          ))}
          <FormField
            label="Độ dài khung giờ (phút)"
            value={duration}
            onChangeText={setDuration}
            keyboardType="numeric"
          />
          <PrimaryButton
            label="Tạo lịch"
            loading={busy}
            onPress={() =>
              void run(async () => {
                if (!selected.length || Number(duration) <= 0 || from > to)
                  throw new Error('Chọn quy tắc, khoảng ngày và độ dài hợp lệ.');
                await owner.workspace.generateSlots(courtId, {
                  fromDate: from,
                  toDate: to,
                  pricingRuleIds: selected,
                  slotDurationMinutes: Number(duration),
                });
                setTab('slots');
                await load();
              }, 'Đã tạo khung giờ.')
            }
          />
        </Card>
      )}
      <ModalPanel visible={visible} title="Quy tắc giá" onClose={() => setVisible(false)}>
        <SegmentedControl
          value={day}
          onChange={setDay}
          options={dayOptions.map((d) => ({
            ...d,
            value: d.value as ScheduleDayOfWeek,
          }))}
        />
        <TimeField label="Giờ bắt đầu" value={start} onChange={setStart} />
        <TimeField label="Giờ kết thúc" value={end} onChange={setEnd} />
        <FormField label="Giá / giờ" value={price} onChangeText={setPrice} keyboardType="numeric" />
        <FormField
          label="Giá gốc / giờ"
          value={base}
          onChangeText={setBase}
          keyboardType="numeric"
        />
        <DateField
          label="Hiệu lực từ"
          value={effectiveFrom}
          onChange={setEffectiveFrom}
          max={effectiveTo}
          clearable={false}
        />
        <DateField
          label="Hiệu lực đến"
          value={effectiveTo}
          onChange={setEffectiveTo}
          min={effectiveFrom}
          clearable={false}
        />
        <PrimaryButton
          label="Lưu quy tắc"
          loading={busy}
          onPress={() =>
            void run(async () => {
              if (
                start >= end ||
                effectiveFrom > effectiveTo ||
                Number(price) < 0 ||
                Number(base) < 0
              )
                throw new Error('Kiểm tra khoảng giờ, ngày và giá.');
              await owner.workspace.savePricingRule(
                courtId,
                {
                  dayOfWeek: day,
                  startTime: start,
                  endTime: end,
                  pricePerHour: Number(price),
                  basePricePerHour: Number(base),
                  effectiveFrom,
                  effectiveTo,
                },
                editing,
              );
              setVisible(false);
              await load();
            }, 'Đã lưu quy tắc giá.')
          }
        />
      </ModalPanel>
      <ModalPanel
        visible={!!openedSlot}
        title="Chi tiết lịch sân"
        onClose={() => setOpenedSlot(null)}
      >
        {openedSlot ? (
          <>
            <Copy>
              {openedSlot.date} · {openedSlot.startTime}–{openedSlot.endTime}
            </Copy>
            <StatusBadge label={openedSlot.tournamentId ? 'Giải đấu giữ sân' : openedSlot.status} />
            {slotLoading ? <Copy>Đang tải chi tiết…</Copy> : null}
            {slotError ? (
              <>
                <Copy>{slotError}</Copy>
                <PrimaryButton
                  label="Thử tải lại chi tiết"
                  onPress={() => setOpenedSlot({ ...openedSlot })}
                />
              </>
            ) : null}
            {openedSlot.tournamentId ? (
              <>
                <Title>{tournamentName || 'Giải đấu'}</Title>
                <PrimaryButton
                  label="Mở lịch giải đấu"
                  onPress={() => {
                    const id = openedSlot.tournamentId!;
                    setOpenedSlot(null);
                    router.push({ pathname: '/owner/tournaments/[id]', params: { id } });
                  }}
                />
              </>
            ) : slotBooking ? (
              <>
                <Title>
                  #{slotBooking.bookingCode} ·{' '}
                  {slotBooking.customerName || slotBooking.walkInCustomerName || 'Khách đặt sân'}
                </Title>
                <Copy>
                  {slotBooking.customerPhone ||
                    slotBooking.walkInCustomerPhone ||
                    'Chưa có số điện thoại'}
                </Copy>
                <Copy>
                  {slotBooking.source === 'WALK_IN'
                    ? 'Khách tại quầy'
                    : slotBooking.source === 'DIRECT'
                      ? 'Đặt trực tuyến'
                      : 'AI ghép trận'}{' '}
                  · {statusLabel(slotBooking.status)}
                </Copy>
                <Copy>
                  {slotBooking.depositAmount <= 0
                    ? 'Không cần cọc'
                    : slotBooking.depositPaymentId ||
                        slotBooking.payments?.some(
                          (p) => p.purpose === 'BOOKING_DEPOSIT' && p.status === 'SUCCEEDED',
                        )
                      ? 'Đã cọc'
                      : 'Chưa cọc'}{' '}
                  · Còn thu{' '}
                  {formatCurrency(
                    slotBooking.remainingPaymentId
                      ? 0
                      : Math.max(
                          0,
                          slotBooking.remainingAmount -
                            (slotBooking.payments ?? [])
                              .filter(
                                (p) =>
                                  p.purpose === 'BOOKING_REMAINING' && p.status === 'SUCCEEDED',
                              )
                              .reduce((sum, p) => sum + p.amount, 0),
                        ),
                  )}
                </Copy>
                <PrimaryButton
                  label="Mở đơn đặt sân"
                  onPress={() => {
                    const id = slotBooking.bookingId;
                    setOpenedSlot(null);
                    router.push({ pathname: '/owner/bookings/[id]', params: { id } });
                  }}
                />
              </>
            ) : null}
          </>
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
