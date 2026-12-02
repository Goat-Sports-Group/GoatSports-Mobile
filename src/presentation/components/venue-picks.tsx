import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { loadHomeVenues, type SportType } from '@/application';
import { useApplication, useSession } from '../providers/application-provider';
import { fonts, useThemedStyles, type ThemeColors } from '../theme/theme';
import { EmptyState, FormField, PrimaryButton, SegmentedControl } from './ui';
import { Copy, Title, sportOptions } from './feature-ui';
import { HomeLocationPicker, type HomeLocation } from './home-location-picker';
import { RemoteState, useRemote } from './remote-data';
import { VenueSearchCard } from './venue-search-card';
import { useVenueFavorites } from './use-venue-favorites';

const homeSports = [
  'FOOTBALL',
  'BADMINTON',
  'PICKLEBALL',
  'TENNIS',
  'BASKETBALL',
  'VOLLEYBALL',
].map((value) => sportOptions.find((s) => s.value === value)!);
export function VenuePicks({ onVenue }: { onVenue: (id: string) => void }) {
  const { venues, operations } = useApplication();
  const { user } = useSession();
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  const [location, setLocation] = useState<HomeLocation | null>(null);
  const [sport, setSport] = useState<SportType | 'ALL'>('FOOTBALL');
  const [radius, setRadius] = useState(10);
  const [radiusDraft, setRadiusDraft] = useState('10');
  const [radiusError, setRadiusError] = useState('');
  const [mode, setMode] = useState('forYou');
  const canRecommend = !!user && !!location && sport !== 'ALL' && radius <= 100;
  const load = useCallback(
    () =>
      loadHomeVenues({
        location,
        sport: sport === 'ALL' ? null : sport,
        radius,
        personalized: canRecommend && mode === 'forYou',
        search: (query) => venues.search(query),
        recommend: () =>
          operations.workspace.recommendations(
            location!.latitude,
            location!.longitude,
            sport as SportType,
            radius,
          ),
      }),
    [location, sport, radius, canRecommend, mode, operations, venues],
  );
  const remote = useRemote(load);
  const favorites = useVenueFavorites(remote.data?.items.map((v) => v.venueId) ?? [], () =>
    router.push({ pathname: '/login', params: { redirect: '/player/home' } }),
  );
  const { reload } = remote;
  const refreshFavorites = favorites.reload;
  useFocusEffect(
    useCallback(() => {
      void reload();
      refreshFavorites();
    }, [reload, refreshFavorites]),
  );
  return (
    <View style={styles.section}>
      <Text style={styles.label}>CHỌN MÔN THỂ THAO</Text>
      <SegmentedControl
        value={sport}
        onChange={setSport}
        options={[...homeSports, { value: 'ALL', label: 'Tất cả môn' }]}
      />
      <Title>Sân đấu nổi bật gần bạn</Title>
      <Copy>
        {!location
          ? 'Đang hiển thị sân theo môn. Chọn vị trí để xem sân gần bạn.'
          : canRecommend && mode === 'forYou'
            ? 'Xếp theo thói quen đặt và xem sân của bạn, khoảng cách và đánh giá'
            : 'Các sân gần vị trí của bạn, xếp theo khoảng cách'}
      </Copy>
      <HomeLocationPicker value={location} onChange={setLocation} autoLocate />
      {location ? (
        <>
          <View style={styles.radiusRow}>
            <View style={{ flex: 1 }}>
              <FormField
                label="Bán kính (km)"
                keyboardType="decimal-pad"
                value={radiusDraft}
                onChangeText={setRadiusDraft}
                error={radiusError}
              />
            </View>
            <PrimaryButton
              label="Áp dụng"
              onPress={() => {
                const value = Number(radiusDraft.replace(',', '.'));
                if (!Number.isFinite(value) || value <= 0) {
                  setRadiusError('Bán kính phải lớn hơn 0 km.');
                  return;
                }
                setRadiusError('');
                setRadius(value);
              }}
            />
          </View>
          {user ? (
            <SegmentedControl
              value={canRecommend ? mode : 'nearest'}
              onChange={setMode}
              options={
                canRecommend
                  ? [
                      { value: 'forYou', label: 'Dành cho bạn' },
                      { value: 'nearest', label: 'Gần nhất' },
                    ]
                  : [{ value: 'nearest', label: 'Gần nhất' }]
              }
            />
          ) : null}
        </>
      ) : null}
      <RemoteState remote={remote}>
        {remote.data?.outsideRadius ? (
          <Copy>
            Chưa có sân trong {radius} km quanh vị trí này. Dưới đây là sân theo môn để bạn khám
            phá; đổi vị trí để tìm gần hơn.
          </Copy>
        ) : remote.data?.fallback ? (
          <Copy>Gợi ý tạm chưa sẵn sàng; hiển thị các sân gần nhất.</Copy>
        ) : null}
        {!remote.data?.items.length ? (
          <EmptyState
            title={
              location
                ? `Chưa tìm thấy sân trong ${radius} km`
                : 'Chưa tìm thấy sân cho môn đã chọn'
            }
            description="Hãy tăng bán kính hoặc chọn môn khác để xem thêm sân."
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cards}
            accessibilityLabel="Sân nổi bật gần bạn, cuộn ngang để xem thêm"
          >
            {remote.data.items.map((venue) => (
              <View key={venue.venueId} style={{ width: Math.min(320, width - 56), gap: 8 }}>
                <VenueSearchCard
                  venue={venue}
                  homeStyle
                  followed={favorites.values[venue.venueId]}
                  saving={favorites.pending[venue.venueId]}
                  onFavorite={() => void favorites.toggle(venue.venueId)}
                  onBook={() => onVenue(venue.venueId)}
                />
                {remote.data?.reasons[venue.venueId] ? (
                  <Text style={styles.reason}>✧ {remote.data.reasons[venue.venueId]}</Text>
                ) : null}
              </View>
            ))}
          </ScrollView>
        )}
      </RemoteState>
      <PrimaryButton
        label="Xem tất cả sân"
        variant="ghost"
        onPress={() =>
          router.push({
            pathname: '/player/venues',
            params: {
              ...(sport === 'ALL' ? {} : { sportType: sport }),
              ...(location
                ? {
                    latitude: String(location.latitude),
                    longitude: String(location.longitude),
                    radiusKm: String(radius),
                  }
                : {}),
            },
          })
        }
      />
    </View>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    section: { gap: 14 },
    label: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 13 },
    radiusRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
    cards: { gap: 14, paddingBottom: 6 },
    reason: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 19 },
  });
