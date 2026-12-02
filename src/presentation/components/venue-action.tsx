import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { fonts, useTheme } from '../theme/theme';

export function VenueAction({
  label,
  accessibilityLabel = label,
  icon,
  active,
  busy,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  icon: ComponentProps<typeof MaterialIcons>['name'];
  active?: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!busy, busy: !!busy, selected: !!active }}
      disabled={busy}
      onPress={onPress}
      style={[
        styles.action,
        {
          backgroundColor: active ? colors.primarySoft : colors.surface,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={colors.primary} size="small" />
      ) : (
        <MaterialIcons name={icon} color={active ? colors.primary : colors.text} size={22} />
      )}
      <Text style={[styles.label, { color: active ? colors.primary : colors.text }]}>{label}</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  action: {
    flex: 1,
    minWidth: 58,
    minHeight: 64,
    borderWidth: 1,
    borderRadius: 14,
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 10,
  },
  label: { fontFamily: fonts.semibold, fontSize: 10, textAlign: 'center' },
});
