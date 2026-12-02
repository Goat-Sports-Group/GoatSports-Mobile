import type { VenueMapMarker } from '@/application';
import { StyleSheet, Text, View } from 'react-native';
import { fonts, radius, useThemedStyles, type ThemeColors } from '../theme/theme';

export function VenueMap({ markers }: { markers: VenueMapMarker[] }) {
  const styles = useStyles();

  return (
    <View style={styles.fallback}>
      <Text style={styles.title}>Bản đồ sân khả dụng trên Android và iOS</Text>
      <Text style={styles.description}>
        {markers.length} vị trí đã được chuẩn bị cho ứng dụng Mobile.
      </Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    fallback: {
      minHeight: 150,
      borderRadius: radius.md,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
      gap: 7,
    },
    title: { color: colors.text, fontFamily: fonts.bold, fontSize: 12, textAlign: 'center' },
    description: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      lineHeight: 16,
      textAlign: 'center',
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
