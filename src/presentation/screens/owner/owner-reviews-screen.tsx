import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { validVenueDate } from '@/application';
import type { OwnerReview } from '@/application/owner/owner-review';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import {
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { Copy, useFeatureStyles, Title, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { DateField } from '../../components/date-field';
import { formatDateTime } from '../../utils/formatters';
import { statusLabel } from '../../utils/labels';
export function OwnerReviewsScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [venues, setVenues] = useState<OwnerVenueOverview[]>([]);
  const [venueId, setVenueId] = useState('');
  const [rating, setRating] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [items, setItems] = useState<OwnerReview[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    void run(async () => setVenues(await owner.workspace.getVenues()));
  }, [owner, run]);
  const load = useCallback(
    async (target = 0) => {
      if (
        (from && !validVenueDate(from)) ||
        (to && !validVenueDate(to)) ||
        (from && to && from > to)
      )
        throw new Error('Nhập khoảng ngày hợp lệ.');
      const r = await owner.workspace.getReviews({
        venueId: venueId || undefined,
        rating: rating ? Number(rating) : undefined,
        fromDate: from || undefined,
        toDate: to || undefined,
        page: target,
        size: 20,
      });
      setItems(r.result ?? []);
      setPages(r.meta?.pages ?? 0);
      setPage(target);
      setTotal(r.meta?.total ?? 0);
    },
    [from, owner, rating, to, venueId],
  );
  useFocusEffect(
    useCallback(() => {
      if (
        (!from || validVenueDate(from)) &&
        (!to || validVenueDate(to)) &&
        (!from || !to || from <= to)
      )
        void run(() => load());
    }, [from, to, load, run]),
  );
  return (
    <Screen>
      <PageHeader
        title="Đánh giá sân"
        subtitle={`${total} đánh giá`}
        onBack={() => router.back()}
      />
      <SegmentedControl
        value={venueId}
        onChange={setVenueId}
        options={[
          { value: '', label: 'Mọi cơ sở' },
          ...venues.map((v) => ({ value: v.venueId, label: v.name })),
        ]}
      />
      <SegmentedControl
        value={rating}
        onChange={setRating}
        options={['', '1', '2', '3', '4', '5'].map((value) => ({
          value,
          label: value ? `${value} ★` : 'Tất cả',
        }))}
      />
      <DateField label="Từ ngày" value={from} onChange={setFrom} max={to || undefined} />
      <DateField label="Đến ngày" value={to} onChange={setTo} min={from || undefined} />
      <PrimaryButton label="Tìm đánh giá" loading={busy} onPress={() => void run(() => load())} />
      {items.length ? (
        items.map((r) => (
          <Card key={r.reviewId} style={featureStyles.card}>
            <Title>
              {'★'.repeat(r.rating)}
              {'☆'.repeat(5 - r.rating)}
            </Title>
            <Copy>{r.content || 'Không có nhận xét'}</Copy>
            <Copy>
              {r.venueName} · {r.courtName} · #{r.bookingCode}
            </Copy>
            <Copy>
              {formatDateTime(r.createdAt)} · {statusLabel(r.status)}
            </Copy>
          </Card>
        ))
      ) : (
        <EmptyState title="Chưa có đánh giá phù hợp" />
      )}
      {pages > 1 ? (
        <>
          <Copy>
            Trang {page + 1}/{pages}
          </Copy>
          <PrimaryButton
            label="Trang trước"
            variant="secondary"
            disabled={page === 0 || busy}
            onPress={() => void run(() => load(page - 1))}
          />
          <PrimaryButton
            label="Trang sau"
            variant="secondary"
            disabled={page + 1 >= pages || busy}
            onPress={() => void run(() => load(page + 1))}
          />
        </>
      ) : null}
    </Screen>
  );
}
