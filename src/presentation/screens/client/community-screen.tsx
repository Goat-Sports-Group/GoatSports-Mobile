import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { Card, PageHeader, Screen } from '../../components/ui';
import { fonts, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';

const features: { key: string; title: string; description: string; icon: AppIconName }[] = [
  {
    key: 'clubs',
    title: 'Câu lạc bộ',
    description: 'CLB của tôi, lời mời và lịch hoạt động',
    icon: 'shield',
  },
  {
    key: 'friends',
    title: 'Kết nối bạn bè',
    description: 'Tìm người chơi, gửi và duyệt lời mời',
    icon: 'community',
  },
  { key: 'chat', title: 'Tin nhắn', description: 'Trò chuyện với bạn bè và nhóm', icon: 'chat' },
  {
    key: 'feed',
    title: 'Bảng tin',
    description: 'Chia sẻ bài viết, tìm người chơi cùng',
    icon: 'feed',
  },
  {
    key: 'tournaments',
    title: 'Giải đấu',
    description: 'Khám phá và đăng ký thi đấu',
    icon: 'trophy',
  },
  {
    key: 'matchmaking',
    title: 'Ghép trận AI',
    description: 'Tìm đối thủ theo trình độ và vị trí',
    icon: 'sports',
  },
];

export function CommunityScreen({ onFeature }: { onFeature: (key: string) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <Screen>
      <PageHeader title="Cộng đồng" subtitle="Kết nối, thi đấu và chia sẻ cùng GOAT Sports" />
      <View style={styles.grid}>
        {features.map((feature) => (
          <Pressable
            key={feature.key}
            accessibilityRole="button"
            accessibilityLabel={feature.title}
            onPress={() => onFeature(feature.key)}
            style={styles.cell}
          >
            <Card style={styles.card}>
              <View style={styles.icon}>
                <AppIcon name={feature.icon} color={colors.primary} size={27} />
              </View>
              <Text style={styles.title}>{feature.title}</Text>
              <Text style={styles.description}>{feature.description}</Text>
            </Card>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    cell: { width: '48%' },
    card: { minHeight: 170, gap: 9 },
    icon: {
      width: 50,
      height: 50,
      borderRadius: 17,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { color: colors.text, fontFamily: fonts.bold, fontSize: 13 },
    description: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      lineHeight: 16,
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
