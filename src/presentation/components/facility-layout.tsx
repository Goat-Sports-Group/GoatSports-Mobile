import type {
  VenueCourt,
  VenueFacilityLayout as Layout,
  VenueFacilityLayoutItem,
} from '@/application';
import { StyleSheet, Text, View, type DimensionValue } from 'react-native';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../theme/theme';

const percentX = (value: number): DimensionValue => `${Math.max(0, Math.min(100, value / 10))}%`;
const percentY = (value: number): DimensionValue => `${Math.max(0, Math.min(100, value / 7))}%`;

function itemColor(item: VenueFacilityLayoutItem): string {
  if (item.type === 'COURT') return '#168A62';
  if (item.type === 'PARKING') return '#64748B';
  if (item.type === 'WC' || item.type === 'LOCKER') return '#2563EB';
  if (item.type === 'CAFE') return '#B76A00';
  return '#7C3AED';
}

export function VenueFacilityLayout({
  layout,
  courts,
  largeLabels = false,
}: {
  layout: Layout;
  courts: VenueCourt[];
  largeLabels?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();

  const courtName = (item: VenueFacilityLayoutItem) =>
    courts.find((court) => court.venueCourtId === item.courtId)?.name || item.label;
  return (
    <View style={styles.viewport}>
      <View style={styles.canvas}>
        {layout.zones?.map((zone, index) => (
          <View
            key={zone.id}
            style={[
              styles.zone,
              {
                left: percentX(zone.x),
                top: percentY(zone.y),
                width: percentX(zone.width),
                height: percentY(zone.height),
                backgroundColor: index % 2 ? colors.infoSoft : colors.primarySoft,
              },
            ]}
          >
            <Text style={[styles.zoneLabel, largeLabels && { fontSize: 11 }]}>{zone.name}</Text>
          </View>
        ))}
        {layout.items.map((item) => (
          <View
            key={item.id}
            style={[
              styles.item,
              {
                left: percentX(item.x),
                top: percentY(item.y),
                width: percentX(item.width),
                height: percentY(item.height),
                backgroundColor: itemColor(item),
                transform: [{ rotate: `${item.rotation || 0}deg` }],
              },
            ]}
          >
            <Text numberOfLines={2} style={[styles.itemLabel, largeLabels && { fontSize: 11 }]}>
              {item.type === 'COURT' ? courtName(item) : item.label}
            </Text>
            {item.type === 'COURT' ? (
              <Text style={[styles.itemStatus, largeLabels && { fontSize: 9 }]}>
                {(() => {
                  const court = courts.find((c) => c.venueCourtId === item.courtId);
                  return !court?.active || court.availabilityStatus === 'INACTIVE'
                    ? 'Tạm ngưng'
                    : court.availabilityStatus === 'MAINTENANCE'
                      ? 'Bảo trì'
                      : 'Đang hoạt động';
                })()}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    viewport: {
      width: '100%',
      borderRadius: radius.lg,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceMuted,
    },
    canvas: {
      width: '100%',
      aspectRatio: 10 / 7,
      backgroundColor: colors.background,
      position: 'relative',
    },
    zone: {
      position: 'absolute',
      borderWidth: 1,
      borderColor: '#CBD5E1',
      borderStyle: 'dashed',
      padding: 4,
    },
    zoneLabel: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 8 },
    item: {
      position: 'absolute',
      minWidth: 34,
      minHeight: 28,
      borderRadius: 7,
      padding: 4,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.65)',
    },
    itemLabel: { color: colors.white, fontFamily: fonts.bold, fontSize: 7, textAlign: 'center' },
    itemStatus: { color: '#D1FAE5', fontFamily: fonts.regular, fontSize: 6, marginTop: 2 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
