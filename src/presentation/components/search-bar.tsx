import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppIcon } from './app-icon';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../theme/theme';

export function SearchBar({
  value,
  onChangeText,
  onSubmit,
  onFilter,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  onFilter?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.row}>
      <View style={styles.searchWrap}>
        <AppIcon name="search" color={colors.textMuted} size={20} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          returnKeyType="search"
          placeholder="Tìm kiếm..."
          placeholderTextColor="#8D9A94"
          style={styles.input}
        />
      </View>
      {onFilter ? (
        <Pressable onPress={onFilter} style={styles.filterButton}>
          <AppIcon name="filter" color={colors.primary} size={21} />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 10 },
    searchWrap: {
      flex: 1,
      height: 50,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingHorizontal: 14,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    input: { flex: 1, height: 48, color: colors.text, fontFamily: fonts.semibold, fontSize: 13 },
    filterButton: {
      width: 50,
      height: 50,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#BDE8D3',
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
