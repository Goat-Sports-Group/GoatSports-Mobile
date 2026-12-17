import { BookingStatus, getErrorMessage } from '@/application';
import type { OwnerBooking } from '@/application/owner/owner-booking';
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable } from 'react-native';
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
import { ModalPanel } from '../../components/modal-panel';
import { Copy, Rows, Title, useAction } from '../../components/feature-ui';
import { OwnerBookingSummary } from '../../components/owner-booking-summary';
import { BookingQr } from '../../components/booking-qr';
import { DateField } from '../../components/date-field';
import { useApplication } from '../../providers/application-provider';
import { formatCurrency, formatDate, formatTime } from '../../utils/formatters';
import { bookingLabels } from '../client/bookings-screen';
import { statusLabel } from '../../utils/labels';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import { VenueBookingFilter } from '../../components/venue-booking-filter';
import { ReportExports } from '../../components/report-exports';
export function AdminBookingsScreen() {
  const { bookings, operations } = useApplication();
  const { busy, run } = useAction();
  const [status, setStatus] = useState('ALL');
  const [query, setQuery] = useState('');
  const [fromDate, setFrom] = useState('');
  const [toDate, setTo] = useState('');
  const [venue, setVenue] = useState<OwnerVenueOverview | null>(null);
  const [courtId, setCourtId] = useState('');
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);
  const [items, setItems] = useState<OwnerBooking[]>([]);
  const [selected, setSelected] = useState<OwnerBooking | null>(null);
  const load = useCallback(
    () =>
      run(async () => {
        const version = ++requestVersion.current;
        setLoading(true);
        setError('');
        try {
          const r = await bookings.getAdminHistory({
            venueId: venue?.venueId,
            venueCourtId: courtId || undefined,
            status: status === 'ALL' ? undefined : status,
            query,
            fromDate,
            toDate,
            page,
            size: 20,
          });
          if (version !== requestVersion.current) return;
          setItems(r.result);
          setPages(r.meta.pages);
          setTotal(r.meta.total);
        } catch (e) {
          if (version === requestVersion.current)
            setError(getErrorMessage(e, 'Không thể tải đơn đặt sân.'));
        } finally {
          if (version === requestVersion.current) setLoading(false);
        }
      }),
    [bookings, status, query, fromDate, toDate, page, run, venue, courtId],
  );
  useFocusEffect(
    useCallback(() => {
      requestVersion.current++;
      const t = setTimeout(() => void load(), 300);
      return () => {
        clearTimeout(t);
        requestVersion.current++;
      };
    }, [load]),
  );
  return (
    <Screen>
      <PageHeader title="Đơn đặt sân" subtitle={`${total} đơn trên toàn hệ thống`} />
      <FormField
        label="Mã đơn / người đặt"
        value={query}
        onChangeText={(v) => {
          setQuery(v);
          setPage(0);
        }}
      />
      <PrimaryButton
        label={
          filtersOpen
            ? 'Thu gọn bộ lọc và báo cáo'
            : `Bộ lọc và báo cáo${venue || courtId || status !== 'ALL' || fromDate || toDate ? ' · Đang lọc' : ''}`
        }
        icon="filter"
        variant="secondary"
        onPress={() => setFiltersOpen((value) => !value)}
      />
      {filtersOpen ? (
        <Card>
          <DateField
            label="Từ ngày"
            value={fromDate}
            max={toDate || undefined}
            onChange={(v) => {
              setFrom(v);
              setPage(0);
            }}
          />
          <DateField
            label="Đến ngày"
            value={toDate}
            min={fromDate || undefined}
            onChange={(v) => {
              setTo(v);
              setPage(0);
            }}
          />
          <VenueBookingFilter
            value={venue}
            onChange={(v) => {
              setVenue(v);
              setCourtId('');
              setPage(0);
            }}
          />
          {venue ? (
            <SegmentedControl
              value={courtId}
              onChange={(v) => {
                setCourtId(v);
                setPage(0);
              }}
              options={[
                { value: '', label: 'Mọi sân con' },
                ...(venue.courts ?? []).map((c) => ({ value: c.venueCourtId, label: c.name })),
              ]}
            />
          ) : null}
          <Rows>
            {(['xlsx', 'pdf'] as const).map((format) => (
              <PrimaryButton
                key={format}
                label={`Xuất ${format.toUpperCase()}`}
                disabled={busy}
                onPress={() =>
                  void run(async () => {
                    await operations.workspace.bookingExport(
                      {
                        venueId: venue?.venueId ?? null,
                        venueCourtId: courtId || null,
                        status: status === 'ALL' ? null : status,
                        query: query.trim() || null,
                        fromDate: fromDate || null,
                        toDate: toDate || null,
                      },
                      format,
                    );
                    setRevision((v) => v + 1);
                  }, 'Đã yêu cầu xuất báo cáo.')
                }
              />
            ))}
          </Rows>
          <ReportExports types="ADMIN_BOOKINGS" revision={revision} />
          <SegmentedControl
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(0);
            }}
            options={[
              { value: 'ALL', label: 'Tất cả' },
              ...Object.values(BookingStatus).map((value) => ({
                value,
                label: bookingLabels[value] || value,
              })),
            ]}
          />
        </Card>
      ) : null}
      {loading ? (
        <LoadingState />
      ) : error ? (
        <>
          <EmptyState title="Chưa tải được đơn đặt sân" description={error} />
          <PrimaryButton label="Thử lại" variant="secondary" onPress={() => void load()} />
        </>
      ) : (
        items.map((b) => (
          <Pressable
            key={b.bookingId}
            accessibilityRole="button"
            accessibilityLabel={`Xem đơn ${b.bookingCode}`}
            onPress={() =>
              void run(async () => setSelected(await bookings.getAdminBooking(b.bookingId)))
            }
          >
            <Card>
              <Title>{b.venueName || b.courtName || b.bookingCode}</Title>
              <StatusBadge label={b.status} />
              <Copy>
                #{b.bookingCode} · {formatDate(b.playDate)} · {formatTime(b.startTime)}–
                {formatTime(b.endTime)}
              </Copy>
              <Copy>
                {b.customerName || b.walkInCustomerName || 'Khách đặt sân'} ·{' '}
                {b.customerPhone || b.walkInCustomerPhone || 'Chưa có số điện thoại'}
              </Copy>
              <Copy>
                Tổng {formatCurrency(b.totalPrice)} · Đã thu{' '}
                {formatCurrency(
                  (b.payments ?? [])
                    .filter((payment) => payment.status === 'SUCCEEDED')
                    .reduce((sum, payment) => sum + payment.amount, 0),
                )}
              </Copy>
            </Card>
          </Pressable>
        ))
      )}
      {!loading && !error && !items.length ? <EmptyState title="Không có đơn phù hợp" /> : null}
      <Rows>
        <PrimaryButton
          label="Trước"
          disabled={!page || busy}
          onPress={() => setPage((p) => p - 1)}
        />
        <Copy>
          {page + 1}/{Math.max(1, pages)}
        </Copy>
        <PrimaryButton
          label="Sau"
          disabled={page + 1 >= pages || busy}
          onPress={() => setPage((p) => p + 1)}
        />
      </Rows>
      <ModalPanel
        visible={!!selected}
        title="Chi tiết đơn đặt sân"
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <>
            <OwnerBookingSummary booking={selected} detailedPayments />
            {selected.qrCode ? (
              <BookingQr value={selected.qrCode} code={selected.bookingCode} />
            ) : null}
            {selected.cancellation ? (
              <Card>
                <Title>Yêu cầu hủy</Title>
                <Copy>{selected.cancellation.reason}</Copy>
                <Copy>
                  {statusLabel(selected.cancellation.status)} ·{' '}
                  {formatCurrency(selected.cancellation.refundAmount)}
                </Copy>
              </Card>
            ) : null}
          </>
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
