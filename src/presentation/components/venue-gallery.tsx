import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AppIcon } from './app-icon';
import { fonts, useTheme } from '../theme/theme';

function Photo({ uri, width, full = false }: { uri: string; width?: number; full?: boolean }) {
  const [failed, setFailed] = useState(false);
  const { colors } = useTheme();
  return failed ? (
    <View style={[styles.photo, { width, backgroundColor: colors.surfaceMuted }]}>
      <AppIcon name="stadium" color={colors.primary} size={44} />
    </View>
  ) : (
    <Image
      source={{ uri }}
      style={full ? styles.fullPhoto : [styles.photo, { width }]}
      resizeMode={full ? 'contain' : 'cover'}
      onError={() => setFailed(true)}
    />
  );
}
export function VenueGallery({
  images,
  name,
}: {
  images: string[] | null | undefined;
  name: string;
}) {
  const urls = [
    ...new Set(
      (images ?? [])
        .filter(Boolean)
        .map((v) => v.trim())
        .filter(Boolean),
    ),
  ];
  const { colors } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const [width, setWidth] = useState(Math.max(200, screenWidth - 36));
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const rail = useRef<ScrollView>(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    rail.current?.scrollTo({ x: index * width, animated: false });
  }, [width, index]);
  return (
    <View style={{ gap: 10 }}>
      <View
        style={[styles.hero, { backgroundColor: colors.surfaceMuted }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {urls.length ? (
          <ScrollView
            ref={rail}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) =>
              setIndex(
                Math.max(
                  0,
                  Math.min(urls.length - 1, Math.round(e.nativeEvent.contentOffset.x / width)),
                ),
              )
            }
          >
            {urls.map((uri, i) => (
              <Pressable
                key={uri}
                accessibilityRole="button"
                accessibilityLabel={`Xem ảnh ${i + 1} của ${name}`}
                onPress={() => {
                  setIndex(i);
                  setFull(true);
                }}
              >
                <Photo uri={uri} width={width} />
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.photo, { width }]}>
            <AppIcon name="stadium" color={colors.primary} size={44} />
            <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12 }}>
              Chưa có ảnh sân
            </Text>
          </View>
        )}
        {urls.length ? (
          <View pointerEvents="none" style={styles.count}>
            <MaterialIcons name="photo-library" size={15} color="white" />
            <Text style={styles.white}>
              {index + 1}/{urls.length}
            </Text>
          </View>
        ) : null}
      </View>
      {urls.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {urls.map((uri, i) => (
            <Pressable
              key={uri}
              accessibilityRole="button"
              accessibilityLabel={`Chọn ảnh ${i + 1}`}
              accessibilityState={{ selected: index === i }}
              onPress={() => setIndex(i)}
              style={{
                width: 64,
                height: 48,
                overflow: 'hidden',
                borderRadius: 9,
                borderWidth: 2,
                borderColor: index === i ? colors.primary : colors.border,
              }}
            >
              <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <Modal visible={full} animationType="fade" onRequestClose={() => setFull(false)}>
        <View
          style={[
            styles.viewer,
            { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 },
          ]}
        >
          <View style={styles.viewerRow}>
            <Text style={[styles.white, { flex: 1 }]}>
              {name} · {index + 1}/{urls.length}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng ảnh"
              onPress={() => setFull(false)}
              style={styles.icon}
            >
              <MaterialIcons name="close" size={26} color="white" />
            </Pressable>
          </View>
          {urls[index] ? <Photo key={urls[index]} uri={urls[index]} full /> : null}
          <View style={styles.viewerRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ảnh trước"
              accessibilityState={{ disabled: index === 0 }}
              disabled={index === 0}
              style={[styles.icon, { opacity: index === 0 ? 0.3 : 1 }]}
              onPress={() => setIndex((v) => v - 1)}
            >
              <MaterialIcons name="chevron-left" size={32} color="white" />
            </Pressable>
            <Text style={styles.white}>Ảnh sân</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ảnh tiếp"
              accessibilityState={{ disabled: index + 1 >= urls.length }}
              disabled={index + 1 >= urls.length}
              style={[styles.icon, { opacity: index + 1 >= urls.length ? 0.3 : 1 }]}
              onPress={() => setIndex((v) => v + 1)}
            >
              <MaterialIcons name="chevron-right" size={32} color="white" />
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  hero: { height: 220, overflow: 'hidden', borderRadius: 22 },
  photo: { height: 220, alignItems: 'center', justifyContent: 'center', gap: 12 },
  count: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    backgroundColor: 'rgba(7,19,31,.78)',
    borderRadius: 12,
    padding: 8,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  white: { color: '#fff', fontFamily: fonts.semibold, fontSize: 13 },
  viewer: { flex: 1, backgroundColor: '#07131F', paddingHorizontal: 18, gap: 16 },
  viewerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  fullPhoto: { flex: 1, width: '100%' },
});
