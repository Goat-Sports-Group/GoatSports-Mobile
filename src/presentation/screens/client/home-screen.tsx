import { VenuePicks } from '../../components/venue-picks';
import { SignInPrompt } from '../../components/sign-in-prompt';
import { OpenPlayerCalls } from '../../components/open-player-calls';
import { PersonalAgenda } from '../../components/personal-agenda';
import { HomeCommunity } from '../../components/home-community';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../../components/app-icon';
import { Card, PageHeader, PrimaryButton, Screen } from '../../components/ui';
import { useSession } from '../../providers/application-provider';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { userDisplayName } from '../../utils/formatters';

export function ClientHomeScreen({
  onVenues,
  onVenue,
  onBookings,
  onNotifications,
}: {
  onVenues: () => void;
  onVenue: (id: string) => void;
  onBookings: () => void;
  onNotifications: () => void;
  onLoggedOut: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  const sessionState = useSession();
  const router = useRouter();

  return (
    <Screen>
      <PageHeader
        title={`Xin chào, ${sessionState.user ? userDisplayName(sessionState.user) : 'bạn'}!`}
        subtitle="Tìm sân và quản lý lịch chơi ngay trên điện thoại"
        action={
          <Pressable onPress={onNotifications} style={styles.iconButton}>
            <AppIcon name="notifications" color={colors.primary} />
          </Pressable>
        }
      />

      {!sessionState.user ? (
        <Card style={styles.hero}>
          <View style={styles.heroIcon}>
            <AppIcon name="sports" size={34} color={colors.white} />
          </View>
          <Text style={styles.heroTitle}>Sẵn sàng cho trận đấu tiếp theo?</Text>
          <Text style={styles.heroText}>
            Khám phá sân phù hợp, chọn khung giờ trống và đặt lịch nhanh chóng.
          </Text>
          <PrimaryButton label="Tìm sân ngay" onPress={onVenues} icon="search" />
        </Card>
      ) : null}

      <View style={styles.quickRow}>
        <Pressable onPress={onVenues} style={styles.quickItem}>
          <AppIcon name="stadium" color={colors.primary} />
          <Text style={styles.quickText}>Tìm sân</Text>
        </Pressable>
        <Pressable onPress={onBookings} style={styles.quickItem}>
          <AppIcon name="bookings" color={colors.primary} />
          <Text style={styles.quickText}>Đơn của tôi</Text>
        </Pressable>
        <Pressable onPress={onNotifications} style={styles.quickItem}>
          <AppIcon name="notifications" color={colors.primary} />
          <Text style={styles.quickText}>Thông báo</Text>
        </Pressable>
      </View>
      <View style={styles.quickRow}>
        {[
          { label: 'AI ghép trận', icon: 'sports' as const, path: '/player/matchmaking' as const },
          { label: 'Câu lạc bộ', icon: 'community' as const, path: '/player/clubs' as const },
          { label: 'Giải đấu', icon: 'trophy' as const, path: '/player/tournaments' as const },
        ].map((item) => (
          <Pressable
            key={item.path}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={() => router.push(item.path)}
            style={styles.quickItem}
          >
            <AppIcon name={item.icon} color={colors.primary} />
            <Text style={styles.quickText}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      {sessionState.user ? <PersonalAgenda key={`agenda-${sessionState.user.userId}`} /> : null}
      <VenuePicks key={`venues-${sessionState.user?.userId ?? 'guest'}`} onVenue={onVenue} />
      {sessionState.user ? (
        <>
          <OpenPlayerCalls key={`calls-${sessionState.user.userId}`} home />
          <HomeCommunity key={`community-${sessionState.user.userId}`} />
        </>
      ) : (
        <SignInPrompt />
      )}
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 15,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hero: { backgroundColor: '#0B4F38', borderColor: '#176B50', gap: 12 },
    heroIcon: {
      width: 58,
      height: 58,
      borderRadius: 20,
      backgroundColor: '#167B59',
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroTitle: { color: colors.white, fontFamily: fonts.extrabold, fontSize: 21, lineHeight: 28 },
    heroText: {
      color: '#CDEBDD',
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 19,
      marginBottom: 4,
    },
    quickRow: { flexDirection: 'row', gap: 9 },
    quickItem: {
      flex: 1,
      minHeight: 82,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
    },
    quickText: { color: colors.text, fontFamily: fonts.bold, fontSize: 10, textAlign: 'center' },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    sectionTitle: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 17 },
    link: { color: colors.primary, fontFamily: fonts.bold, fontSize: 12 },
    venueCard: { flexDirection: 'row', padding: 10, gap: 12 },
    venueImage: { width: 92, height: 82, borderRadius: 16, backgroundColor: colors.surfaceMuted },
    placeholder: { alignItems: 'center', justifyContent: 'center' },
    venueCopy: { flex: 1, justifyContent: 'center', gap: 6 },
    venueName: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
    meta: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 10 },
    venueFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    price: { color: colors.primaryDark, fontFamily: fonts.bold, fontSize: 11 },
    rating: { color: colors.gold, fontFamily: fonts.bold, fontSize: 11 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
