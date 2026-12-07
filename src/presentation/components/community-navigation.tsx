import { type ReactNode } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from './app-icon';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';

const destinations = [
  { value: 'clubs', label: 'Câu lạc bộ', icon: 'shield', href: '/player/clubs' },
  { value: 'friends', label: 'Bạn bè', icon: 'users', href: '/player/friends' },
  { value: 'chat', label: 'Tin nhắn', icon: 'chat', href: '/player/chat' },
  { value: 'feed', label: 'Bảng tin', icon: 'feed', href: '/player/feed' },
] as const;

export function CommunityNavigation({ active }: { active: string }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={styles.navigation}>
      {destinations.map((item) => (
        <Pressable
          key={item.value}
          accessibilityRole="tab"
          accessibilityLabel={item.label}
          accessibilityState={{ selected: active === item.value }}
          onPress={() => router.navigate(item.href)}
          style={[styles.destination, active === item.value && styles.active]}
        >
          <AppIcon
            name={item.icon}
            size={21}
            color={active === item.value ? colors.primary : colors.textMuted}
          />
          <Text style={[styles.navigationLabel, active === item.value && styles.activeText]}>
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function CommunityTabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.tabs}>
      {options.map((item) => (
        <Pressable
          key={item.value}
          accessibilityRole="tab"
          accessibilityLabel={item.label}
          accessibilityState={{ selected: value === item.value }}
          onPress={() => onChange(item.value)}
          style={[
            styles.tab,
            options.length > 3 && styles.wrappedTab,
            value === item.value && styles.active,
          ]}
        >
          <Text style={[styles.tabLabel, value === item.value && styles.activeText]}>
            {item.label}
            {item.count != null ? ` (${item.count})` : ''}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function CommunityAction({
  label,
  icon,
  onPress,
  primary = false,
  danger = false,
  disabled = false,
}: {
  label: string;
  icon: AppIconName;
  onPress: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const color = danger ? colors.danger : primary ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        primary && styles.primary,
        danger && styles.danger,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <AppIcon name={icon} size={18} color={color} />
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function CommunityActions({ children }: { children: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return <View style={styles.actions}>{children}</View>;
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    navigation: {
      flexDirection: 'row',
      gap: 4,
      padding: 4,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    destination: {
      flex: 1,
      minWidth: 0,
      minHeight: 64,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      borderRadius: 12,
      paddingVertical: 8,
    },
    navigationLabel: {
      fontFamily: fonts.semibold,
      fontSize: 10,
      color: colors.textMuted,
      textAlign: 'center',
    },
    active: { backgroundColor: colors.primarySoft },
    activeText: { color: colors.primary, fontFamily: fonts.bold },
    tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tab: {
      flex: 1,
      minWidth: 0,
      minHeight: 44,
      paddingHorizontal: 8,
      paddingVertical: 10,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wrappedTab: { flexBasis: '30%', flexGrow: 1 },
    tabLabel: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      lineHeight: 18,
      color: colors.textMuted,
      textAlign: 'center',
    },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    action: {
      flexGrow: 1,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    actionLabel: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 19, flexShrink: 1 },
    primary: { backgroundColor: colors.primary, borderColor: colors.primary },
    danger: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerSoft },
    dimmed: { opacity: 0.5 },
  });
