import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ModalPanel } from './modal-panel';
import { FormField, PrimaryButton } from './ui';
import { AppIcon } from './app-icon';
import { today } from './feature-ui';
import { formatDate } from '../utils/formatters';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';

const dateValue = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function MatchScheduleFields({
  date,
  start,
  end,
  onDate,
  onStart,
  onEnd,
}: {
  date: string;
  start: string;
  end: string;
  onDate: (value: string) => void;
  onStart: (value: string) => void;
  onEnd: (value: string) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [panel, setPanel] = useState<'date' | 'start' | 'end' | null>(null);
  const [month, setMonth] = useState(() => new Date(`${date}T00:00:00`));
  const [hour, setHour] = useState('18');
  const [minute, setMinute] = useState('00');
  const openTime = (key: 'start' | 'end') => {
    const [h, m] = (key === 'start' ? start : end).split(':');
    setHour(h);
    setMinute(m);
    setPanel(key);
  };
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: offset + count }, (_, i) =>
    i < offset ? null : new Date(month.getFullYear(), month.getMonth(), i - offset + 1),
  );
  const timeValid =
    /^\d{1,2}$/.test(hour) &&
    /^\d{1,2}$/.test(minute) &&
    +hour >= 0 &&
    +hour <= 23 &&
    +minute >= 0 &&
    +minute <= 59;
  const field = (label: string, value: string, onPress: () => void, calendar = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.field}
    >
      <AppIcon name={calendar ? 'calendar' : 'clock'} size={20} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
      <AppIcon name="chevronRight" size={18} color={colors.textMuted} />
    </Pressable>
  );
  return (
    <>
      {field(
        'Ngày chơi',
        formatDate(date),
        () => {
          setMonth(new Date(`${date}T00:00:00`));
          setPanel('date');
        },
        true,
      )}
      <View style={styles.row}>
        <View style={{ flex: 1 }}>{field('Rảnh từ', start, () => openTime('start'))}</View>
        <View style={{ flex: 1 }}>{field('Rảnh đến', end, () => openTime('end'))}</View>
      </View>
      <ModalPanel visible={panel === 'date'} title="Chọn ngày chơi" onClose={() => setPanel(null)}>
        <View style={styles.month}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tháng trước"
            disabled={dateValue(first).slice(0, 7) <= today().slice(0, 7)}
            onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            style={styles.arrow}
          >
            <AppIcon name="back" color={colors.primary} />
          </Pressable>
          <Text style={styles.value}>
            Tháng {month.getMonth() + 1}/{month.getFullYear()}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tháng sau"
            onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            style={styles.arrow}
          >
            <AppIcon name="chevronRight" color={colors.primary} />
          </Pressable>
        </View>
        <View style={styles.grid}>
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => (
            <View key={day} style={styles.day}>
              <Text style={styles.label}>{day}</Text>
            </View>
          ))}
          {cells.map((day, i) => {
            const value = day ? dateValue(day) : '';
            const disabled = !day || value < today();
            return (
              <Pressable
                key={i}
                accessibilityRole={day ? 'button' : undefined}
                accessibilityLabel={day ? `Chọn ngày ${formatDate(value)}` : undefined}
                accessibilityState={{ selected: value === date, disabled }}
                disabled={disabled}
                onPress={() => {
                  onDate(value);
                  setPanel(null);
                }}
                style={[styles.day, value === date && { backgroundColor: colors.primarySoft }]}
              >
                <Text
                  style={[
                    styles.value,
                    disabled && { opacity: 0.3 },
                    value === date && { color: colors.primary },
                  ]}
                >
                  {day?.getDate() ?? ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ModalPanel>
      <ModalPanel
        visible={panel === 'start' || panel === 'end'}
        title={panel === 'start' ? 'Rảnh từ' : 'Rảnh đến'}
        onClose={() => setPanel(null)}
      >
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Giờ"
              value={hour}
              onChangeText={setHour}
              keyboardType="number-pad"
              maxLength={2}
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Phút"
              value={minute}
              onChangeText={setMinute}
              keyboardType="number-pad"
              maxLength={2}
            />
          </View>
        </View>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          {['06:00', '08:00', '18:00', '20:00'].map((time) => (
            <PrimaryButton
              key={time}
              label={time}
              variant="secondary"
              onPress={() => {
                const [h, m] = time.split(':');
                setHour(h);
                setMinute(m);
              }}
            />
          ))}
        </View>
        <PrimaryButton
          label="Dùng giờ này"
          disabled={!timeValid}
          onPress={() => {
            const time = `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
            if (panel === 'start') onStart(time);
            else onEnd(time);
            setPanel(null);
          }}
        />
      </ModalPanel>
    </>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 10 },
    field: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 12,
      minHeight: 66,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    label: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11, lineHeight: 18 },
    value: { color: colors.text, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 21 },
    month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    day: {
      width: '14.285714%',
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 8,
    },
  });
