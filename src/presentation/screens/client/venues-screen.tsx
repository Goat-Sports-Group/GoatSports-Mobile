import {
  clearVenueLocation,
  externalVenueAreaAllowed,
  externalVenueSearchArea,
  hasVenueLocation,
  hasVenueViewport,
  nearbyVenueQuery,
  sortVenueResults,
  venueSearchCenter,
  venueSearchFromParams,
  venueSearchParams,
  venueSearchRequest,
  venueSortOptions,
  type ExternalVenue,
  type VenueSearchQuery,
  type VenueSort,
  type VenueViewport,
} from '@/application';
import * as Location from 'expo-location';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import {
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { Copy, sportOptions, useAction } from '../../components/feature-ui';
import { Pager, RemoteState, useRemote } from '../../components/remote-data';
import { ModalPanel } from '../../components/modal-panel';
import { VenueSearchMap } from '../../components/venue-search-map';
import { VenueSearchCard } from '../../components/venue-search-card';
import { VenueSearchFilters } from '../../components/venue-search-filters';
import { useVenueFavorites } from '../../components/use-venue-favorites';
import {
  ExternalVenueCard,
  ExternalVenueDemandPanel,
  ExternalVenueList,
  VenueSuggestionForm,
} from '../../components/external-venues';
import { useApplication, useSession } from '../../providers/application-provider';
import { fonts, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';

type Panel = 'filters' | 'sort' | 'more' | 'external' | 'venue' | 'external-preview' | null;
const panelTitles = {
  filters: 'Bộ lọc tìm sân',
  sort: 'Sắp xếp sân',
  more: 'Lựa chọn tìm sân',
  external: 'Sân ngoài hệ thống',
  venue: 'Thông tin sân',
  'external-preview': 'Thông tin sân ngoài hệ thống',
};
const sports = [
  { value: 'all', label: 'Tất cả' },
  ...sportOptions.filter((s) => s.value !== 'PICKLEBALL'),
  ...sportOptions.filter((s) => s.value === 'PICKLEBALL'),
];
export function VenuesScreen({ onVenue }: { onVenue: (id: string) => void }) {
  const router = useRouter();
  const params = useLocalSearchParams();
  const queryKey = JSON.stringify(venueSearchFromParams(params));
  const query: VenueSearchQuery = useMemo(() => JSON.parse(queryKey), [queryKey]);
  const sort: VenueSort =
    params.sortBy === 'rating' || params.sortBy === 'price' ? params.sortBy : 'distance';
  const { venues } = useApplication();
  const { user } = useSession();
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { busy, run } = useAction();
  const scroll = useRef<ScrollView>(null);
  const [keyword, setKeyword] = useState(query.keyword ?? '');
  const [panel, setPanel] = useState<Panel>(null);
  const [map, setMap] = useState(false);
  const [bounds, setBounds] = useState<VenueViewport | null>(null);
  const [showExternal, setShowExternal] = useState(true);
  const [externalItems, setExternalItems] = useState<ExternalVenue[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedExternal, setSelectedExternal] = useState<ExternalVenue | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const remote = useRemote(
    useCallback(() => venues.search(venueSearchRequest(query)), [venues, query]),
  );
  const items = remote.data?.items ?? [];
  const displayed = sortVenueResults(items, sort);
  const selected = items.find((v) => v.venueId === selectedId);
  const reference = venueSearchCenter(query, items);
  const area = externalVenueSearchArea(
    map ? bounds : hasVenueViewport(query) ? query : null,
    reference,
  );
  const areaAllowed = externalVenueAreaAllowed(area);
  const login = useCallback(() => {
    const entries = Object.entries(venueSearchParams(query, sort)).filter(([, v]) => v !== '');
    router.push({
      pathname: '/login',
      params: { redirect: `/player/venues?${new URLSearchParams(entries)}` },
    });
  }, [query, router, sort]);
  const favorites = useVenueFavorites(
    items.map((v) => v.venueId),
    login,
  );
  const refreshFavorites = favorites.reload;
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else refreshFavorites();
    }, [refreshFavorites]),
  );
  useEffect(() => {
    setKeyword(query.keyword ?? '');
  }, [query.keyword]);
  useEffect(() => {
    setSelectedId(null);
  }, [queryKey]);

  const apply = (next: VenueSearchQuery) => {
    venueSearchRequest(next);
    const normalized = venueSearchFromParams(venueSearchParams(next, sort));
    router.setParams(venueSearchParams(normalized, sort));
    if (JSON.stringify(normalized) === queryKey) void remote.reload();
    scroll.current?.scrollTo({ y: 0, animated: true });
  };
  const reset = () => {
    setPanel(null);
    setBounds(null);
    apply({ page: 0, size: 12 });
  };
  const advancedCount = [
    query.city,
    query.district,
    query.minPrice,
    query.maxPrice,
    query.minRating,
    hasVenueViewport(query) ? true : undefined,
  ].filter((v) => v != null && v !== '').length;
  const active = !!(query.keyword || query.sportType || advancedCount || hasVenueLocation(query));
  const chooseExternal = (venue: ExternalVenue) => {
    setPanel('external-preview');
    setSelectedId(null);
    setSelectedExternal(venue);
  };
  const chooseVenue = (id: string) => {
    setPanel('venue');
    setSelectedExternal(null);
    setSelectedId(id);
  };
  const suggest = () => {
    setPanel(null);
    if (!user) login();
    else setSuggesting(true);
  };
  const book = (id: string) => {
    setPanel(null);
    setSelectedId(null);
    onVenue(id);
  };
  return (
    <Screen scrollRef={scroll} contentStyle={{ gap: 14 }}>
      <PageHeader
        title="Tìm sân phù hợp"
        subtitle="Theo môn chơi, khu vực và giá"
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm lựa chọn tìm sân"
            style={styles.more}
            onPress={() => setPanel('more')}
          >
            <AppIcon name="more" color={colors.text} />
          </Pressable>
        }
      />
      <Card style={styles.searchCard}>
        <View style={styles.searchRow}>
          <AppIcon name="search" color={colors.textMuted} size={20} />
          <TextInput
            accessibilityLabel="Tên sân, khu vực hoặc môn chơi"
            placeholder="Tên sân, khu vực hoặc môn chơi…"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            value={keyword}
            onChangeText={setKeyword}
            returnKeyType="search"
            onSubmitEditing={() =>
              apply({ ...query, keyword: keyword.trim() || undefined, page: 0 })
            }
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tìm kiếm"
            style={styles.searchButton}
            onPress={() => apply({ ...query, keyword: keyword.trim() || undefined, page: 0 })}
          >
            <AppIcon name="search" color={colors.onPrimary} size={23} />
          </Pressable>
        </View>
        <SegmentedControl
          value={query.sportType ?? 'all'}
          options={sports}
          onChange={(sportType) =>
            apply({ ...query, sportType: sportType === 'all' ? undefined : sportType, page: 0 })
          }
        />
        <View style={styles.toolbar}>
          <Tool
            label={`Bộ lọc${advancedCount ? ` (${advancedCount})` : ''}`}
            icon="filter"
            active={!!advancedCount}
            onPress={() => setPanel('filters')}
          />
          <Tool
            label={hasVenueLocation(query) ? 'Bỏ vị trí' : busy ? 'Định vị…' : 'Gần tôi'}
            icon="location"
            active={hasVenueLocation(query)}
            disabled={busy}
            onPress={() => {
              if (hasVenueLocation(query)) {
                setBounds(null);
                apply(clearVenueLocation(query));
                return;
              }
              void run(async () => {
                if ((await Location.requestForegroundPermissionsAsync()).status !== 'granted')
                  throw new Error('Cho phép truy cập vị trí để tìm sân gần bạn.');
                const position = await Location.getCurrentPositionAsync({
                  accuracy: Location.Accuracy.Balanced,
                });
                setBounds(null);
                apply(nearbyVenueQuery(query, position.coords));
              });
            }}
          />
          <Tool
            label={map ? 'Danh sách' : 'Bản đồ'}
            icon={map ? 'stadium' : 'location'}
            active={map}
            onPress={() => setMap((v) => !v)}
          />
        </View>
      </Card>
      {active ? (
        <View style={styles.activeRow}>
          <Text style={styles.scope}>
            {[
              query.keyword && `“${query.keyword}”`,
              query.city,
              query.district,
              query.minPrice != null && `Từ ${query.minPrice.toLocaleString('vi-VN')}đ`,
              query.maxPrice != null && `Đến ${query.maxPrice.toLocaleString('vi-VN')}đ`,
              query.minRating != null && `≥ ${query.minRating} ★`,
              hasVenueViewport(query)
                ? 'Trong vùng bản đồ'
                : hasVenueLocation(query)
                  ? `Trong ${query.radiusKm ?? 10} km`
                  : null,
            ]
              .filter(Boolean)
              .join(' · ') || sportOptions.find((s) => s.value === query.sportType)?.label}
          </Text>
          <Pressable accessibilityRole="button" onPress={reset} style={styles.reset}>
            <Text style={styles.link}>Xóa lọc</Text>
          </Pressable>
        </View>
      ) : null}
      {map ? (
        <Card style={{ padding: 10, gap: 10 }}>
          <VenueSearchMap
            venues={items}
            externalVenues={showExternal && areaAllowed ? externalItems : []}
            onVenue={chooseVenue}
            onExternalVenue={(id) => {
              const venue = externalItems.find((v) => v.externalVenueId === id);
              if (venue) chooseExternal(venue);
            }}
            onBounds={setBounds}
            center={reference}
            searchLocation={hasVenueLocation(query)}
            radiusKm={hasVenueViewport(query) ? undefined : query.radiusKm}
            selectedVenueId={selectedId}
            selectedExternalVenueId={selectedExternal?.externalVenueId}
            viewport={hasVenueViewport(query) ? query : undefined}
          />
          {Platform.OS !== 'web' ? (
            <PrimaryButton
              label="Tìm trong vùng bản đồ"
              variant="secondary"
              disabled={!bounds}
              onPress={() => {
                if (bounds) apply({ ...query, ...bounds, page: 0 });
              }}
            />
          ) : null}
          <View style={styles.toolbar}>
            <Tool
              label={showExternal ? 'Ẩn sân ngoài hệ thống' : 'Sân ngoài hệ thống'}
              icon="stadium"
              active={showExternal}
              onPress={() => setShowExternal((v) => !v)}
            />
            <Tool label="Đề xuất sân" icon="add" onPress={suggest} />
          </View>
          {showExternal && areaAllowed ? (
            <ExternalVenueList
              area={area}
              keyword={query.keyword}
              sportType={query.sportType}
              onResults={setExternalItems}
              mapOnly={Platform.OS !== 'web'}
              onSelect={chooseExternal}
            />
          ) : showExternal ? (
            <Copy>Phóng to bản đồ để xem sân ngoài hệ thống trong khu vực nhỏ hơn.</Copy>
          ) : null}
        </Card>
      ) : null}
      <View style={styles.results}>
        <Text style={styles.resultCount}>
          {remote.loading
            ? 'Đang tìm sân…'
            : remote.error
              ? 'Chưa tải được danh sách sân'
              : `${remote.data?.total ?? 0} sân phù hợp`}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sắp xếp sân"
          style={styles.sort}
          onPress={() => setPanel('sort')}
        >
          <Text style={styles.link}>{venueSortOptions.find((s) => s.value === sort)?.label}</Text>
          <AppIcon name="filter" size={16} color={colors.primary} />
        </Pressable>
      </View>
      <RemoteState remote={remote}>
        {!items.length ? (
          <Card style={{ gap: 12 }}>
            <EmptyState
              title="Không tìm thấy sân phù hợp"
              description="Thử đổi từ khóa, môn thể thao hoặc bộ lọc."
              icon="stadium"
            />
            <PrimaryButton label="Xóa lọc và tìm lại" variant="secondary" onPress={reset} />
          </Card>
        ) : (
          displayed.map((venue) => (
            <VenueSearchCard
              key={venue.venueId}
              venue={venue}
              selected={venue.venueId === selectedId}
              followed={favorites.values[venue.venueId]}
              saving={favorites.pending[venue.venueId]}
              onFavorite={() => void favorites.toggle(venue.venueId)}
              onSelect={() => chooseVenue(venue.venueId)}
              onBook={() => book(venue.venueId)}
            />
          ))
        )}
        {(remote.data?.totalPages ?? 0) > 1 ? (
          <Pager
            page={remote.data?.page ?? query.page ?? 0}
            size={12}
            total={remote.data?.total ?? 0}
            onChange={(page) => apply({ ...query, page })}
          />
        ) : null}
      </RemoteState>
      <ModalPanel
        visible={panel !== null}
        title={panel ? panelTitles[panel] : ''}
        subtitle={panel === 'sort' ? 'Sắp xếp các sân trong trang kết quả hiện tại' : undefined}
        onClose={() => setPanel(null)}
      >
        {panel === 'filters' ? (
          <VenueSearchFilters
            query={query}
            onApply={(next) => {
              apply(next);
              setPanel(null);
            }}
            onReset={reset}
          />
        ) : null}
        {panel === 'sort'
          ? venueSortOptions.map((option) => (
              <PrimaryButton
                key={option.value}
                label={option.label}
                icon={sort === option.value ? 'check' : undefined}
                variant={sort === option.value ? 'primary' : 'secondary'}
                onPress={() => {
                  router.setParams({ sortBy: option.value });
                  setPanel(null);
                }}
              />
            ))
          : null}
        {panel === 'more' ? (
          <>
            <PrimaryButton
              label="Sân ngoài hệ thống trong khu vực"
              icon="stadium"
              variant="secondary"
              onPress={() => setPanel('external')}
            />
            <PrimaryButton
              label="Đề xuất sân còn thiếu"
              icon="add"
              variant="secondary"
              onPress={suggest}
            />
            <PrimaryButton
              label="Sân đã lưu"
              icon="star"
              variant="secondary"
              onPress={() => {
                setPanel(null);
                if (!user)
                  router.push({ pathname: '/login', params: { redirect: '/player/saved-venues' } });
                else router.push('/player/saved-venues');
              }}
            />
            <PrimaryButton
              label="Tải lại danh sách"
              icon="refresh"
              variant="ghost"
              onPress={() => {
                setPanel(null);
                void remote.reload();
                favorites.reload();
              }}
            />
          </>
        ) : null}
        {panel === 'external' ? (
          areaAllowed ? (
            <ExternalVenueList
              area={area}
              keyword={query.keyword}
              sportType={query.sportType}
              onResults={setExternalItems}
              onSelect={chooseExternal}
            />
          ) : (
            <Copy>Phóng to bản đồ rồi tìm lại trong khu vực nhỏ hơn.</Copy>
          )
        ) : null}
        {panel === 'venue' && selected ? (
          <>
            <VenueSearchCard
              venue={selected}
              followed={favorites.values[selected.venueId]}
              saving={favorites.pending[selected.venueId]}
              onFavorite={() => void favorites.toggle(selected.venueId)}
              onBook={() => book(selected.venueId)}
            />
            {selected.description ? <Copy>{selected.description}</Copy> : null}
            <PrimaryButton
              label="Chỉ đường đến sân"
              icon="location"
              variant="secondary"
              onPress={() =>
                void Linking.openURL(
                  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selected.latitude != null && selected.longitude != null ? `${selected.latitude},${selected.longitude}` : selected.address)}`,
                )
              }
            />
            {selected.phone ? (
              <PrimaryButton
                label={`Gọi sân ${selected.phone}`}
                icon="phone"
                variant="secondary"
                onPress={() =>
                  void Linking.openURL(`tel:${selected.phone!.replace(/[^+\d]/g, '')}`)
                }
              />
            ) : null}
          </>
        ) : null}
        {panel === 'external-preview' && selectedExternal ? (
          <>
            <ExternalVenueCard venue={selectedExternal}>
              <ExternalVenueDemandPanel venue={selectedExternal} />
            </ExternalVenueCard>
            <PrimaryButton
              label="Xem hồ sơ sân"
              variant="ghost"
              onPress={() => {
                const id = selectedExternal.externalVenueId;
                setPanel(null);
                setSelectedExternal(null);
                router.push({ pathname: '/player/claim/[id]', params: { id } });
              }}
            />
          </>
        ) : null}
      </ModalPanel>
      {suggesting ? (
        <VenueSuggestionForm visible onClose={() => setSuggesting(false)} reference={reference} />
      ) : null}
    </Screen>
  );
}
function Tool({
  label,
  icon,
  active,
  disabled,
  onPress,
}: {
  label: string;
  icon: AppIconName;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.tool,
        active && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
      ]}
    >
      <AppIcon name={icon} size={18} color={active ? colors.primary : colors.textMuted} />
      <Text style={[styles.toolText, active && { color: colors.primary }]}>{label}</Text>
    </Pressable>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    more: { width: 38, height: 44, alignItems: 'center', justifyContent: 'center' },
    searchCard: { padding: 12, gap: 12 },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingLeft: 12,
      gap: 8,
    },
    input: {
      flex: 1,
      minWidth: 0,
      color: colors.text,
      fontFamily: fonts.regular,
      fontSize: 13,
      paddingVertical: 14,
    },
    searchButton: {
      width: 46,
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    toolbar: { flexDirection: 'row', gap: 8 },
    tool: {
      flex: 1,
      minHeight: 44,
      flexDirection: 'row',
      gap: 5,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 6,
      paddingVertical: 6,
    },
    toolText: { fontSize: 11, fontFamily: fonts.bold, color: colors.textMuted, flexShrink: 1 },
    activeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    scope: {
      flex: 1,
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 18,
      color: colors.textMuted,
    },
    reset: { minHeight: 44, justifyContent: 'center' },
    link: { color: colors.primary, fontFamily: fonts.bold, fontSize: 12 },
    results: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      flexWrap: 'wrap',
    },
    resultCount: { fontSize: 13, fontFamily: fonts.bold, color: colors.text },
    sort: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  });
