import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from './app-icon';
import { ModalPanel } from './modal-panel';
import { PrimaryButton } from './ui';
import { fonts, radius, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';

export function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [hour, setHour] = useState(18);
  const [minute, setMinute] = useState(0);
  const pad = (part: number) => String(part).padStart(2, '0');
  const valid = /^([01]\d|2[0-3]):[0-5]\d/.test(value);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: valid ? value.slice(0, 5) : 'Chưa chọn giờ' }}
        style={styles.field}
        onPress={() => {
          Keyboard.dismiss();
          setHour(valid ? Number(value.slice(0, 2)) : 18);
          setMinute(valid ? Number(value.slice(3, 5)) : 0);
          setOpen(true);
        }}
      >
        <AppIcon name="clock" color={colors.primary} size={20} />
        <Text style={styles.value}>{valid ? value.slice(0, 5) : 'Chọn giờ'}</Text>
        <AppIcon name="chevronRight" color={colors.textMuted} size={18} />
      </Pressable>
      <ModalPanel
        visible={open}
        title={`Chọn ${label.toLowerCase()}`}
        subtitle={`${pad(hour)}:${pad(minute)}`}
        onClose={() => setOpen(false)}
        footer={
          <PrimaryButton
            label="Xác nhận giờ"
            onPress={() => {
              onChange(`${pad(hour)}:${pad(minute)}`);
              setOpen(false);
            }}
          />
        }
      >
        <View style={styles.columns}>
          {[
            { title: 'Giờ', count: 24, current: hour, set: setHour },
            { title: 'Phút', count: 60, current: minute, set: setMinute },
          ].map((column) => (
            <View key={column.title} style={styles.column}>
              <Text style={styles.label}>{column.title}</Text>
              <ScrollView
                nestedScrollEnabled
                style={styles.wheel}
                contentOffset={{ x: 0, y: column.current * 44 }}
                contentContainerStyle={styles.items}
              >
                {Array.from({ length: column.count }, (_, i) => (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityLabel={`${column.title} ${pad(i)}`}
                    accessibilityState={{ selected: i === column.current }}
                    onPress={() => column.set(i)}
                    style={[styles.item, i === column.current && styles.selected]}
                  >
                    <Text
                      style={[styles.number, i === column.current && { color: colors.onPrimary }]}
                    >
                      {pad(i)}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ))}
        </View>
      </ModalPanel>
    </View>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: 7 },
    label: {
      fontFamily: fonts.semibold,
      color: colors.text,
      fontSize: 11,
      textTransform: 'uppercase',
    },
    field: {
      minHeight: 52,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    value: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
    columns: { flexDirection: 'row', gap: 16 },
    column: { flex: 1, gap: 10 },
    wheel: { height: 220, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
    items: { paddingVertical: 88 },
    item: {
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.sm,
      marginHorizontal: 8,
    },
    selected: { backgroundColor: colors.primary },
    number: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
  });
