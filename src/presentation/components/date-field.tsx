import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from './app-icon';
import { ModalPanel } from './modal-panel';
import { PrimaryButton } from './ui';
import { fonts, radius, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';
import {
  calendarDate,
  calendarDateAllowed,
  calendarDateLabel,
  calendarDays,
  calendarMonth,
  calendarPeriodAllowed,
} from '../utils/calendar-date';

export function DateField({
  label,
  value,
  onChange,
  min,
  max,
  clearable = true,
  disabled = false,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  clearable?: boolean;
  disabled?: boolean;
  error?: string;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'days' | 'months' | 'years'>('days');
  const [cursor, setCursor] = useState(() => calendarMonth(value, min, max));
  const year = cursor.getFullYear(),
    month = cursor.getMonth();
  const yearStart = Math.floor(year / 12) * 12;
  const today = calendarDate(new Date());
  const selected = calendarDateLabel(value);
  const select = (date: string) => {
    if (date && !calendarDateAllowed(date, min, max)) return;
    onChange(date);
    setOpen(false);
  };
  const step = (direction: number) => {
    setCursor(
      view === 'days'
        ? new Date(year, month + direction, 1, 12)
        : new Date(year + direction * (view === 'years' ? 12 : 1), month, 1, 12),
    );
  };
  const canStep = (direction: number) => {
    if (view === 'days')
      return calendarPeriodAllowed(
        calendarDate(new Date(year, month + direction, 1, 12)),
        calendarDate(new Date(year, month + direction + 1, 0, 12)),
        min,
        max,
      );
    const firstYear = view === 'years' ? yearStart + direction * 12 : year + direction;
    return (
      firstYear >= 1 &&
      firstYear < 9999 &&
      calendarPeriodAllowed(
        `${firstYear}-01-01`,
        `${firstYear + (view === 'years' ? 11 : 0)}-12-31`,
        min,
        max,
      )
    );
  };
  const navLabel = view === 'days' ? 'Tháng' : view === 'months' ? 'Năm' : 'Nhóm năm';
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, disabled && styles.disabled]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityValue={{ text: selected || 'Chưa chọn ngày' }}
          accessibilityState={{ disabled, expanded: open }}
          disabled={disabled}
          style={styles.trigger}
          onPress={() => {
            Keyboard.dismiss();
            setCursor(calendarMonth(value, min, max));
            setView('days');
            setOpen(true);
          }}
        >
          <AppIcon name="calendar" size={20} color={colors.primary} />
          <Text style={[styles.value, !selected && styles.placeholder]}>
            {selected || 'Chọn ngày'}
          </Text>
          <AppIcon name="chevronRight" size={18} color={colors.textMuted} />
        </Pressable>
        {clearable && value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Xóa ${label.toLowerCase()}`}
            disabled={disabled}
            onPress={() => onChange('')}
            style={styles.clear}
          >
            <AppIcon name="close" size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <ModalPanel
        visible={open}
        title={`Chọn ${label.toLowerCase()}`}
        subtitle={selected || 'Chạm một ngày trên lịch'}
        onClose={() => setOpen(false)}
        footer={
          <View style={styles.actions}>
            {clearable && value ? (
              <View style={styles.flex}>
                <PrimaryButton label="Xóa ngày" variant="secondary" onPress={() => select('')} />
              </View>
            ) : null}
            <View style={styles.flex}>
              <PrimaryButton
                label="Hôm nay"
                disabled={!calendarDateAllowed(today, min, max)}
                onPress={() => select(today)}
              />
            </View>
          </View>
        }
      >
        <View style={styles.heading}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${navLabel} trước`}
            disabled={!canStep(-1)}
            onPress={() => step(-1)}
            style={[styles.arrow, !canStep(-1) && styles.disabled]}
          >
            <AppIcon name="back" color={colors.primary} size={21} />
          </Pressable>
          <View style={styles.period}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chọn tháng"
              onPress={() => setView(view === 'months' ? 'days' : 'months')}
              style={styles.periodButton}
            >
              <Text style={styles.headingText}>Tháng {month + 1}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chọn năm"
              onPress={() => setView(view === 'years' ? 'days' : 'years')}
              style={styles.periodButton}
            >
              <Text style={styles.headingText}>
                {view === 'years' ? `${yearStart}–${yearStart + 11}` : year}
              </Text>
            </Pressable>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${navLabel} sau`}
            disabled={!canStep(1)}
            onPress={() => step(1)}
            style={[styles.arrow, !canStep(1) && styles.disabled]}
          >
            <AppIcon name="chevronRight" color={colors.primary} size={21} />
          </Pressable>
        </View>
        {view === 'days' ? (
          <>
            <View style={styles.grid}>
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => (
                <Text key={day} style={styles.weekday}>
                  {day}
                </Text>
              ))}
            </View>
            <View style={styles.grid}>
              {calendarDays(cursor).map((day) => {
                const inactive = !calendarDateAllowed(day.value, min, max),
                  active = day.value === value;
                return (
                  <Pressable
                    key={day.value}
                    accessibilityRole="button"
                    accessibilityLabel={`Chọn ngày ${calendarDateLabel(day.value)}`}
                    accessibilityState={{ disabled: inactive, selected: active }}
                    disabled={inactive}
                    onPress={() => select(day.value)}
                    style={styles.cell}
                  >
                    <View
                      style={[
                        styles.day,
                        day.value === today && styles.today,
                        active && styles.selected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          !day.inMonth && styles.placeholder,
                          inactive && styles.disabled,
                          active && { color: colors.onPrimary },
                        ]}
                      >
                        {day.day}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <View style={styles.grid}>
            {Array.from({ length: 12 }, (_, i) => {
              const candidateYear = view === 'years' ? yearStart + i : year;
              const start =
                view === 'years'
                  ? `${candidateYear}-01-01`
                  : calendarDate(new Date(year, i, 1, 12));
              const end =
                view === 'years'
                  ? `${candidateYear}-12-31`
                  : calendarDate(new Date(year, i + 1, 0, 12));
              const inactive = candidateYear < 1 || !calendarPeriodAllowed(start, end, min, max);
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={view === 'years' ? `Năm ${candidateYear}` : `Tháng ${i + 1}`}
                  accessibilityState={{ disabled: inactive }}
                  disabled={inactive}
                  style={[styles.option, inactive && styles.disabled]}
                  onPress={() => {
                    setCursor(new Date(candidateYear, view === 'months' ? i : month, 1, 12));
                    setView(view === 'years' ? 'months' : 'days');
                  }}
                >
                  <Text style={styles.headingText}>
                    {view === 'years' ? candidateYear : `Tháng ${i + 1}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ModalPanel>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: 7 },
    label: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 11,
      textTransform: 'uppercase',
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      minHeight: 52,
    },
    trigger: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      minHeight: 52,
    },
    value: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
    placeholder: { color: colors.textMuted },
    clear: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    error: { color: colors.danger, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18 },
    heading: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    period: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
    periodButton: {
      minHeight: 44,
      paddingHorizontal: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headingText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
    arrow: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    weekday: {
      width: '14.285714%',
      textAlign: 'center',
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 12,
      paddingVertical: 6,
    },
    cell: { width: '14.285714%', minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    day: {
      width: '94%',
      minHeight: 42,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    dayText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
    selected: { backgroundColor: colors.primary },
    today: { borderColor: colors.primary },
    disabled: { opacity: 0.35 },
    option: { width: '33.333333%', minHeight: 52, alignItems: 'center', justifyContent: 'center' },
    actions: { flexDirection: 'row', gap: 12 },
    flex: { flex: 1 },
  });
