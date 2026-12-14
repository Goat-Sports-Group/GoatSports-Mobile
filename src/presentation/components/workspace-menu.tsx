import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from './app-icon';
import { fonts, useTheme } from '../theme/theme';

export interface WorkspaceMenuItem {
  title: string;
  description: string;
  icon: AppIconName;
  onPress: () => void;
}
export function WorkspaceMenu({ title, items }: { title: string; items: WorkspaceMenuItem[] }) {
  const { colors } = useTheme();
  if (!items.length) return null;
  return (
    <View style={styles.group}>
      <Text style={[styles.heading, { color: colors.textMuted }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {items.map((item, index) => (
          <Pressable
            key={item.title}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={item.onPress}
            style={({ pressed }) => [
              styles.row,
              {
                opacity: pressed ? 0.65 : 1,
                borderTopWidth: index ? 1 : 0,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
              <AppIcon name={item.icon} color={colors.primary} size={22} />
            </View>
            <View style={styles.copy}>
              <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.description, { color: colors.textMuted }]}>
                {item.description}
              </Text>
            </View>
            <AppIcon name="chevronRight" color={colors.textMuted} size={20} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  group: { gap: 8 },
  heading: { fontFamily: fonts.bold, fontSize: 12 },
  card: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 72 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontFamily: fonts.bold, fontSize: 14 },
  description: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 17 },
});
