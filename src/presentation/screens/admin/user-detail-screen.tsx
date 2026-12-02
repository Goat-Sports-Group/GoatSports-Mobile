import {
  getErrorMessage,
  isVerifiedStatus,
  isDeletingAccount,
  accountStatusLabel,
  type Role,
  type User,
} from '@/application';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { ModalPanel } from '../../components/modal-panel';
import {
  Avatar,
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  StatusBadge,
} from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import {
  formatDateTime,
  genderLabel,
  userDisplayName,
  userRoleLabel,
} from '../../utils/formatters';
import { ConfirmAction } from '../../components/remote-data';
import { useRouter } from 'expo-router';

function InfoRow({ icon, label, value }: { icon: AppIconName; label: string; value?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <AppIcon name={icon} color={colors.primary} size={19} />
      </View>
      <View style={styles.infoCopy}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value || 'Chưa cập nhật'}</Text>
      </View>
    </View>
  );
}

export function UserDetailScreen({ userId, onBack }: { userId: string; onBack: () => void }) {
  const styles = useStyles();

  const router = useRouter();
  const { users, roles: roleUseCases } = useApplication();
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [roleVisible, setRoleVisible] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [userResult, roleResult] = await Promise.all([
        users.getUserById(userId),
        roleUseCases.getRoles(0, 1000).catch(() => ({ result: [] })),
      ]);
      setUser(userResult);
      setRoles(roleResult.result);
      setSelectedRoleId(userResult.role?.roleId || '');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải thông tin người dùng.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [roleUseCases, showToast, userId, users]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  if (loading && !user)
    return (
      <Screen>
        <PageHeader title="Chi tiết người dùng" onBack={onBack} />
        <LoadingState />
      </Screen>
    );
  if (!user)
    return (
      <Screen>
        <PageHeader title="Chi tiết người dùng" onBack={onBack} />
        <EmptyState title="Không tìm thấy người dùng" icon="person" />
      </Screen>
    );

  const verified = isVerifiedStatus(user.status);

  const assignRole = async () => {
    if (isDeletingAccount(user.status)) return;
    setBusy(true);
    try {
      const updated = await users.assignRole(user.userId, selectedRoleId);
      setUser((current) => (current ? { ...current, role: updated.role } : updated));
      setRoleVisible(false);
      showToast('Phân vai trò thành công.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể phân vai trò.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    if (isDeletingAccount(user.status)) return;
    setBusy(true);
    try {
      await users.updatePassword(user.userId, password, confirmPassword);
      setPasswordVisible(false);
      setPassword('');
      setConfirmPassword('');
      showToast('Đổi mật khẩu thành công.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Đổi mật khẩu thất bại.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleVerification = () => {
    Alert.alert(
      verified ? 'Hủy xác thực tài khoản' : 'Xác thực tài khoản',
      `Bạn có chắc muốn ${verified ? 'hủy xác thực' : 'xác thực'} tài khoản ${userDisplayName(user)}?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đồng ý',
          onPress: async () => {
            setBusy(true);
            try {
              await users.verifyUser(user.userId, !verified);
              setUser((current) =>
                current ? { ...current, status: verified ? 'INACTIVE' : 'ACTIVE' } : current,
              );
              showToast(`Đã ${verified ? 'hủy xác thực' : 'xác thực'} tài khoản.`, 'success');
            } catch (error) {
              showToast(getErrorMessage(error), 'error');
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <PageHeader title="Hồ sơ thành viên" subtitle={`ID: ${user.userId}`} onBack={onBack} />
      <Card style={styles.heroCard}>
        <View style={styles.avatarWrap}>
          <Avatar uri={users.getAvatarUrl(user)} name={userDisplayName(user)} size={84} />
        </View>
        <Text style={styles.heroName}>{userDisplayName(user)}</Text>
        <Text style={styles.heroUsername}>@{user.username}</Text>
        <View style={styles.heroBadges}>
          <StatusBadge label={userRoleLabel(user.role?.name)} tone="info" />
          <StatusBadge
            label={accountStatusLabel(user.status)}
            tone={verified ? 'success' : 'warning'}
          />
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>
      <Card>
        <InfoRow icon="mail" label="Email" value={user.email} />
        <View style={styles.divider} />
        <InfoRow icon="phone" label="Số điện thoại" value={user.phone} />
        <View style={styles.divider} />
        <InfoRow icon="person" label="Giới tính" value={genderLabel(user.gender)} />
        <View style={styles.divider} />
        <InfoRow icon="location" label="Quốc gia" value={user.country} />
      </Card>

      <Text style={styles.sectionTitle}>Thông tin hệ thống</Text>
      <Card>
        <InfoRow icon="shield" label="Vai trò" value={userRoleLabel(user.role?.name)} />
        <View style={styles.divider} />
        <InfoRow
          icon="lock"
          label="Nhà cung cấp đăng nhập"
          value={user.authProviders?.join(', ') || user.authProvider}
        />
        <View style={styles.divider} />
        <InfoRow icon="calendar" label="Ngày tạo" value={formatDateTime(user.createdAt)} />
        <View style={styles.divider} />
        <InfoRow icon="refresh" label="Cập nhật lần cuối" value={formatDateTime(user.updatedAt)} />
      </Card>

      {isDeletingAccount(user.status) ? (
        <Card>
          <Text style={styles.infoValue}>
            Tài khoản {user.status === 'DELETED' ? 'đã xóa' : 'đang chờ xóa'}: chỉ được xem thông
            tin.
          </Text>
        </Card>
      ) : (
        <View style={styles.actionGrid}>
          <ConfirmAction
            label={user.status === 'BLOCKED' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
            danger={user.status !== 'BLOCKED'}
            description={
              user.status === 'BLOCKED'
                ? 'Cho phép tài khoản hoạt động trở lại?'
                : 'Khóa tài khoản và thu hồi phiên đăng nhập của thành viên?'
            }
            disabled={busy}
            action={async () => {
              await users.changeStatus(
                user.userId,
                user.status === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED',
              );
              await load();
            }}
          />
          {user.role?.name === 'VENUE_OWNER' ? (
            <PrimaryButton
              label="Xem các cơ sở của chủ sân"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/platform-venues',
                  params: { ownerId: user.userId, ownerName: userDisplayName(user) },
                })
              }
            />
          ) : null}
          <View style={styles.actionCell}>
            <PrimaryButton
              label="Phân vai trò"
              icon="shield"
              variant="secondary"
              onPress={() => setRoleVisible(true)}
            />
          </View>
          <View style={styles.actionCell}>
            <PrimaryButton
              label="Đổi mật khẩu"
              icon="lockReset"
              variant="secondary"
              onPress={() => setPasswordVisible(true)}
            />
          </View>
          <View style={styles.actionCell}>
            <PrimaryButton
              label={verified ? 'Hủy xác thực' : 'Xác thực'}
              icon="verified"
              variant={verified ? 'danger' : 'primary'}
              onPress={toggleVerification}
              loading={busy}
            />
          </View>
        </View>
      )}

      <ModalPanel
        visible={roleVisible && !isDeletingAccount(user.status)}
        title="Phân vai trò"
        subtitle={`Tài khoản ${user.username}`}
        onClose={() => setRoleVisible(false)}
        footer={
          <PrimaryButton
            label="Xác nhận vai trò"
            onPress={assignRole}
            loading={busy}
            disabled={!selectedRoleId}
          />
        }
      >
        {roles.map((role) => {
          const selected = selectedRoleId === role.roleId;
          return (
            <Pressable
              key={role.roleId}
              onPress={() => setSelectedRoleId(role.roleId)}
              style={[styles.roleOption, selected && styles.roleOptionSelected]}
            >
              <View style={[styles.radio, selected && styles.radioSelected]}>
                {selected ? <View style={styles.radioDot} /> : null}
              </View>
              <View style={styles.infoCopy}>
                <Text style={styles.roleName}>{role.name}</Text>
                <Text style={styles.roleDescription}>{role.description || 'Không có mô tả'}</Text>
              </View>
              <StatusBadge
                label={role.active ? 'Kích hoạt' : 'Tạm khóa'}
                tone={role.active ? 'success' : 'warning'}
              />
            </Pressable>
          );
        })}
      </ModalPanel>

      <ModalPanel
        visible={passwordVisible && !isDeletingAccount(user.status)}
        title="Đổi mật khẩu"
        subtitle={`Thiết lập mật khẩu mới cho ${user.username}`}
        onClose={() => setPasswordVisible(false)}
        footer={<PrimaryButton label="Cập nhật mật khẩu" onPress={changePassword} loading={busy} />}
      >
        <FormField
          label="Mật khẩu mới"
          icon="lockReset"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          helper="Ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt."
        />
        <FormField
          label="Xác nhận mật khẩu"
          icon="lock"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />
      </ModalPanel>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    heroCard: {
      alignItems: 'center',
      paddingVertical: 24,
      backgroundColor: '#0B4F38',
      borderColor: '#176B50',
    },
    avatarWrap: { position: 'relative' },
    cameraButton: {
      position: 'absolute',
      right: -3,
      bottom: -2,
      width: 31,
      height: 31,
      borderRadius: 16,
      backgroundColor: colors.primary,
      borderWidth: 3,
      borderColor: '#0B4F38',
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroName: { color: colors.white, fontFamily: fonts.extrabold, fontSize: 21, marginTop: 12 },
    heroUsername: { color: '#BDE2D2', fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
    heroBadges: { flexDirection: 'row', gap: 7, marginTop: 12 },
    sectionTitle: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 16, marginTop: 2 },
    infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 5 },
    infoIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    infoCopy: { flex: 1, gap: 2 },
    infoLabel: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 10,
      textTransform: 'uppercase',
    },
    infoValue: { color: colors.text, fontFamily: fonts.bold, fontSize: 12, lineHeight: 18 },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 8, marginLeft: 50 },
    actionGrid: { gap: 10 },
    actionCell: { width: '100%' },
    fieldLabel: { color: colors.text, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.35 },
    roleOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      padding: 13,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    roleOptionSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    radio: {
      width: 21,
      height: 21,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioSelected: { borderColor: colors.primary },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
    roleName: { color: colors.text, fontFamily: fonts.bold, fontSize: 13 },
    roleDescription: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      lineHeight: 15,
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
