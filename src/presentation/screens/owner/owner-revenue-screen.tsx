import { useCallback, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import type {
  OwnerRevenueReport,
  OwnerCustomerMetricsReport,
  OwnerRevenueFilter,
} from '@/application/owner/owner-revenue';
import type { OwnerTournamentRevenue } from '@/application/owner/owner-tournament';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import { getErrorMessage, validVenueDate } from '@/application';
import {
  revenuePeriod,
  validRevenuePeriod,
  type RevenuePreset,
} from '@/application/owner/revenue-period';
import {
  Card,
  EmptyState,
  LoadingState,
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
import { DateField } from '../../components/date-field';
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
    : revenuePeriod('month').toDate;
  const [venueId, setVenueId] = useState(params.venueId ?? '');
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [preset, setPreset] = useState<RevenuePreset | 'custom'>(
    validDate(params.fromDate) ? 'custom' : 'month',
  );
  const [requested, setRequested] = useState<OwnerRevenueFilter>({
    venueId: params.venueId || undefined,
    fromDate: initialFrom,
    toDate: initialTo,
  });
  const [applied, setApplied] = useState<OwnerRevenueFilter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [optionalError, setOptionalError] = useState('');
  const [dailyOpen, setDailyOpen] = useState(false);
  const [hourlyOpen, setHourlyOpen] = useState(false);
  const [tournamentOpen, setTournamentOpen] = useState(false);
  const requestVersion = useRef(0);
  const [report, setReport] = useState<OwnerRevenueReport | null>(null);
  const [metrics, setMetrics] = useState<OwnerCustomerMetricsReport | null>(null);
  const [tournaments, setTournaments] = useState<OwnerTournamentRevenue | null>(null);
  useEffect(() => {
    void run(async () => setVenues(await owner.workspace.getVenues()));
  }, [owner, run]);
  const load = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError('');
    setOptionalError('');
    try {
      const [main, tournament, customers] = await Promise.allSettled([
        owner.workspace.getRevenue(requested),
        owner.workspace.tournamentRevenue(requested.fromDate, requested.toDate, requested.venueId),
        requested.venueId
          ? owner.workspace.customerMetrics(requested.venueId, requested.fromDate.slice(0, 7))
          : Promise.resolve(null),
      ]);
      if (version !== requestVersion.current) return;
      if (main.status === 'rejected') throw main.reason;
      setReport(main.value);
      setApplied(requested);
      setMetrics(customers.status === 'fulfilled' ? customers.value : null);
      setTournaments(tournament.status === 'fulfilled' ? tournament.value : null);
      setOptionalError(
        [
          tournament.status === 'rejected' ? 'Chưa tải được doanh thu giải đấu.' : '',
          customers.status === 'rejected' ? 'Chưa tải được thống kê khách hàng.' : '',
        ]
          .filter(Boolean)
          .join(' '),
      );
    } catch (e) {
      if (version === requestVersion.current)
        setError(getErrorMessage(e, 'Không thể tải báo cáo doanh thu.'));
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [owner, requested]);
  useFocusEffect(
    useCallback(() => {
      requestVersion.current++;
      void load();
      return () => {
        requestVersion.current++;
      };
    }, [load]),
  );
  const validRange = validRevenuePeriod(from, to);
  const exportFilter = applied
    ? {
        ...applied,
        venueName: venues.find((v) => v.venueId === applied.venueId)?.name ?? 'Tất cả cơ sở',
        periodLabel: `${applied.fromDate}–${applied.toDate}`,
      }
    : null;
  return (
    <Screen>
      <PageHeader title="Báo cáo doanh thu" onBack={() => router.back()} />
      <SegmentedControl
        value={preset}
        onChange={(value) => {
          if (loading) return;
          setPreset(value);
          const range = revenuePeriod(value as RevenuePreset);
          setFrom(range.fromDate);
          setTo(range.toDate);
          setRequested({ ...range, venueId: venueId || undefined });
        }}
        options={[
          { value: 'today', label: 'Hôm nay' },
          { value: 'week', label: 'Tuần' },
          { value: 'month', label: 'Tháng' },
          { value: 'quarter', label: 'Quý' },
          { value: 'year', label: 'Năm' },
        ]}
      />
      <SegmentedControl
        value={venueId}
        onChange={setVenueId}
        options={[
          { value: '', label: 'Mọi cơ sở' },
          ...venues.map((v) => ({ value: v.venueId, label: v.name })),
        ]}
      />
      <DateField
        label="Từ ngày"
        value={from}
        max={to}
        clearable={false}
        onChange={(value) => {
          setFrom(value);
          setPreset('custom');
        }}
      />
      <DateField
        label="Đến ngày"
        value={to}
        min={from}
        clearable={false}
        onChange={(value) => {
          setTo(value);
          setPreset('custom');
        }}
        error={!validRange ? 'Khoảng ngày phải hợp lệ và không vượt quá 366 ngày.' : undefined}
      />
      <PrimaryButton
        label="Áp dụng"
        icon="filter"
        loading={loading}
        disabled={!validRange}
        onPress={() => setRequested({ venueId: venueId || undefined, fromDate: from, toDate: to })}
      />
      {loading ? (
        <LoadingState label="Đang tải báo cáo doanh thu…" />
      ) : error ? (
        <>
          <EmptyState title="Chưa tải được báo cáo" description={error} />
          <PrimaryButton label="Thử lại báo cáo" variant="secondary" onPress={() => void load()} />
        </>
      ) : report ? (
        <>
          <Copy>
            {exportFilter?.venueName} · {applied?.fromDate} – {applied?.toDate}
          </Copy>
          {optionalError ? <Copy>{optionalError}</Copy> : null}
          <Card style={featureStyles.card}>
            <Title>Doanh thu xác nhận</Title>
            <Text style={featureStyles.price}>
              {formatCurrency(report.currentPeriod.totalRevenue + (tournaments?.net ?? 0))}
            </Text>
            <Copy>
              Đặt sân {formatCurrency(report.currentPeriod.totalRevenue)} · Giải đấu{' '}
              {tournaments ? formatCurrency(tournaments.net) : 'Chưa tải được'}
            </Copy>
            <Copy>
              {report.currentPeriod.bookingCount} đơn · {report.currentPeriod.paidBookingCount} đơn
              đã trả
            </Copy>
            <Copy>
              Đặt sân kỳ trước: {formatCurrency(report.previousPeriod.totalRevenue)} · Thay đổi{' '}
              {report.revenueChangePercentage == null ? '—' : `${report.revenueChangePercentage}%`}
            </Copy>
          </Card>
          {tournaments ? (
            <Card style={featureStyles.card}>
              <Title>Doanh thu giải đấu</Title>
              <Copy>
                Lệ phí đã thu: {formatCurrency(tournaments.feeIncome)} ·{' '}
                {tournaments.paidRegistrations} lượt đóng phí
              </Copy>
              <Copy>Giải thưởng đã trả: {formatCurrency(tournaments.prizeExpense)}</Copy>
              <Copy>Thực nhận từ giải: {formatCurrency(tournaments.net)}</Copy>
              {tournaments.entries.length ? (
                <PrimaryButton
                  label={
                    tournamentOpen
                      ? 'Thu gọn giao dịch giải đấu'
                      : `Xem ${tournaments.entries.length} giao dịch giải đấu`
                  }
                  variant="secondary"
                  onPress={() => setTournamentOpen((value) => !value)}
                />
              ) : null}
              {tournamentOpen
                ? tournaments.entries.map((entry, index) => (
                    <Copy key={`${entry.tournamentId}-${index}`}>
                      {entry.date} · {entry.tournamentName} ·{' '}
                      {entry.kind === 'FEE' ? 'Thu lệ phí' : 'Chi giải thưởng'} ·{' '}
                      {formatCurrency(entry.amount)}
                    </Copy>
                  ))
                : null}
            </Card>
          ) : null}
          <PrimaryButton
            label={dailyOpen ? 'Thu gọn doanh thu theo ngày' : 'Xem doanh thu theo ngày'}
            variant="secondary"
            onPress={() => setDailyOpen((value) => !value)}
          />
          {dailyOpen ? (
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
          ) : null}
          {report.hourlyRevenue?.length ? (
            <>
              <PrimaryButton
                label={hourlyOpen ? 'Thu gọn doanh thu theo giờ' : 'Xem doanh thu theo giờ'}
                variant="secondary"
                onPress={() => setHourlyOpen((value) => !value)}
              />
              {hourlyOpen ? (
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
            </>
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
              <Title>Khách hàng tháng {applied?.fromDate.slice(0, 7)}</Title>
              <Copy>
                {metrics.currentPeriod.totalCustomers} khách · {metrics.currentPeriod.newCustomers}{' '}
                mới · {metrics.currentPeriod.returningCustomers} quay lại
              </Copy>
              <Copy>Tỷ lệ quay lại: {metrics.currentPeriod.returningRate}%</Copy>
            </Card>
          ) : (
            <Copy>Chọn một cơ sở để xem chỉ số khách hàng.</Copy>
          )}
          <PrimaryButton
            label="Xem trước báo cáo PDF"
            loading={busy}
            variant="secondary"
            onPress={() => void run(() => owner.previewReport('revenue', exportFilter!))}
          />
          <PrimaryButton
            label="Xuất báo cáo Excel"
            loading={busy}
            variant="secondary"
            onPress={() => void run(() => owner.exportReport('revenue', exportFilter!))}
          />
        </>
      ) : null}
    </Screen>
  );
}
