import { BookingStatus, type Booking } from '@/application';
import { useCallback, useEffect, useState } from 'react';
import { Pressable } from 'react-native';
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
import { Copy, Rows, Title, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { formatCurrency, formatDate, formatTime } from '../../utils/formatters';
import { bookingLabels, bookingTone } from '../client/bookings-screen';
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
  const [items, setItems] = useState<Booking[]>([]);
  const [selected, setSelected] = useState<Booking | null>(null);
  const load = useCallback(
    () =>
      run(async () => {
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
        setItems(r.result);
        setPages(r.meta.pages);
      }),
    [bookings, status, query, fromDate, toDate, page, run, venue, courtId],
  );
  useEffect(() => {
    const t = setTimeout(() => void load(), 300);
    return () => clearTimeout(t);
  }, [load]);
  return (
    <Screen>
      <PageHeader title="Đơn đặt sân" subtitle="Theo dõi đơn trên toàn hệ thống" />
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
      <FormField
        label="Mã đơn / người đặt"
        value={query}
        onChangeText={(v) => {
          setQuery(v);
          setPage(0);
        }}
      />
      <FormField
        label="Từ ngày YYYY-MM-DD"
        value={fromDate}
        onChangeText={(v) => {
          setFrom(v);
          setPage(0);
        }}
      />
      <FormField
        label="Đến ngày YYYY-MM-DD"
        value={toDate}
        onChangeText={(v) => {
          setTo(v);
          setPage(0);
        }}
      />
      {items.map((b) => (
        <Pressable
          key={b.bookingId}
          onPress={() =>
            void run(async () => setSelected(await bookings.getAdminBooking(b.bookingId)))
          }
        >
          <Card>
            <Title>{b.venueName || b.courtName || b.bookingCode}</Title>
            <StatusBadge label={bookingLabels[b.status] || b.status} tone={bookingTone(b.status)} />
            <Copy>
              #{b.bookingCode} · {formatDate(b.playDate)} · {formatTime(b.startTime)}–
              {formatTime(b.endTime)}
            </Copy>
            <Copy>{formatCurrency(b.totalPrice)}</Copy>
          </Card>
        </Pressable>
      ))}
      {!busy && !items.length ? <EmptyState title="Không có đơn phù hợp" /> : null}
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
        title={`Đơn #${selected?.bookingCode || ''}`}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <>
            <Copy>
              {selected.venueName} · {selected.courtName}
            </Copy>
            <Copy>
              {selected.customerName || 'Khách đặt sân'} ·{' '}
              {selected.customerPhone || 'Chưa có số điện thoại'}
            </Copy>
            <Copy>
              {formatDate(selected.playDate)} · {formatTime(selected.startTime)}–
              {formatTime(selected.endTime)}
            </Copy>
            <Copy>
              Tổng: {formatCurrency(selected.totalPrice)} · Còn lại:{' '}
              {formatCurrency(selected.remainingAmount)}
            </Copy>
            <StatusBadge label={bookingLabels[selected.status] || selected.status} />
            {selected.cancellation ? (
              <Card>
                <Title>Yêu cầu hủy</Title>
                <Copy>{selected.cancellation.reason}</Copy>
                <Copy>
                  {selected.cancellation.status} ·{' '}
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
