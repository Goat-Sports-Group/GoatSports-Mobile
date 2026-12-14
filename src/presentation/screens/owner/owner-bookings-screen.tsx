import { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import type { OwnerBooking, OwnerBookingStatus } from '@/application/owner/owner-booking';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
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
import { Copy, useFeatureStyles, Title, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { ConfirmAction } from '../../components/remote-data';
import { formatCurrency } from '../../utils/formatters';
import { statusLabel, bookingSourceLabel } from '../../utils/labels';
const statuses = [
  '',
  'PENDING_PAYMENT',
  'CONFIRMED',
  'CHECKED_IN',
  'COMPLETED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
  'EXPIRED',
  'NO_SHOW',
];
export function OwnerBookingsScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const params = useLocalSearchParams<{ query?: string; venueId?: string }>();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [venues, setVenues] = useState<OwnerVenueOverview[]>([]);
  const [venueId, setVenueId] = useState(params.venueId ?? '');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState(params.query ?? '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [items, setItems] = useState<OwnerBooking[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const filter = {
    venueId: venueId || undefined,
    status: (status || undefined) as OwnerBookingStatus | undefined,
    query: q || undefined,
    fromDate: from || undefined,
    toDate: to || undefined,
  };
  const load = useCallback(
    async (target = 0) => {
      try {
        const result = await owner.workspace.getBookings({
          venueId: venueId || undefined,
          status: (status || undefined) as OwnerBookingStatus | undefined,
          query: q || undefined,
          fromDate: from || undefined,
          toDate: to || undefined,
          page: target,
          size: 20,
        });
        setItems(result.result ?? []);
        setPages(result.meta?.pages ?? 0);
        setTotal(result.meta?.total ?? 0);
        setPage(target);
      } finally {
        setLoading(false);
      }
    },
    [from, owner, q, status, to, venueId],
  );
  useEffect(() => {
    void run(async () => setVenues(await owner.workspace.getVenues()));
  }, [owner, run]);
  useEffect(() => {
    void run(() => load());
  }, [load, run]);
  return (
    <Screen>
      <PageHeader title="Đơn sân" subtitle={`${total} đơn`} onBack={() => router.back()} />
      <SegmentedControl
        value={venueId}
        onChange={setVenueId}
        options={[
          { value: '', label: 'Mọi cơ sở' },
          ...venues.map((v) => ({ value: v.venueId, label: v.name })),
        ]}
      />
      <SegmentedControl
        value={status}
        onChange={setStatus}
        options={statuses.map((value) => ({ value, label: value ? statusLabel(value) : 'Tất cả' }))}
      />
      <FormField label="Tên / mã đơn / điện thoại" value={q} onChangeText={setQ} />
      <FormField label="Từ ngày (YYYY-MM-DD)" value={from} onChangeText={setFrom} />
      <FormField label="Đến ngày (YYYY-MM-DD)" value={to} onChangeText={setTo} />
      <PrimaryButton label="Tìm / tải lại" loading={busy} onPress={() => void run(() => load())} />
      <PrimaryButton
        label="Xem trước báo cáo PDF"
        loading={busy}
        variant="secondary"
        onPress={() => void run(() => owner.previewReport('bookings', filter))}
      />
      <PrimaryButton
        label="Xuất báo cáo Excel"
        loading={busy}
        variant="secondary"
        onPress={() => void run(() => owner.exportReport('bookings', filter))}
      />
      {loading ? (
        <LoadingState />
      ) : items.length ? (
        items.map((b) => (
          <Card key={b.bookingId} style={featureStyles.card}>
            <Title>
              #{b.bookingCode} · {b.courtName}
            </Title>
            <StatusBadge label={b.status} />
            <Copy>
              {b.venueName} · {b.playDate} · {b.startTime.slice(0, 5)}–{b.endTime.slice(0, 5)}
            </Copy>
            <Copy>
              {formatCurrency(b.totalPrice)} · {bookingSourceLabel(b.source)}
            </Copy>
            <PrimaryButton
              label="Xem đơn"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/owner/bookings/[id]',
                  params: { id: b.bookingId },
                })
              }
            />
          </Card>
        ))
      ) : (
        <EmptyState title="Không có đơn phù hợp" />
      )}
      {pages > 1 ? (
        <>
          <Copy>
            Trang {page + 1}/{pages}
          </Copy>
          <PrimaryButton
            label="Trang trước"
            disabled={page === 0 || busy}
            variant="secondary"
            onPress={() => void run(() => load(page - 1))}
          />
          <PrimaryButton
            label="Trang sau"
            disabled={page + 1 >= pages || busy}
            variant="secondary"
            onPress={() => void run(() => load(page + 1))}
          />
        </>
      ) : null}
    </Screen>
  );
}
export function OwnerBookingDetailScreen() {
  const featureStyles = useFeatureStyles();

  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { owner, clientFeatures } = useApplication();
  const { run, busy } = useAction();
  const [item, setItem] = useState<OwnerBooking | null>(null);
  const [note, setNote] = useState('');
  const [refundRef, setRefundRef] = useState('');
  const load = useCallback(async () => setItem(await owner.workspace.getBooking(id)), [id, owner]);
  useEffect(() => {
    void run(load);
  }, [load, run]);
  const confirm = (label: string, action: () => Promise<unknown>) =>
    Alert.alert(label, 'Xác nhận thực hiện thao tác trên đơn này?', [
      { text: 'Quay lại', style: 'cancel' },
      { text: 'Xác nhận', onPress: () => void run(action, 'Đã cập nhật đơn.') },
    ]);
  return (
    <Screen>
      <PageHeader
        title={item ? `Đơn #${item.bookingCode}` : 'Chi tiết đơn'}
        onBack={() => router.back()}
      />
      {!item ? (
        <>
          <LoadingState />
          <PrimaryButton label="Thử tải lại" onPress={() => void run(load)} />
        </>
      ) : (
        <>
          <Card style={featureStyles.card}>
            <Title>
              {item.venueName} · {item.courtName}
            </Title>
            <StatusBadge label={item.status} />
            <Copy>
              {item.playDate} · {item.startTime}–{item.endTime}
            </Copy>
            <Copy>
              {item.customerName || item.walkInCustomerName || 'Khách đặt sân'}{' '}
              {item.customerPhone || item.walkInCustomerPhone}
            </Copy>
            <Copy>
              Tổng {formatCurrency(item.totalPrice)} · Còn lại{' '}
              {formatCurrency(item.remainingAmount)}
            </Copy>
          </Card>
          {item.allowedTransitions?.map((status) => (
            <PrimaryButton
              key={status}
              label={`Chuyển ${status}`}
              variant={status === 'CANCELLED' ? 'danger' : 'secondary'}
              disabled={busy}
              onPress={() =>
                confirm(`Chuyển đơn sang ${status}`, async () => {
                  await owner.workspace.changeBookingStatus(id, status);
                  await load();
                })
              }
            />
          ))}
          {item.remainingAmount > 0 &&
          ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(item.status) ? (
            <>
              <PrimaryButton
                label="Thu tiền còn lại bằng tiền mặt"
                disabled={busy}
                onPress={() =>
                  confirm('Xác nhận đã nhận tiền mặt', async () => {
                    await owner.workspace.collectPayment(id, 'CASH');
                    await load();
                  })
                }
              />
              <PrimaryButton
                label="Tạo thanh toán PayOS"
                loading={busy}
                variant="secondary"
                onPress={() =>
                  void run(async () => {
                    const payment = await owner.workspace.collectPayment(id, 'PAYOS');
                    if (payment.checkoutUrl) await WebBrowser.openBrowserAsync(payment.checkoutUrl);
                    await load();
                  })
                }
              />
            </>
          ) : null}
          {!item.playerId
            ? item.payments
                ?.filter(
                  (p) =>
                    p.purpose === 'BOOKING_REMAINING' && ['CREATED', 'PENDING'].includes(p.status),
                )
                .map((p) => (
                  <ConfirmAction
                    key={p.paymentId}
                    label="Hủy thanh toán PayOS đang chờ"
                    description="Mã QR sẽ hết hiệu lực. Sau đó có thể thu tiền mặt hoặc tạo mã PayOS mới."
                    action={async () => {
                      await clientFeatures.cancelPayment(p.paymentId);
                      await load();
                    }}
                  />
                ))
            : null}
          {item.cancellation ? (
            <Card style={featureStyles.card}>
              <Title>Yêu cầu hủy · {statusLabel(item.cancellation.status)}</Title>
              <Copy>
                {item.cancellation.reason} · Hoàn {formatCurrency(item.cancellation.refundAmount)}
              </Copy>
              {item.cancellation.status === 'PENDING' ? (
                <>
                  <FormField label="Ghi chú xử lý" value={note} onChangeText={setNote} />
                  <PrimaryButton
                    label="Duyệt hủy / hoàn tiền"
                    disabled={busy}
                    onPress={() =>
                      confirm('Duyệt yêu cầu hủy', async () => {
                        await owner.workspace.processCancellation(
                          item.cancellation!.cancellationId,
                          true,
                          note,
                        );
                        await load();
                      })
                    }
                  />
                  <PrimaryButton
                    label="Từ chối"
                    variant="danger"
                    disabled={busy}
                    onPress={() =>
                      confirm('Từ chối yêu cầu', async () => {
                        if (!note.trim()) throw new Error('Nhập lý do từ chối.');
                        await owner.workspace.processCancellation(
                          item.cancellation!.cancellationId,
                          false,
                          note,
                        );
                        await load();
                      })
                    }
                  />
                </>
              ) : null}
              {item.cancellation.status === 'REFUND_MANUAL_REVIEW' ? (
                <>
                  <FormField
                    label="Mã giao dịch hoàn thủ công"
                    value={refundRef}
                    onChangeText={setRefundRef}
                  />
                  <PrimaryButton
                    label="Xác nhận đã hoàn thủ công"
                    disabled={busy}
                    onPress={() =>
                      confirm('Ghi nhận hoàn thủ công', async () => {
                        if (!refundRef.trim()) throw new Error('Nhập mã giao dịch.');
                        await owner.workspace.completeRefund(
                          item.cancellation!.cancellationId,
                          refundRef,
                        );
                        await load();
                      })
                    }
                  />
                </>
              ) : null}
            </Card>
          ) : null}
          <Title>Thanh toán</Title>
          {item.payments?.map((p) => (
            <Card key={p.paymentId}>
              <Copy>
                {p.purpose} · {formatCurrency(p.amount)} · {p.status}
              </Copy>
            </Card>
          ))}
          <PrimaryButton
            label="Xem trước hóa đơn PDF"
            loading={busy}
            variant="secondary"
            onPress={() => void run(() => owner.previewReport('invoice', {}, id))}
          />
          <PrimaryButton
            label="Tải / chia sẻ hóa đơn PDF"
            loading={busy}
            variant="secondary"
            onPress={() => void run(() => owner.exportReport('invoice', {}, id))}
          />
          <PrimaryButton
            label="Tải lại trạng thái"
            loading={busy}
            variant="secondary"
            onPress={() => void run(load)}
          />
          <PrimaryButton
            label="Tra cứu check-in"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/owner/check-in',
                params: { bookingCode: item.bookingCode },
              })
            }
          />
        </>
      )}
    </Screen>
  );
}
