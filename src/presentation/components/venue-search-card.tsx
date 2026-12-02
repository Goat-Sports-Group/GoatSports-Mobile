import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Venue } from '@/application';
import { AppIcon } from './app-icon';
import { Card, PrimaryButton } from './ui';
import { sportOptions } from './feature-ui';
import { fonts, type ThemeColors, useThemedStyles, useTheme } from '../theme/theme';
import { formatCurrency } from '../utils/formatters';

export function VenueSearchCard({
  venue,
  selected,
  followed,
  saving,
  onFavorite,
  onSelect,
  onBook,
  homeStyle = false,
}: {
  venue: Venue;
  selected?: boolean;
  followed?: boolean;
  saving?: boolean;
  onFavorite: () => void;
  onSelect?: () => void;
  onBook: () => void;
  homeStyle?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [failedImage, setFailedImage] = useState('');
  const image = venue.imageUrls?.[0];
  const knownDistance = venue.distanceKm != null && Number.isFinite(venue.distanceKm);
  return (
    <Card style={[styles.card, selected ? { borderColor: colors.primary } : undefined]}>
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Xem nhanh ${venue.name}`}
          onPress={onSelect ?? onBook}
        >
          {image && failedImage !== image ? (
            <Image
              source={{ uri: image }}
              style={styles.image}
              onError={() => setFailedImage(image)}
            />
          ) : (
            <View style={[styles.image, styles.placeholder]}>
              <AppIcon name="stadium" color={colors.primary} size={40} />
            </View>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${followed ? 'Bỏ lưu' : 'Lưu'} ${venue.name}`}
          accessibilityState={{ selected: !!followed, busy: !!saving, disabled: !!saving }}
          disabled={saving}
          onPress={onFavorite}
          style={styles.favorite}
        >
          <MaterialIcons
            name={followed ? 'favorite' : 'favorite-border'}
            size={24}
            color={followed ? colors.danger : colors.text}
          />
        </Pressable>
        {knownDistance ? (
          <View style={styles.distance}>
            <AppIcon name="location" size={13} color={colors.primary} />
            <Text style={styles.distanceText}>
              {venue.distanceKm!.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.copy}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Thông tin ${venue.name}`}
          onPress={onSelect ?? onBook}
        >
          <Text style={styles.name}>{venue.name}</Text>
        </Pressable>
        <View style={styles.row}>
          <AppIcon name="star" size={16} color={colors.gold} />
          <Text style={styles.meta}>
            {venue.totalReviews > 0
              ? `${(venue.averageRating ?? 0).toFixed(1)} (${venue.totalReviews} đánh giá)`
              : 'Chưa có đánh giá'}
          </Text>
        </View>
        <View style={styles.row}>
          <AppIcon name="location" size={15} color={colors.textMuted} />
          <Text style={styles.meta} numberOfLines={2}>
            {(homeStyle
              ? [venue.city || venue.district || venue.address]
              : [venue.address, venue.district, venue.city]
            )
              .filter(Boolean)
              .filter((v, i, all) => all.indexOf(v) === i)
              .join(', ') || 'Chưa có địa chỉ'}
          </Text>
        </View>
        {!homeStyle && venue.openTime && venue.closeTime ? (
          <View style={styles.row}>
            <AppIcon name="clock" size={15} color={colors.textMuted} />
            <Text style={styles.meta}>
              {venue.openTime.slice(0, 5)}–{venue.closeTime.slice(0, 5)}
            </Text>
          </View>
        ) : null}
        <View style={styles.chips}>
          {(homeStyle ? [] : (venue.sportTypes ?? [])).map((sport) => (
            <Text key={sport} style={styles.chip}>
              {sportOptions.find((s) => s.value === sport)?.label ?? sport}
            </Text>
          ))}
          {venue.totalCourts != null ? (
            <Text style={styles.chip}>{venue.totalCourts} sân</Text>
          ) : null}
          {(venue.amenities ?? []).slice(0, 3).map((amenity) => (
            <Text key={amenity} style={styles.chip}>
              {amenity}
            </Text>
          ))}
          {homeStyle && !venue.amenities?.length ? (
            <Text style={styles.chip}>Không có dịch vụ</Text>
          ) : null}
        </View>
        <View style={styles.footer}>
          <View style={{ flex: 1 }}>
            <Text style={styles.price}>
              {venue.minPrice == null ? 'Liên hệ' : formatCurrency(venue.minPrice)}
            </Text>
            {venue.minPrice != null ? <Text style={styles.meta}>từ / giờ</Text> : null}
          </View>
          <PrimaryButton label="Đặt sân" onPress={onBook} />
        </View>
      </View>
    </Card>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: { padding: 0, overflow: 'hidden' },
    image: { width: '100%', height: 180, backgroundColor: colors.surfaceMuted },
    placeholder: { alignItems: 'center', justifyContent: 'center' },
    favorite: {
      position: 'absolute',
      top: 10,
      right: 10,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
    },
    distance: {
      position: 'absolute',
      bottom: 10,
      left: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.surface,
      padding: 7,
      borderRadius: 10,
    },
    distanceText: { color: colors.primary, fontFamily: fonts.bold, fontSize: 12 },
    copy: { padding: 16, gap: 9 },
    name: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 24 },
    row: { flexDirection: 'row', gap: 6, alignItems: 'center' },
    meta: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 18,
      flexShrink: 1,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: {
      color: colors.textMuted,
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 8,
      fontFamily: fonts.semibold,
      fontSize: 11,
    },
    footer: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 12,
    },
    price: { color: colors.primary, fontFamily: fonts.extrabold, fontSize: 18 },
  });
