import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getErrorMessage, type PublicVenueReview } from '@/application';
import { useApplication } from '../providers/application-provider';
import { Card, EmptyState, LoadingState, PrimaryButton } from './ui';
import { fonts, useTheme } from '../theme/theme';
import { formatDate } from '../utils/formatters';

export function VenueReviews({
  venueId,
  enabled,
  average,
  total,
}: {
  venueId: string;
  enabled: boolean;
  average: number;
  total: number;
}) {
  const { venues } = useApplication();
  const { colors } = useTheme();
  const [items, setItems] = useState<PublicVenueReview[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [failedPage, setFailedPage] = useState(0);
  const version = useRef(0),
    pending = useRef(false);
  const load = useCallback(
    async (target = 0) => {
      if (pending.current) return;
      const request = ++version.current;
      pending.current = true;
      setLoading(true);
      setError('');
      try {
        const result = await venues.getReviewPage(venueId, target, 20);
        if (request !== version.current) return;
        setItems((current) =>
          target === 0
            ? result.items
            : [
                ...current,
                ...result.items.filter((r) => !current.some((old) => old.reviewId === r.reviewId)),
              ],
        );
        setPage(result.page);
        setHasMore(result.page + 1 < result.totalPages);
        setLoaded(true);
      } catch (e) {
        if (request === version.current) {
          setFailedPage(target);
          setError(getErrorMessage(e, 'Không thể tải đánh giá của sân.'));
        }
      } finally {
        if (request === version.current) {
          pending.current = false;
          setLoading(false);
        }
      }
    },
    [venueId, venues],
  );
  useEffect(() => {
    if (enabled && !loaded) void load();
  }, [enabled, loaded, load]);
  useEffect(() => {
    const tracker = version;
    return () => {
      tracker.current++;
    };
  }, []);
  if (!enabled) return null;
  return (
    <>
      <Card style={{ gap: 8 }}>
        <Text style={[styles.title, { color: colors.text }]}>Đánh giá từ người chơi</Text>
        <Text style={[styles.copy, { color: colors.textMuted }]}>
          {total > 0 ? `★ ${(average ?? 0).toFixed(1)} · ${total} đánh giá` : 'Chưa có đánh giá'} ·
          Nhận xét từ người đã chơi tại sân
        </Text>
      </Card>
      {loading && !loaded ? <LoadingState label="Đang tải đánh giá…" /> : null}
      {items.map((review) => {
        const rating = Math.max(0, Math.min(5, Math.round(review.rating || 0)));
        return (
          <Card key={review.reviewId} style={{ gap: 9 }}>
            <View style={styles.row}>
              <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.author, { color: colors.primary }]}>GS</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.author, { color: colors.text }]}>Người chơi GOAT Sports</Text>
                <Text style={[styles.date, { color: colors.textMuted }]}>
                  {formatDate(review.createdAt)}
                </Text>
              </View>
            </View>
            <Text
              accessibilityLabel={`${rating} trên 5 sao`}
              style={{ color: colors.gold, fontSize: 18 }}
            >
              {'★'.repeat(rating)}
              {'☆'.repeat(5 - rating)}
            </Text>
            <Text style={[styles.copy, { color: colors.text }]}>
              {review.content || 'Người chơi không để lại nhận xét.'}
            </Text>
          </Card>
        );
      })}
      {error ? (
        <Card style={{ gap: 10 }}>
          <EmptyState
            title={loaded ? 'Chưa tải được đánh giá tiếp theo' : 'Không tải được đánh giá'}
            description={error}
          />
          <PrimaryButton
            label="Thử lại đánh giá"
            variant="secondary"
            onPress={() => void load(failedPage)}
          />
        </Card>
      ) : !loading && loaded && !items.length ? (
        <EmptyState title="Chưa có đánh giá cho sân này" icon="star" />
      ) : null}
      {loaded && hasMore && !error ? (
        <PrimaryButton
          label="Xem thêm đánh giá"
          variant="secondary"
          loading={loading}
          onPress={() => void load(page + 1)}
        />
      ) : null}
    </>
  );
}
const styles = StyleSheet.create({
  title: { fontFamily: fonts.extrabold, fontSize: 16 },
  copy: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 20 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  author: { fontFamily: fonts.bold, fontSize: 12 },
  date: { fontFamily: fonts.regular, fontSize: 10, marginTop: 4 },
});
