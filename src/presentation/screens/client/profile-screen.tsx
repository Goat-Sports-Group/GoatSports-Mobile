import type { PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { isBackOfficeRole, isPlayer, isVenueOwner, workspaceHome } from '@/application';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { Avatar, Card, PageHeader, Screen } from '../../components/ui';
import { useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { fonts, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { userDisplayName, userRoleLabel } from '../../utils/formatters';

function MenuRow({
  icon,
  label,
  onPress,
  danger = false,
  loading = false,
}: {
  icon: AppIconName;
  label: string;
  onPress: () => void;
  danger?: boolean;
  loading?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const color = danger ? colors.danger : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
    >
      <View style={[styles.rowIcon, danger && styles.dangerIcon]}>
        {loading ? (
          <ActivityIndicator color={color} size="small" />
        ) : (
          <AppIcon name={icon} color={color} size={21} />
        )}
      </View>
      <Text style={[styles.menuLabel, danger && styles.dangerText]}>{label}</Text>
      {!danger ? <AppIcon name="chevronRight" color={colors.textMuted} size={20} /> : null}
    </Pressable>
  );
}

function MenuSection({
  title,
  children,
  testID,
}: PropsWithChildren<{ title: string; testID?: string }>) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.section} testID={testID}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Card style={styles.menuCard}>{children}</Card>
    </View>
  );
}

export function ProfileScreen({ onLoggedOut }: { onLoggedOut: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { session, users } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  if (!user) return null;
  return (
    <Screen>
      <PageHeader title="Tài khoản" />
      <Card style={styles.hero}>
        <Avatar uri={users.getAvatarUrl(user)} name={userDisplayName(user)} size={60} />
        <View style={styles.heroCopy}>
          <Text style={styles.name} numberOfLines={2}>
            {userDisplayName(user)}
          </Text>
          <Text style={styles.username} numberOfLines={1}>
            @{user.username}
          </Text>
          <Text style={styles.role}>{userRoleLabel(user.role?.name)}</Text>
        </View>
      </Card>
      <MenuSection title="Cài đặt" testID="account-settings">
        <MenuRow
          icon="person"
          label="Hồ sơ cá nhân"
          onPress={() => router.push({ pathname: '/player/settings', params: { tab: 'personal' } })}
        />
        <MenuRow
          icon="sports"
          label="Hồ sơ thể thao"
          onPress={() => router.push('/player/sports')}
        />
        <MenuRow
          icon="bank"
          label="Ngân hàng & hoàn tiền"
          onPress={() => router.push('/player/banking')}
        />
        <MenuRow
          icon="shield"
          label="Đăng nhập & bảo mật"
          onPress={() => router.push({ pathname: '/player/settings', params: { tab: 'security' } })}
        />
      </MenuSection>
      <MenuSection title="Hoạt động" testID="account-activity">
        <MenuRow
          icon="star"
          label="Sân đã lưu"
          onPress={() => router.push('/player/saved-venues')}
        />
      </MenuSection>
      {isPlayer(user.role?.name) ? (
        <MenuSection title="Dành cho chủ sân">
          <MenuRow
            icon="business"
            label="Đăng ký làm chủ sân"
            onPress={() => router.push('/player/owner-application')}
          />
        </MenuSection>
      ) : isVenueOwner(user.role?.name) ? (
        <MenuSection title="Quản lý">
          <MenuRow
            icon="business"
            label="Quản lý sân của tôi"
            onPress={() => router.push('/owner')}
          />
        </MenuSection>
      ) : isBackOfficeRole(user.role?.name) ? (
        <MenuSection title="Quản lý">
          <MenuRow
            icon="dashboard"
            label="Trang quản trị"
            onPress={() => router.push(workspaceHome(user))}
          />
        </MenuSection>
      ) : null}
      <MenuSection title="Hỗ trợ" testID="account-support">
        <MenuRow
          icon="help"
          label="Chính sách & hỗ trợ"
          onPress={() => router.push('/player/policy')}
        />
      </MenuSection>
      <Card style={styles.menuCard}>
        <MenuRow
          icon="logout"
          label="Đăng xuất"
          danger
          loading={busy}
          onPress={() =>
            void run(async () => {
              await session.logout();
              onLoggedOut();
            })
          }
        />
      </Card>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    hero: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    heroCopy: { flex: 1, minWidth: 0, gap: 3 },
    name: { color: colors.text, fontFamily: fonts.bold, fontSize: 17, lineHeight: 25 },
    username: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12 },
    role: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 11 },
    section: { gap: 8 },
    sectionTitle: {
      color: colors.textMuted,
      fontFamily: fonts.bold,
      fontSize: 11,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginLeft: 4,
    },
    menuCard: { padding: 0, borderRadius: 18, overflow: 'hidden' },
    menuRow: {
      minHeight: 60,
      paddingHorizontal: 14,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    rowIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    menuLabel: {
      flex: 1,
      minWidth: 0,
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 13,
      lineHeight: 20,
    },
    dangerIcon: { backgroundColor: colors.dangerSoft },
    dangerText: { color: colors.danger },
    pressed: { backgroundColor: colors.surfaceMuted },
  });
