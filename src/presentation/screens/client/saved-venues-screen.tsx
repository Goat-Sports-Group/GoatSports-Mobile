import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import type { Venue } from '@/application';
import {
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
} from '../../components/ui';
import { Copy, useFeatureStyles, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { formatCurrency } from '../../utils/formatters';
export function SavedVenuesScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { clientFeatures, venues } = useApplication();
  const { run, busy } = useAction();
  const [items, setItems] = useState<Venue[]>([]);
  const [ids, setIds] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const load = useCallback(
    async (target = 0) => {
      try {
        const saved = await clientFeatures.getSavedVenues();
        const keys = saved.map((v) => v.venueId);
        setIds(keys);
        if (!keys.length) {
          setItems([]);
          setTotalPages(0);
          return;
        }
        const result = await venues.search({
          ids: keys,
          page: target,
          size: 12,
        });
        setItems(result.items);
        setTotalPages(result.totalPages);
        setPage(result.page);
      } finally {
        setLoading(false);
      }
    },
    [clientFeatures, venues],
  );
  useEffect(() => {
    void run(() => load());
  }, [load, run]);
  return (
    <Screen>
      <PageHeader title="Sân đã lưu" subtitle={`${ids.length} sân`} onBack={() => router.back()} />
      <PrimaryButton
        label="Tải lại"
        loading={busy}
        variant="secondary"
        onPress={() => void run(() => load())}
      />
      {loading ? (
        <LoadingState />
      ) : items.length ? (
        items.map((v) => (
          <Card key={v.venueId} style={featureStyles.card}>
            <Text style={featureStyles.title}>{v.name}</Text>
            <Copy>{v.address}</Copy>
            <Copy>
              Từ {formatCurrency(v.minPrice)}/giờ · ★ {v.averageRating}
            </Copy>
            <PrimaryButton
              label="Xem sân"
              onPress={() =>
                router.push({
                  pathname: '/player/venues/[id]',
                  params: { id: v.venueId },
                })
              }
            />
            <PrimaryButton
              label="Bỏ lưu"
              variant="secondary"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  await clientFeatures.favorite(v.venueId, false);
                  await load();
                })
              }
            />
          </Card>
        ))
      ) : (
        <EmptyState title="Bạn chưa lưu sân nào" />
      )}
      {totalPages > 1 ? (
        <>
          <Copy>
            Trang {page + 1}/{totalPages}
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
            disabled={page + 1 >= totalPages || busy}
            onPress={() => void run(() => load(page + 1))}
          />
        </>
      ) : null}
    </Screen>
  );
}
