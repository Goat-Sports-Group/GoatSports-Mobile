import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon, type AppIconName } from './app-icon';
import { fonts, useTheme } from '../theme/theme';

const tabs: {
  title: string;
  route: '/owner' | '/owner/courts' | '/owner/bookings' | '/owner/check-in' | '/owner/menu';
  icon: AppIconName;
}[] = [
  { title: 'Tổng quan', route: '/owner', icon: 'dashboard' },
  { title: 'Lịch sân', route: '/owner/courts', icon: 'calendar' },
  { title: 'Đơn sân', route: '/owner/bookings', icon: 'bookings' },
  { title: 'Check-in', route: '/owner/check-in', icon: 'verified' },
  { title: 'Quản lý', route: '/owner/menu', icon: 'more' },
];

export function OwnerNavigation({ children }: PropsWithChildren) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const router = useRouter();
  const active =
    path === '/owner'
      ? '/owner'
      : path.startsWith('/owner/bookings')
        ? '/owner/bookings'
        : path === '/owner/check-in'
          ? '/owner/check-in'
          : path === '/owner/schedule' || path === '/owner/courts'
            ? '/owner/courts'
            : '/owner/menu';
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>{children}</View>
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ]}
      >
        {tabs.map((tab) => {
          const selected = active === tab.route;
          const color = selected ? colors.primary : colors.textMuted;
          return (
            <Pressable
              key={tab.route}
              accessibilityRole="tab"
              accessibilityLabel={tab.title}
              accessibilityState={{ selected }}
              onPress={() => router.navigate(tab.route)}
              style={({ pressed }) => [
                styles.tab,
                {
                  backgroundColor: selected ? colors.primarySoft : 'transparent',
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <AppIcon name={tab.icon} size={22} color={color} />
              <Text numberOfLines={1} style={[styles.label, { color }]}>
                {tab.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  bar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 6, paddingHorizontal: 6, gap: 3 },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: { fontSize: 10, fontFamily: fonts.semibold },
});
