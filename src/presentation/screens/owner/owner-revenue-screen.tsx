import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type {
  OwnerRevenueReport,
  OwnerCustomerMetricsReport,
} from '@/application/owner/owner-revenue';
import type { OwnerTournamentRevenue } from '@/application/owner/owner-tournament';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import { validVenueDate } from '@/application';
import {
  Card,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { Copy, useFeatureStyles, Title, today, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { formatCurrency } from '../../utils/formatters';
import { statusLabel } from '../../utils/labels';
import { useTheme } from '../../theme/theme';
export function OwnerRevenueScreen() {
  const { colors } = useTheme();
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const params = useLocalSearchParams<{ venueId?: string; fromDate?: string; toDate?: string }>();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [venues, setVenues] = useState<OwnerVenueOverview[]>([]);
  const validDate = (value?: string) => !!value && validVenueDate(value);
  const initialFrom = validDate(params.fromDate) ? params.fromDate! : `${today().slice(0, 7)}-01`;
  const initialTo = validDate(params.fromDate)
    ? validDate(params.toDate) && params.toDate! >= initialFrom
      ? params.toDate!
      : initialFrom
    : today();
  const [venueId, setVenueId] = useState(params.venueId ?? '');
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [report, setReport] = useState<OwnerRevenueReport | null>(null);
  const [metrics, setMetrics] = useState<OwnerCustomerMetricsReport | null>(null);
  const [tournaments, setTournaments] = useState<OwnerTournamentRevenue | null>(null);
  useEffect(() => {
    void run(async () => setVenues(await owner.workspace.getVenues()));
  }, [owner, run]);
  const load = useCallback(async () => {
    if (from > to || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to))
      throw new Error('Nhập khoảng ngày hợp lệ.');
    const r = await owner.workspace.getRevenue({
      venueId: venueId || undefined,
      fromDate: from,
      toDate: to,
    });
    setReport(r);
    setMetrics(venueId ? await owner.workspace.customerMetrics(venueId, from.slice(0, 7)) : null);
    setTournaments(await owner.workspace.tournamentRevenue(from, to, venueId || undefined));
  }, [from, owner, to, venueId]);
  return (
    <Screen>
      <PageHeader title="Doanh thu & khách hàng" onBack={() => router.back()} />
      <SegmentedControl
        value={venueId}
        onChange={setVenueId}
        options={[
          { value: '', label: 'Mọi cơ sở' },
          ...venues.map((v) => ({ value: v.venueId, label: v.name })),
        ]}
      />
      <FormField label="Từ ngày (YYYY-MM-DD)" value={from} onChangeText={setFrom} />
      <FormField label="Đến ngày (YYYY-MM-DD)" value={to} onChangeText={setTo} />
      <PrimaryButton label="Xem báo cáo" loading={busy} onPress={() => void run(load)} />
      {report ? (
        <>
          <Card style={featureStyles.card}>
            <Title>Doanh thu đã thu</Title>
            <Text style={featureStyles.price}>
              {formatCurrency(report.currentPeriod.totalRevenue)}
            </Text>
            <Copy>
              {report.currentPeriod.bookingCount} đơn · {report.currentPeriod.paidBookingCount} đơn
              đã trả
            </Copy>
            <Copy>
              Kỳ trước: {formatCurrency(report.previousPeriod.totalRevenue)} · Thay đổi{' '}
              {report.revenueChangePercentage ?? 0}%
            </Copy>
          </Card>
          <Card style={featureStyles.card}>
            <Title>Theo ngày</Title>
            {report.dailyRevenue.map((d) => (
              <View key={d.date} style={{ gap: 4 }}>
                <Copy>
                  {d.date} · {formatCurrency(d.revenue)}
                </Copy>
                <View
                  style={{
                    height: 8,
                    backgroundColor: colors.primarySoft,
                    borderRadius: 8,
                  }}
                >
                  <View
                    style={{
                      height: 8,
                      borderRadius: 8,
                      backgroundColor: colors.primary,
                      width: `${Math.max(0, (d.revenue / Math.max(1, ...report.dailyRevenue.map((v) => v.revenue))) * 100)}%`,
                    }}
                  />
                </View>
              </View>
            ))}
          </Card>
          {report.hourlyRevenue?.length ? (
            <Card style={featureStyles.card}>
              <Title>Doanh thu theo giờ</Title>
              {report.hourlyRevenue.map((h) => (
                <Copy key={h.hour}>
                  {String(h.hour).padStart(2, '0')}:00 · {formatCurrency(h.revenue)} ·{' '}
                  {h.succeededPaymentCount} giao dịch
                </Copy>
              ))}
            </Card>
          ) : null}
          <Title>Đối soát thanh toán</Title>
          {report.paymentStatusBreakdown.map((s) => (
            <Card key={s.status}>
              <Copy>
                {statusLabel(s.status)} · {s.paymentCount} giao dịch ·{' '}
                {formatCurrency(s.nominalAmount)}
              </Copy>
            </Card>
          ))}
          {metrics ? (
            <Card style={featureStyles.card}>
              <Title>Khách hàng tháng {from.slice(0, 7)}</Title>
              <Copy>
                {metrics.currentPeriod.totalCustomers} khách · {metrics.currentPeriod.newCustomers}{' '}
                mới · {metrics.currentPeriod.returningCustomers} quay lại
              </Copy>
              <Copy>Tỷ lệ quay lại: {metrics.currentPeriod.returningRate}%</Copy>
            </Card>
          ) : (
            <Copy>Chọn một cơ sở để xem chỉ số khách hàng.</Copy>
          )}
          {tournaments ? (
            <Card style={featureStyles.card}>
              <Title>Doanh thu giải đấu</Title>
              <Copy>
                Thu phí {formatCurrency(tournaments.feeIncome)} · Chi giải{' '}
                {formatCurrency(tournaments.prizeExpense)} · Ròng {formatCurrency(tournaments.net)}
              </Copy>
              {tournaments.entries.map((e, i) => (
                <Copy key={`${e.tournamentId}-${i}`}>
                  {e.date} · {e.tournamentName} · {e.kind} · {formatCurrency(e.amount)}
                </Copy>
              ))}
            </Card>
          ) : null}
          <PrimaryButton
            label="Xem trước báo cáo PDF"
            loading={busy}
            variant="secondary"
            onPress={() =>
              void run(() =>
                owner.previewReport('revenue', {
                  venueId: venueId || undefined,
                  fromDate: from,
                  toDate: to,
                  venueName: venues.find((v) => v.venueId === venueId)?.name ?? 'Tất cả cơ sở',
                  periodLabel: `${from}–${to}`,
                }),
              )
            }
          />
          <PrimaryButton
            label="Xuất báo cáo Excel"
            loading={busy}
            variant="secondary"
            onPress={() =>
              void run(() =>
                owner.exportReport('revenue', {
                  venueId: venueId || undefined,
                  fromDate: from,
                  toDate: to,
                  venueName: venues.find((v) => v.venueId === venueId)?.name ?? 'Tất cả cơ sở',
                  periodLabel: `${from}–${to}`,
                }),
              )
            }
          />
        </>
      ) : null}
    </Screen>
  );
}
