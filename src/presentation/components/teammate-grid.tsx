import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from './app-icon';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';

const gap = 8;

export function TeammateGrid({
  people,
  selected,
  limit,
  onChange,
}: {
  people: { id: string; name: string }[];
  selected: string[];
  limit: number;
  onChange: (ids: string[]) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [width, setWidth] = useState(0);
  const columns = width >= 480 ? 3 : 2;
  const itemWidth = width ? Math.floor((width - gap * (columns - 1)) / columns) : '48%';

  return (
    <View style={styles.grid} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {people.map((person) => {
        const isSelected = selected.includes(person.id);
        const disabled = !isSelected && selected.length >= limit;
        return (
          <Pressable
            key={person.id}
            accessibilityRole="button"
            accessibilityLabel={person.name}
            accessibilityHint={isSelected ? 'Bỏ chọn đồng đội' : 'Chọn làm đồng đội'}
            accessibilityState={{ selected: isSelected, disabled }}
            disabled={disabled}
            onPress={() =>
              onChange(
                isSelected ? selected.filter((id) => id !== person.id) : [...selected, person.id],
              )
            }
            style={({ pressed }) => [
              styles.person,
              { width: itemWidth },
              isSelected && styles.selected,
              disabled && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <Text numberOfLines={2} style={[styles.name, isSelected && styles.selectedName]}>
              {person.name}
            </Text>
            <AppIcon
              name={isSelected ? 'check' : 'add'}
              size={18}
              color={isSelected ? colors.primary : colors.textMuted}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap },
    person: {
      minHeight: 56,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      padding: 8,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.surface,
    },
    selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    name: {
      flex: 1,
      fontFamily: fonts.semibold,
      fontSize: 12,
      lineHeight: 18,
      color: colors.text,
    },
    selectedName: { color: colors.primary },
    disabled: { opacity: 0.45 },
    pressed: { opacity: 0.75 },
  });
