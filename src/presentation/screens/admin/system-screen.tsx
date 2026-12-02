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
import { Copy, Title } from '../../components/feature-ui';
import { ConfirmAction, RemoteState, useRemote } from '../../components/remote-data';
import { useApplication } from '../../providers/application-provider';
import { useTheme } from '../../theme/theme';
import { serviceLabel } from '../../utils/formatters';

const metric = (n: number | null | undefined, suffix = '') =>
  n == null
    ? 'Chưa có số liệu'
    : `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}${suffix}`;

function ServicesPanel() {
  const { operations } = useApplication();
  const remote = useRemote(
    useCallback(() => operations.workspace.getServicesHealth(), [operations]),
  );
  return (
    <RemoteState remote={remote}>
      {remote.data ? (
        <>
          <Copy>Kiểm tra: {new Date(remote.data.checkedAt).toLocaleString('vi-VN')}</Copy>
          {!remote.data.metricsAvailable ? (
            <Copy>Chưa đọc được hệ thống đo lường; chưa thể kết luận dịch vụ đã ngừng.</Copy>
          ) : null}
          {remote.data.services.map((s) => (
            <Card key={s.service}>
              <Title>
                {serviceLabel(s.service)} · {s.status}
              </Title>
              {s.service === 'workflow-service' ? <Copy>Hủy sân & hoàn tiền (Camunda)</Copy> : null}
              <Copy>
                Request/giây: {metric(s.requestsPerSecond)} · Lỗi:{' '}
                {metric(s.errorRate == null ? null : s.errorRate * 100, '%')}
              </Copy>
              <Copy>
                Độ trễ p95: {metric(s.p95LatencyMs, ' ms')} · CPU: {metric(s.cpuUsage)}
              </Copy>
              <Copy>
                Bộ nhớ:{' '}
                {metric(s.memoryUsedBytes == null ? null : s.memoryUsedBytes / 1048576, ' MB')} ·
                Chạy được: {metric(s.uptimeSeconds, ' giây')}
              </Copy>
            </Card>
          ))}
        </>
      ) : null}
      <PrimaryButton label="Cập nhật" variant="ghost" onPress={() => void remote.reload()} />
    </RemoteState>
  );
}
function TrendsPanel() {
  const { colors } = useTheme();

  const { operations } = useApplication();
  const [range, setRange] = useState<'1h' | '24h'>('1h');
  const remote = useRemote(
    useCallback(() => operations.workspace.getTrends(range), [operations, range]),
  );
  return (
    <>
      <SegmentedControl
        value={range}
        onChange={(v) => setRange(v as typeof range)}
        options={[
          { value: '1h', label: '1 giờ' },
          { value: '24h', label: '24 giờ' },
        ]}
      />
      <RemoteState remote={remote}>
        {remote.data ? (
          <>
            <Copy>
              Từ {new Date(remote.data.start).toLocaleString('vi-VN')} · Mỗi điểm{' '}
              {remote.data.stepSeconds} giây
            </Copy>
            {Object.entries(remote.data.requestsPerSecond).map(([service, points]) => {
              const available = points.filter((n): n is number => n != null);
              const peak = available.length ? Math.max(...available) : null;
              const max = Math.max(1, peak ?? 0);
              return (
                <Card key={service}>
                  <Title>{service}</Title>
                  <View
                    accessibilityLabel={`Request mỗi giây của ${service}`}
                    style={{ flexDirection: 'row', height: 70, gap: 1, alignItems: 'flex-end' }}
                  >
                    {points.map((n, i) => (
                      <View
                        key={i}
                        style={{
                          flex: 1,
                          height: n == null ? 2 : Math.max(2, (n / max) * 70),
                          backgroundColor: n == null ? colors.border : colors.primary,
                        }}
                      />
                    ))}
                  </View>
                  <Copy>
                    Đỉnh: {metric(peak)} request/giây · Điểm khuyết biểu thị chưa có dữ liệu.
                  </Copy>
                </Card>
              );
            })}
          </>
        ) : null}
      </RemoteState>
    </>
  );
}
function IncidentsPanel() {
  const { operations } = useApplication();
  const [days, setDays] = useState('7');
  const remote = useRemote(
    useCallback(() => operations.workspace.getIncidents(Number(days)), [operations, days]),
  );
  return (
    <>
      <SegmentedControl
        value={days}
        onChange={setDays}
        options={[
          { value: '1', label: '1 ngày' },
          { value: '7', label: '7 ngày' },
          { value: '30', label: '30 ngày' },
        ]}
      />
      <RemoteState remote={remote}>
        {!remote.data?.length ? (
          <EmptyState title="Không có sự cố trong kỳ" />
        ) : (
          remote.data.map((i) => (
            <Card key={i.id}>
              <Title>
                {i.service} · {i.status}
              </Title>
              <Copy>
                {i.startedAt} — {i.endedAt || 'Đang diễn ra'}
              </Copy>
              <Copy>
                {i.durationSeconds} giây · {i.alerted ? 'Đã gửi cảnh báo' : 'Chưa gửi cảnh báo'}
              </Copy>
            </Card>
          ))
        )}
      </RemoteState>
    </>
  );
}
function InfrastructurePanel() {
  const { operations } = useApplication();
  const remote = useRemote(
    useCallback(() => operations.workspace.getInfrastructure(), [operations]),
  );
  return (
    <RemoteState remote={remote}>
      {remote.data?.checks.map((c) => (
        <Card key={c.name}>
          <Title>
            {c.name} · {c.status}
          </Title>
          <Copy>
            {metric(c.latencyMs, ' ms')} · {c.detail}
          </Copy>
        </Card>
      ))}
      {remote.data?.consumers.map((c) => (
        <Card key={c.groupId}>
          <Title>{c.groupId}</Title>
          <Copy>
            {c.state} · {c.members} thành viên · {c.lag} tin chưa xử lý
          </Copy>
          <Copy>{c.topics.join(', ')}</Copy>
        </Card>
      ))}
    </RemoteState>
  );
}
function JobsPanel() {
  const { operations } = useApplication();
  const remote = useRemote(useCallback(() => operations.workspace.getJobs(), [operations]));
  return (
    <RemoteState remote={remote}>
      {!remote.data?.length ? (
        <EmptyState title="Chưa có công việc nền" />
      ) : (
        remote.data.map((j, i) => (
          <Card key={`${j.service}-${j.job}-${i}`}>
            <Title>{j.label || j.job || j.service}</Title>
            {!j.available ? (
              <Copy>Không đọc được trạng thái: {j.error}</Copy>
            ) : (
              <>
                <Copy>
                  {j.service} · Chờ {j.pending} · Chạy {j.running} · Lỗi 24 giờ {j.failedLast24h}
                </Copy>
                <Copy>Chờ lâu nhất từ {j.oldestPendingAt || '—'}</Copy>
              </>
            )}
          </Card>
        ))
      )}
    </RemoteState>
  );
}
function AiPanel() {
  const { operations } = useApplication();
  const remote = useRemote(useCallback(() => operations.workspace.getAiStatus(), [operations]));
  return (
    <RemoteState remote={remote}>
      {remote.data?.dependencies.map((d) => (
        <Card key={d.name}>
          <Title>
            {d.name} · {d.status}
          </Title>
          <Copy>
            {metric(d.latencyMs, ' ms')} · {d.detail}
          </Copy>
        </Card>
      ))}
      {remote.data?.capabilities.map((c) => (
        <Card key={c.capability}>
          <Title>
            {c.capability} · {c.status}
          </Title>
          <Copy>{c.detail}</Copy>
          <Copy>
            {c.algorithm} · {c.storage}
          </Copy>
          {c.activeModel ? (
            <Copy>
              {c.activeModel.modelName} · {c.activeModel.version} · {c.activeModel.trainedAt}
            </Copy>
          ) : null}
        </Card>
      ))}
    </RemoteState>
  );
}
export function AlertsPanel() {
  const { operations } = useApplication();
  const remote = useRemote(useCallback(() => operations.workspace.failedLogins(), [operations]));
  return (
    <RemoteState remote={remote}>
      {!remote.data?.length ? (
        <EmptyState title="Không có cảnh báo đăng nhập" />
      ) : (
        remote.data.map((a) => (
          <Card key={a.account}>
            <Title>{a.account}</Title>
            <Copy>
              {a.attempts} lần thất bại · IP {a.lastIp || '—'}
            </Copy>
            <Copy>
              {a.firstAt} — {a.lastAt}
            </Copy>
            <ConfirmAction
              label="Đánh dấu đã xử lý"
              description="Đóng cảnh báo đăng nhập thất bại cho tài khoản này."
              action={async () => {
                await operations.workspace.resolveFailedLogins(a.account);
                await remote.reload();
              }}
            />
          </Card>
        ))
      )}
    </RemoteState>
  );
}
export function SystemScreen() {
  const router = useRouter();
  const [tab, setTab] = useState('services');
  return (
    <Screen>
      <PageHeader title="Giám sát hệ thống" onBack={() => router.back()} />
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'services', label: 'Dịch vụ' },
          { value: 'trends', label: 'Lưu lượng' },
          { value: 'incidents', label: 'Sự cố' },
          { value: 'infra', label: 'Hạ tầng' },
          { value: 'jobs', label: 'Công việc nền' },
          { value: 'ai', label: 'AI' },
          { value: 'alerts', label: 'Đăng nhập' },
        ]}
      />
      {tab === 'services' ? (
        <ServicesPanel />
      ) : tab === 'trends' ? (
        <TrendsPanel />
      ) : tab === 'incidents' ? (
        <IncidentsPanel />
      ) : tab === 'infra' ? (
        <InfrastructurePanel />
      ) : tab === 'jobs' ? (
        <JobsPanel />
      ) : tab === 'ai' ? (
        <AiPanel />
      ) : (
        <AlertsPanel />
      )}
    </Screen>
  );
}
