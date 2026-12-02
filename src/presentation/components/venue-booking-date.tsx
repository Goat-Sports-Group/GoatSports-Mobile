import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addVenueDays, venueBookingDates, venueLocalDate } from '@/application';
import { ModalPanel } from './modal-panel';
import { AppIcon } from './app-icon';
import { fonts, useTheme } from '../theme/theme';
import { formatDate } from '../utils/formatters';

export function VenueBookingDate({
  date,
  onChange,
}: {
  date: string;
  onChange: (date: string) => void;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(`${date}T12:00:00`));
  const today = venueLocalDate(),
    max = addVenueDays(today, 30);
  const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
  const offset = (first.getDay() + 6) % 7;
  const cells = Array.from(
    { length: offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() },
    (_, i) =>
      i < offset ? null : new Date(month.getFullYear(), month.getMonth(), i - offset + 1, 12),
  );
  const choose = (value: string) => {
    onChange(value);
    setOpen(false);
  };
  return (
    <>
      <View style={styles.row}>
        {venueBookingDates(date).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`Ngày ${formatDate(value)}`}
            accessibilityState={{ selected: date === value }}
            onPress={() => choose(value)}
            style={[
              styles.date,
              {
                borderColor: date === value ? colors.primary : colors.border,
                backgroundColor: date === value ? colors.primarySoft : colors.surface,
              },
            ]}
          >
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {value === today
                ? 'Hôm nay'
                : new Date(`${value}T12:00:00`).getDay() === 0
                  ? 'CN'
                  : `T${new Date(`${value}T12:00:00`).getDay() + 1}`}
            </Text>
            <Text style={[styles.text, { color: date === value ? colors.primary : colors.text }]}>
              {value.slice(8)}/{value.slice(5, 7)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Chọn ngày khác"
        onPress={() => {
          setMonth(new Date(`${date}T12:00:00`));
          setOpen(true);
        }}
        style={[styles.other, { borderColor: colors.border }]}
      >
        <AppIcon name="calendar" color={colors.primary} size={18} />
        <Text style={[styles.text, { color: colors.primary }]}>
          Chọn ngày khác · {formatDate(date)}
        </Text>
      </Pressable>
      <ModalPanel
        visible={open}
        title="Chọn ngày đặt sân"
        subtitle="Đặt sân trong 30 ngày tới"
        onClose={() => setOpen(false)}
      >
        <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center' }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tháng trước"
            disabled={venueLocalDate(first).slice(0, 7) <= today.slice(0, 7)}
            onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))}
            style={styles.arrow}
          >
            <AppIcon name="back" color={colors.primary} />
          </Pressable>
          <Text style={[styles.text, { color: colors.text }]}>
            Tháng {month.getMonth() + 1}/{month.getFullYear()}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tháng sau"
            disabled={venueLocalDate(first).slice(0, 7) >= max.slice(0, 7)}
            onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))}
            style={styles.arrow}
          >
            <AppIcon name="chevronRight" color={colors.primary} />
          </Pressable>
        </View>
        <View style={styles.grid}>
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
            <View key={d} style={styles.day}>
              <Text style={[styles.small, { color: colors.textMuted }]}>{d}</Text>
            </View>
          ))}
          {cells.map((day, i) => {
            const value = day ? venueLocalDate(day) : '';
            const disabled = !day || value < today || value > max;
            return (
              <Pressable
                key={i}
                accessibilityRole={day ? 'button' : undefined}
                accessibilityLabel={day ? `Chọn ngày ${formatDate(value)}` : undefined}
                accessibilityState={{ disabled, selected: value === date }}
                disabled={disabled}
                onPress={() => choose(value)}
                style={[
                  styles.day,
                  {
                    backgroundColor: value === date ? colors.primarySoft : 'transparent',
                    opacity: disabled ? 0.3 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.text, { color: value === date ? colors.primary : colors.text }]}
                >
                  {day?.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ModalPanel>
    </>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  date: {
    flex: 1,
    minHeight: 60,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 12,
  },
  text: { fontFamily: fonts.bold, fontSize: 12 },
  small: { fontFamily: fonts.regular, fontSize: 9 },
  other: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  day: {
    width: '14.285714%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  arrow: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
