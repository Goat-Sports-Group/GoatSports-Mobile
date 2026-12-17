import { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type {
  FinanceRefundDetail,
  FinanceExportRequest,
  RefundStatus,
  PayoutStatus,
  PaymentStatus,
} from '@/application/operations';
import {
  Card,
  EmptyState,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { Copy, Rows, Title, today, useAction } from '../../components/feature-ui';
import { ConfirmAction, Pager, RemoteState, useRemote } from '../../components/remote-data';
import { ReportExports } from '../../components/report-exports';
import { ModalPanel } from '../../components/modal-panel';
import { useApplication } from '../../providers/application-provider';
import { DateField } from '../../components/date-field';
import { formatCurrency } from '../../utils/formatters';
import { useUserNames } from '../../components/user-directory';

export function FinanceScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const router = useRouter();
  const { operations } = useApplication();
  const api = operations.workspace;
  const { run, busy } = useAction();
  const [tab, setTab] = useState(
    ['refunds', 'payouts'].includes(params.tab || '') ? params.tab! : 'payments',
  );
  const [from, setFrom] = useState(`${today().slice(0, 7)}-01`);
  const [to, setTo] = useState(today());
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState<'OWNER_WITHDRAWAL' | 'REFUND'>('OWNER_WITHDRAWAL');
  const [purpose, setPurpose] = useState('');
  const [older, setOlder] = useState(false);
  const [filter, setFilter] = useState({ from, to, keyword, status, purpose, kind, older });
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<FinanceRefundDetail | null>(null);
  const [revision, setRevision] = useState(0);
  const summary = useRemote(
    useCallback(() => api.getSummary(filter.from, filter.to), [api, filter]),
  );
  const list = useRemote(
    useCallback(async () => {
      const people =
        filter.keyword.trim() && tab !== 'payments' ? await api.findPeople(filter.keyword) : [];
      const base = { from: filter.from, to: filter.to, keyword: filter.keyword, people };
      if (tab === 'refunds')
        return {
          type: 'refunds' as const,
          ...(await api.getRefunds(
            {
              ...base,
              statuses: filter.status ? [filter.status as RefundStatus] : [],
              olderThanDays: filter.older ? 7 : undefined,
            },
            page,
            20,
          )),
        };
      if (tab === 'payouts')
        return {
          type: 'payouts' as const,
          ...(await api.getPayouts(
            {
              ...base,
              kind: filter.kind,
              statuses: filter.status ? [filter.status as PayoutStatus] : [],
            },
            page,
            20,
          )),
        };
      return {
        type: 'payments' as const,
        ...(await api.getPayments({
          from: filter.from,
          to: filter.to,
          statuses: filter.status ? [filter.status as PaymentStatus] : [],
          purposes: filter.purpose ? [filter.purpose as 'BOOKING_DEPOSIT'] : [],
          page,
          size: 20,
        })),
      };
    }, [api, filter, page, tab]),
  );
  const name = useUserNames(
    list.data?.items.map((p) => ('payerId' in p ? p.payerId : p.payeeId)) ?? [],
  );
  const refresh = async () => {
    await Promise.all([list.reload(), summary.reload()]);
  };
  const requestExport = (format: 'pdf' | 'xlsx') =>
    run(async () => {
      const people = filter.keyword.trim() ? await api.findPeople(filter.keyword) : [];
      const base = { from: filter.from, to: filter.to, keyword: filter.keyword, people };
      const request: FinanceExportRequest =
        tab === 'refunds'
          ? {
              kind: 'REFUNDS',
              query: {
                ...base,
                statuses: filter.status ? [filter.status as RefundStatus] : [],
                olderThanDays: filter.older ? 7 : undefined,
              },
              from: filter.from,
              to: filter.to,
              format,
              scopeLabel: 'Hoàn tiền',
            }
          : {
              kind: 'PAYOUTS',
              query: {
                ...base,
                kind: filter.kind,
                statuses: filter.status ? [filter.status as PayoutStatus] : [],
              },
              from: filter.from,
              to: filter.to,
              format,
              scopeLabel: 'Chi trả',
            };
      await api.requestExport(request);
      setRevision((v) => v + 1);
    }, 'Đã yêu cầu xuất báo cáo.');
  return (
    <Screen>
      <PageHeader title="Tài chính nền tảng" onBack={() => router.back()} />
      <DateField label="Từ ngày" value={from} onChange={setFrom} max={to} clearable={false} />
      <DateField label="Đến ngày" value={to} onChange={setTo} min={from} clearable={false} />
      <SegmentedControl
        value={tab}
        onChange={(v) => {
          setTab(v);
          setStatus('');
          setFilter((f) => ({ ...f, status: '' }));
          setPage(0);
        }}
        options={[
          { value: 'payments', label: 'Thu tiền' },
          { value: 'refunds', label: 'Hoàn tiền' },
          { value: 'payouts', label: 'Chi trả' },
        ]}
      />
      <SegmentedControl
        value={status}
        onChange={setStatus}
        options={[
          { value: '', label: 'Mọi trạng thái' },
          ...(tab === 'payments'
            ? [
                { value: 'SUCCEEDED', label: 'Đã thu' },
                { value: 'PENDING', label: 'Chờ trả' },
                { value: 'FAILED', label: 'Lỗi' },
                { value: 'CANCELLED', label: 'Đã hủy' },
                { value: 'EXPIRED', label: 'Hết hạn' },
                { value: 'REFUNDED', label: 'Đã hoàn' },
                { value: 'PARTIALLY_REFUNDED', label: 'Hoàn một phần' },
                { value: 'CREATED', label: 'Mới tạo' },
              ]
            : tab === 'refunds'
              ? [
                  { value: 'SUCCEEDED', label: 'Đã hoàn' },
                  { value: 'FAILED', label: 'Lỗi' },
                  { value: 'MANUAL_REVIEW', label: 'Chờ hoàn tay' },
                  { value: 'AWAITING_CLAIM', label: 'Chờ nhận' },
                  { value: 'AWAITING_BANK_ACCOUNT', label: 'Chờ ngân hàng' },
                  { value: 'PROCESSING', label: 'Đang xử lý' },
                  { value: 'PENDING', label: 'Đang chờ' },
                  { value: 'CREATED', label: 'Mới tạo' },
                ]
              : [
                  { value: 'SUCCEEDED', label: 'Đã chi' },
                  { value: 'FAILED', label: 'Lỗi' },
                  { value: 'MANUAL_REVIEW', label: 'Cần xem xét' },
                  { value: 'PENDING', label: 'Đang chờ' },
                  { value: 'PROCESSING', label: 'Đang xử lý' },
                  { value: 'CANCELLED', label: 'Đã hủy' },
                ]),
        ]}
      />
      {tab === 'payments' ? (
        <SegmentedControl
          value={purpose}
          onChange={setPurpose}
          options={[
            { value: '', label: 'Mọi khoản' },
            { value: 'BOOKING_DEPOSIT', label: 'Cọc sân' },
            { value: 'BOOKING_REMAINING', label: 'Còn lại' },
            { value: 'TOURNAMENT_FEE', label: 'Phí giải' },
          ]}
        />
      ) : (
        <FormField label="Mã / lý do / tên tài khoản" value={keyword} onChangeText={setKeyword} />
      )}
      {tab === 'payouts' ? (
        <SegmentedControl
          value={kind}
          onChange={(v) => setKind(v as typeof kind)}
          options={[
            { value: 'OWNER_WITHDRAWAL', label: 'Chủ sân rút' },
            { value: 'REFUND', label: 'Hoàn người chơi' },
          ]}
        />
      ) : null}
      {tab === 'refunds' ? (
        <PrimaryButton
          label={older ? 'Đang lọc chờ nhận quá 7 ngày' : 'Lọc khoản chờ nhận quá 7 ngày'}
          variant="secondary"
          onPress={() => setOlder(!older)}
        />
      ) : null}
      <PrimaryButton
        label="Áp dụng bộ lọc"
        disabled={!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to}
        onPress={() => {
          setPage(0);
          setFilter({ from, to, keyword, status, purpose, kind, older });
        }}
      />
      <RemoteState remote={summary}>
        {summary.data ? (
          <Card>
            <Copy>
              Thu: {formatCurrency(summary.data.collected)} · Phí nền tảng:{' '}
              {formatCurrency(summary.data.platformFee)}
            </Copy>
            <Copy>
              Đã hoàn: {formatCurrency(summary.data.refunded)} · Đã chi chủ sân:{' '}
              {formatCurrency(summary.data.paidOutToOwners)}
            </Copy>
            <Copy>
              Cần xử lý (mọi lúc): {summary.data.refundsNeedingAttention} · Hoàn lỗi:{' '}
              {summary.data.failedRefunds} · Chờ nhận lâu: {summary.data.staleRefunds}
            </Copy>
            <ConfirmAction
              label="Chi lại tất cả khoản hoàn lỗi"
              disabled={busy || !summary.data.failedRefunds}
              description="Hệ thống thử chi lại các khoản hoàn đang lỗi trên toàn nền tảng."
              action={async () => {
                const r = await api.retryFailedRefunds();
                await refresh();
                setDetail(null);
                await run(
                  async () => {},
                  `Đã thử ${r.attempted}: ${r.succeeded} thành công, ${r.processing} đang xử lý, ${r.failed} lỗi.`,
                );
              }}
            />
          </Card>
        ) : null}
      </RemoteState>
      <PrimaryButton label="Tải lại" variant="ghost" onPress={() => void refresh()} />
      <RemoteState remote={list}>
        {!list.data?.items.length ? <EmptyState title="Không có giao dịch phù hợp" /> : null}
        {list.data?.type === 'payments'
          ? list.data.items.map((p) => (
              <Card key={p.paymentId}>
                <Title>{p.purpose}</Title>
                <Copy>
                  {formatCurrency(p.amount)} · {p.status}
                </Copy>
                <Copy>{p.description || p.referenceId}</Copy>
                <Copy>
                  Người trả: {name(p.payerId)} · {p.createdAt}
                </Copy>
              </Card>
            ))
          : null}
        {list.data?.type === 'refunds'
          ? list.data.items.map((r) => (
              <Card key={r.refundId}>
                <Title>
                  {formatCurrency(r.amount)} · {r.status}
                </Title>
                <Copy>
                  {name(r.payerId)} · {r.reason}
                </Copy>
                {r.failureReason ? <Copy>{r.failureReason}</Copy> : null}
                <PrimaryButton
                  label="Xem chi tiết"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => void run(async () => setDetail(await api.getRefund(r.refundId)))}
                />
                {r.remindable ? (
                  <ConfirmAction
                    label="Nhắc nhận hoàn tiền"
                    description="Gửi lời nhắc cho người nhận. Mỗi khoản được nhắc tối đa một lần trong 24 giờ."
                    action={async () => {
                      await api.remindRefund(r.refundId);
                      await list.reload();
                    }}
                  />
                ) : null}
              </Card>
            ))
          : null}
        {list.data?.type === 'payouts'
          ? list.data.items.map((p) => (
              <Card key={p.payoutId}>
                <Title>
                  {formatCurrency(p.amount)} · {p.status}
                </Title>
                <Copy>
                  {name(p.payeeId)} · {p.destinationAccountName} · {p.destinationAccountMasked}
                </Copy>
                <Copy>{p.failureReason || p.providerPayoutId || p.referenceId || p.payoutId}</Copy>
                <Copy>{p.requestedAt}</Copy>
              </Card>
            ))
          : null}
        <Pager
          page={page}
          total={list.data?.total ?? 0}
          loading={list.loading}
          onChange={setPage}
        />
      </RemoteState>
      {tab !== 'payments' ? (
        <Rows>
          <PrimaryButton
            label="Xuất Excel"
            disabled={busy}
            onPress={() => void requestExport('xlsx')}
          />
          <PrimaryButton
            label="Xuất PDF"
            disabled={busy}
            onPress={() => void requestExport('pdf')}
          />
        </Rows>
      ) : null}
      <ReportExports types="FINANCE_REFUNDS,FINANCE_PAYOUTS" revision={revision} />
      <ModalPanel title="Chi tiết hoàn tiền" visible={!!detail} onClose={() => setDetail(null)}>
        {detail ? (
          <>
            <Copy>
              {detail.refund.refundId} · {detail.refund.status}
            </Copy>
            <Copy>
              {formatCurrency(detail.refund.amount)} · {detail.refund.reason}
            </Copy>
            <Copy>{detail.refund.paymentDescription}</Copy>
            <Copy>
              Mã chuyển: {detail.refund.providerRefundId || '—'} · Thử lại:{' '}
              {detail.refund.retryCount}
            </Copy>
            <Copy>Lỗi: {detail.refund.failureReason || '—'}</Copy>
            {detail.payout ? (
              <Copy>
                Chi trả: {detail.payout.status} · {detail.payout.destinationAccountName} ·{' '}
                {detail.payout.destinationAccountMasked} · {detail.payout.failureReason}
              </Copy>
            ) : null}
          </>
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
