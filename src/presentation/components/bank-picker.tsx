import { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Bank } from '@/application';
import { fonts, radius, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';
import { AppIcon } from './app-icon';
import { FormField } from './ui';

function searchText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

export function BankPicker({
  banks,
  value,
  onChange,
  disabled = false,
}: {
  banks: Bank[];
  value: string;
  onChange: (bin: string) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = banks.find((bank) => bank.bin === value);
  const filtered = useMemo(() => {
    const needle = searchText(query);
    return banks.filter((bank) =>
      searchText(`${bank.shortName} ${bank.name} ${bank.code} ${bank.bin}`).includes(needle),
    );
  }, [banks, query]);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        Ngân hàng <Text style={styles.required}>*</Text>
      </Text>
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel={`Ngân hàng: ${selected?.shortName || value || 'Chưa chọn'}`}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={() => {
          Keyboard.dismiss();
          if (!open) setQuery('');
          setOpen((current) => !current);
        }}
        style={[styles.trigger, open && styles.triggerOpen, disabled && styles.disabled]}
      >
        <AppIcon name="business" size={20} color={colors.primary} />
        <Text numberOfLines={1} style={[styles.value, !value && styles.placeholder]}>
          {selected?.shortName || value || 'Chọn ngân hàng'}
        </Text>
        <View style={{ transform: [{ rotate: open ? '270deg' : '90deg' }] }}>
          <AppIcon name="chevronRight" size={21} color={colors.textMuted} />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.dropdown}>
          <View style={styles.search}>
            <FormField
              label="Tìm ngân hàng"
              accessibilityLabel="Tìm ngân hàng"
              placeholder="Tên ngân hàng hoặc mã BIN"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              autoCapitalize="none"
              editable={!disabled}
              icon="search"
            />
          </View>
          <ScrollView
            style={styles.list}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            accessibilityLabel="Danh sách ngân hàng"
          >
            {filtered.length ? (
              filtered.map((bank) => (
                <Pressable
                  key={bank.bin}
                  accessibilityRole="radio"
                  accessibilityLabel={`${bank.shortName}, ${bank.name}, BIN ${bank.bin}`}
                  accessibilityState={{ checked: bank.bin === value, disabled }}
                  disabled={disabled}
                  onPress={() => {
                    onChange(bank.bin);
                    setOpen(false);
                    setQuery('');
                    Keyboard.dismiss();
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    bank.bin === value && styles.selected,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.optionCopy}>
                    <Text style={styles.bankName}>{bank.shortName}</Text>
                    <Text style={styles.bankDetail}>
                      {bank.name} · {bank.bin}
                    </Text>
                  </View>
                  {bank.bin === value ? (
                    <AppIcon name="check" size={21} color={colors.primary} />
                  ) : null}
                </Pressable>
              ))
            ) : (
              <Text style={styles.empty}>Không tìm thấy ngân hàng.</Text>
            )}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    field: { gap: 7 },
    label: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.text,
      textTransform: 'uppercase',
      letterSpacing: 0.35,
    },
    required: { color: colors.danger },
    trigger: {
      minHeight: 52,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: 14,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    triggerOpen: { borderColor: colors.primary },
    value: { flex: 1, color: colors.text, fontFamily: fonts.semibold, fontSize: 14 },
    placeholder: { color: colors.textMuted },
    disabled: { opacity: 0.55 },
    dropdown: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    search: { padding: 12 },
    list: { maxHeight: 220 },
    option: {
      minHeight: 58,
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 10,
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    optionCopy: { flex: 1, gap: 3 },
    bankName: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
    bankDetail: {
      fontFamily: fonts.regular,
      fontSize: 11,
      lineHeight: 17,
      color: colors.textMuted,
    },
    selected: { backgroundColor: colors.primarySoft },
    pressed: { opacity: 0.7 },
    empty: { padding: 14, fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  });
