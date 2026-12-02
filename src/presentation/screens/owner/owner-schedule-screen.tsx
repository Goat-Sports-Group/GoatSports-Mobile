import { useCallback, useEffect, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type {
  CourtPricingRule,
  OwnerTimeSlot,
  ScheduleDayOfWeek,
} from '@/application/owner/owner-schedule';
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
import { formatCurrency } from '../../utils/formatters';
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
  const load = useCallback(async () => {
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
      <FormField label="Từ ngày (YYYY-MM-DD)" value={from} onChangeText={setFrom} />
      <FormField label="Đến ngày (YYYY-MM-DD)" value={to} onChangeText={setTo} />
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
        <FormField label="Bắt đầu (HH:mm)" value={start} onChangeText={setStart} />
        <FormField label="Kết thúc (HH:mm)" value={end} onChangeText={setEnd} />
        <FormField label="Giá / giờ" value={price} onChangeText={setPrice} keyboardType="numeric" />
        <FormField
          label="Giá gốc / giờ"
          value={base}
          onChangeText={setBase}
          keyboardType="numeric"
        />
        <FormField label="Hiệu lực từ" value={effectiveFrom} onChangeText={setEffectiveFrom} />
        <FormField label="Hiệu lực đến" value={effectiveTo} onChangeText={setEffectiveTo} />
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
    </Screen>
  );
}
