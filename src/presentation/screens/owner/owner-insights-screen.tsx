import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import {
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { Copy, Rows, Title, useAction } from '../../components/feature-ui';
import { RemoteState, useRemote } from '../../components/remote-data';
import { useApplication } from '../../providers/application-provider';
import { formatCurrency } from '../../utils/formatters';
import { useTheme } from '../../theme/theme';

function Forecast({ venueId }: { venueId: string }) {
  const { colors } = useTheme();

  const { operations } = useApplication();
  const [day, setDay] = useState(0);
  const remote = useRemote(
    useCallback(() => operations.workspace.forecast(venueId), [operations, venueId]),
  );
  const data = remote.data;
  const days = [...new Set(data?.hours.map((h) => h.start.slice(0, 10)) ?? [])];
  const hours = data?.hours.filter((h) => h.start.startsWith(days[day] || days[0] || '')) ?? [];
  return (
    <RemoteState remote={remote}>
      {data ? (
        <>
          <Copy>
            {data.courtCount} sân · Dữ liệu {data.historyHours} giờ · Có đặt sân {data.bookedHours}{' '}
            giờ (14 ngày gần đây: {data.recentBookedHours})
          </Copy>
          <Copy>
            Cập nhật {new Date(data.generatedAt).toLocaleString('vi-VN')} · {data.modelName}
          </Copy>
          <Copy>
            Dự báo tỷ lệ lấp đầy; khoảng thấp/cao thể hiện độ bất định. Các giờ dự báo nối tiếp kém
            chắc chắn hơn.
          </Copy>
          <SegmentedControl
            value={String(day)}
            onChange={(v) => setDay(Number(v))}
            options={days.map((d, i) => ({ value: String(i), label: d.slice(5) }))}
          />
          {hours.map((h) => (
            <Card key={h.start}>
              <Copy>
                {h.start.slice(11, 16)} · Dự báo {Math.round(h.median * 100)}% · Khoảng{' '}
                {Math.round(h.lower * 100)}–{Math.round(h.upper * 100)}%
                {h.extended ? ' · Dự báo nối tiếp' : ''}
              </Copy>
              <View style={{ height: 8, backgroundColor: colors.border }}>
                <View
                  style={{
                    height: 8,
                    width: `${Math.max(0, Math.min(100, h.median * 100))}%`,
                    backgroundColor: colors.primary,
                  }}
                />
              </View>
            </Card>
          ))}
          {data.backtest ? (
            <Card>
              <Title>Đối chiếu tuần qua</Title>
              <Copy>
                {data.backtest.hours} giờ · Sai số mô hình{' '}
                {(data.backtest.modelMae * 100).toFixed(1)} điểm % · Theo tuần trước{' '}
                {(data.backtest.baselineMae * 100).toFixed(1)} điểm % · Bao phủ{' '}
                {(data.backtest.coverage * 100).toFixed(1)}%
              </Copy>
            </Card>
          ) : (
            <Copy>Chưa đủ dữ liệu để đối chiếu dự báo.</Copy>
          )}
        </>
      ) : null}
    </RemoteState>
  );
}
export function OwnerInsightsScreen() {
  const router = useRouter();
  const { owner, operations } = useApplication();
  const { run, busy } = useAction();
  const [tab, setTab] = useState('reports');
  const [period, setPeriod] = useState('MONTHLY');
  const [venueId, setVenueId] = useState('');
  const venues = useRemote(useCallback(() => owner.workspace.getVenues(), [owner]));
  const reports = useRemote(
    useCallback(() => operations.workspace.periodicReports(period), [operations, period]),
  );
  const selectedId = venueId || venues.data?.[0]?.venueId;
  return (
    <Screen>
      <PageHeader title="Báo cáo và dự báo" onBack={() => router.back()} />
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'reports', label: 'Báo cáo định kỳ' },
          { value: 'forecast', label: 'Dự báo nhu cầu' },
        ]}
      />
      {tab === 'reports' ? (
        <>
          <Copy>
            Số liệu đã chốt cho tất cả cơ sở. Chốt kỳ vừa kết thúc hoặc tải báo cáo các kỳ trước.
          </Copy>
          <SegmentedControl
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'WEEKLY', label: 'Tuần' },
              { value: 'MONTHLY', label: 'Tháng' },
              { value: 'QUARTERLY', label: 'Quý' },
              { value: 'YEARLY', label: 'Năm' },
            ]}
          />
          <PrimaryButton
            label="Chốt báo cáo kỳ vừa xong"
            loading={busy}
            onPress={() =>
              void run(async () => {
                await operations.workspace.generatePeriodicReport(period);
                await reports.reload();
              }, 'Đã chốt báo cáo.')
            }
          />
          <RemoteState remote={reports}>
            {!reports.data?.length ? (
              <EmptyState title="Chưa có báo cáo định kỳ" />
            ) : (
              reports.data.map((r) => (
                <Card key={r.reportId}>
                  <Title>
                    {r.periodStart} — {r.periodEnd}
                  </Title>
                  <Copy>
                    Doanh thu {formatCurrency(r.totalRevenue)} · {r.bookingCount} đơn ·{' '}
                    {r.paidBookingCount} đã thanh toán
                  </Copy>
                  <Copy>
                    So kỳ trước: doanh thu{' '}
                    {r.revenueChangePercentage == null ? '—' : `${r.revenueChangePercentage}%`} · Số
                    đơn{' '}
                    {r.bookingCountChangePercentage == null
                      ? '—'
                      : `${r.bookingCountChangePercentage}%`}
                  </Copy>
                  <Rows>
                    {(['pdf', 'xlsx', 'csv'] as const).map((format) => (
                      <PrimaryButton
                        key={format}
                        label={format.toUpperCase()}
                        variant="secondary"
                        disabled={busy}
                        onPress={() =>
                          void run(() => operations.downloadPeriodic(r.reportId, format))
                        }
                      />
                    ))}
                  </Rows>
                </Card>
              ))
            )}
          </RemoteState>
        </>
      ) : (
        <RemoteState remote={venues}>
          <SegmentedControl
            value={selectedId || ''}
            onChange={setVenueId}
            options={venues.data?.map((v) => ({ value: v.venueId, label: v.name })) ?? []}
          />
          {selectedId ? (
            <Forecast key={selectedId} venueId={selectedId} />
          ) : (
            <EmptyState title="Chưa có cơ sở" />
          )}
        </RemoteState>
      )}
    </Screen>
  );
}
