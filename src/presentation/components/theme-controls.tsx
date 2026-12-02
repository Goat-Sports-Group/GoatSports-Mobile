import { Pressable, Text, View } from 'react-native';
import type { ThemePreference } from '@/application';
import { AppIcon } from './app-icon';
import { fonts, useTheme } from '../theme/theme';
const options: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Theo máy' },
  { value: 'light', label: 'Sáng' },
  { value: 'dark', label: 'Tối' },
];
export function ThemeToggle() {
  const { colors, preference, setPreference } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Đổi giao diện, hiện tại ${options.find((o) => o.value === preference)?.label}`}
      onPress={() =>
        setPreference(
          options[(options.findIndex((o) => o.value === preference) + 1) % options.length].value,
        )
      }
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 14,
        backgroundColor: colors.surfaceMuted,
      }}
    >
      <AppIcon
        name={preference === 'system' ? 'systemTheme' : preference === 'dark' ? 'moon' : 'sun'}
        color={colors.text}
        size={21}
      />
    </Pressable>
  );
}
export function ThemeSettings() {
  const { colors, preference, setPreference } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: colors.text, fontFamily: fonts.bold }}>Giao diện</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {options.map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: o.value === preference }}
            onPress={() => setPreference(o.value)}
            style={{
              padding: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: o.value === preference ? colors.primary : colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <Text style={{ color: colors.text }}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
