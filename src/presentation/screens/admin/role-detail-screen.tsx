import { getErrorMessage, type Permission, type Role } from '@/application';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../../components/app-icon';
import { ModalPanel } from '../../components/modal-panel';
import {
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
import { fonts, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';

export function RoleDetailScreen({
  roleId,
  onBack,
  onDeleted,
}: {
  roleId: string;
  onBack: () => void;
  onDeleted: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  const { roles: roleUseCases } = useApplication();
  const { showToast } = useToast();
  const [role, setRole] = useState<Role | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [roleResult, permissionResult] = await Promise.all([
        roleUseCases.getRoleById(roleId),
        roleUseCases.getPermissions(),
      ]);
      setRole(roleResult);
      setName(roleResult.name);
      setDescription(roleResult.description || '');
      setPermissions(permissionResult.result);
      setSelected(
        new Set(roleResult.permissions?.map((permission) => permission.permissionId) ?? []),
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải thông tin vai trò.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [roleId, roleUseCases, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);
  const groups = useMemo(() => {
    const map = new Map<string, Permission[]>();
    permissions.forEach((permission) => {
      const moduleName = permission.module || 'Khác';
      map.set(moduleName, [...(map.get(moduleName) ?? []), permission]);
    });
    return [...map.entries()].sort(([left], [right]) => left.localeCompare(right));
  }, [permissions]);

  if (loading && !role)
    return (
      <Screen>
        <PageHeader title="Chi tiết vai trò" onBack={onBack} />
        <LoadingState />
      </Screen>
    );
  if (!role)
    return (
      <Screen>
        <PageHeader title="Chi tiết vai trò" onBack={onBack} />
        <EmptyState title="Không tìm thấy vai trò" icon="shield" />
      </Screen>
    );

  const togglePermission = (permissionId: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(permissionId)) next.delete(permissionId);
      else next.add(permissionId);
      return next;
    });
  };

  const savePermissions = async () => {
    setBusy(true);
    try {
      const updated = await roleUseCases.updateRole(role, { permissionIds: [...selected] });
      setRole(updated);
      showToast('Đã cập nhật danh sách quyền hạn.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async () => {
    setBusy(true);
    try {
      const updated = await roleUseCases.updateRole(role, {
        name,
        description,
        permissionIds: [...selected],
      });
      setRole(updated);
      setEditVisible(false);
      showToast('Cập nhật vai trò thành công.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = () => {
    Alert.alert(
      role.active ? 'Ngưng kích hoạt' : 'Kích hoạt vai trò',
      `Xác nhận ${role.active ? 'ngưng kích hoạt' : 'kích hoạt'} vai trò ${role.name}?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đồng ý',
          onPress: async () => {
            setBusy(true);
            try {
              const updated = await roleUseCases.setRoleActive(role.roleId, !role.active);
              setRole((current) => (current ? { ...current, active: updated.active } : updated));
              showToast('Đã cập nhật trạng thái vai trò.', 'success');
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

  const deleteRole = () => {
    Alert.alert(
      'Xóa vai trò',
      `Bạn có chắc chắn muốn xóa vai trò "${role.name}"? Hành động này không thể hoàn tác.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await roleUseCases.deleteRole(role.roleId);
              showToast('Đã xóa vai trò.', 'success');
              onDeleted();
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
      <PageHeader title="Chi tiết vai trò" subtitle={`ID: ${role.roleId}`} onBack={onBack} />
      <Card style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <AppIcon name="shield" color={colors.white} size={31} />
        </View>
        <Text style={styles.heroTitle}>{role.name}</Text>
        <Text style={styles.heroDescription}>{role.description || 'Không có mô tả'}</Text>
        <StatusBadge
          label={role.active ? 'Đang kích hoạt' : 'Tạm khóa'}
          tone={role.active ? 'success' : 'warning'}
        />
      </Card>
      <View style={styles.actionRow}>
        <View style={styles.flex}>
          <PrimaryButton
            label="Sửa"
            icon="edit"
            variant="secondary"
            onPress={() => setEditVisible(true)}
          />
        </View>
        <View style={styles.flex}>
          <PrimaryButton
            label={role.active ? 'Tạm khóa' : 'Kích hoạt'}
            icon="shield"
            variant={role.active ? 'danger' : 'primary'}
            onPress={toggleActive}
            loading={busy}
          />
        </View>
      </View>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Danh sách quyền</Text>
          <Text style={styles.sectionSubtitle}>
            {selected.size} / {permissions.length} quyền đã chọn
          </Text>
        </View>
        <Pressable
          onPress={() =>
            setSelected(
              selected.size === permissions.length
                ? new Set()
                : new Set(permissions.map((permission) => permission.permissionId)),
            )
          }
        >
          <Text style={styles.selectAll}>
            {selected.size === permissions.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </Text>
        </Pressable>
      </View>
      {groups.length === 0 ? (
        <EmptyState title="Chưa có quyền hạn" />
      ) : (
        groups.map(([moduleName, modulePermissions]) => (
          <Card key={moduleName}>
            <View style={styles.groupHeader}>
              <View style={styles.moduleIcon}>
                <AppIcon name="shield" color={colors.primary} size={19} />
              </View>
              <Text style={styles.moduleName}>{moduleName}</Text>
              <Text style={styles.moduleCount}>
                {
                  modulePermissions.filter((permission) => selected.has(permission.permissionId))
                    .length
                }
                /{modulePermissions.length}
              </Text>
            </View>
            <View style={styles.groupDivider} />
            {modulePermissions.map((permission, index) => {
              const checked = selected.has(permission.permissionId);
              return (
                <Pressable
                  key={permission.permissionId}
                  onPress={() => togglePermission(permission.permissionId)}
                  style={[styles.permissionRow, index > 0 && styles.permissionDivider]}
                >
                  <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                    {checked ? <AppIcon name="check" color={colors.white} size={16} /> : null}
                  </View>
                  <View style={styles.permissionCopy}>
                    <Text style={styles.permissionName}>{permission.name}</Text>
                    <Text style={styles.permissionPath}>
                      {permission.method} · {permission.apiPath}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </Card>
        ))
      )}
      <PrimaryButton
        label="Lưu danh sách quyền"
        onPress={savePermissions}
        loading={busy}
        icon="check"
      />
      <PrimaryButton
        label="Xóa vai trò"
        onPress={deleteRole}
        disabled={busy}
        variant="ghost"
        icon="delete"
      />

      <ModalPanel
        visible={editVisible}
        title="Chỉnh sửa vai trò"
        subtitle={role.roleId}
        onClose={() => setEditVisible(false)}
        footer={<PrimaryButton label="Lưu thay đổi" onPress={saveEdit} loading={busy} />}
      >
        <FormField
          label="Tên vai trò"
          icon="shield"
          value={name}
          onChangeText={setName}
          autoCapitalize="characters"
        />
        <FormField
          label="Mô tả"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />
      </ModalPanel>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    heroCard: {
      alignItems: 'center',
      backgroundColor: '#0B4F38',
      borderColor: '#176B50',
      paddingVertical: 24,
    },
    heroIcon: {
      width: 61,
      height: 61,
      borderRadius: 21,
      backgroundColor: 'rgba(255,255,255,0.13)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroTitle: { color: colors.white, fontFamily: fonts.extrabold, fontSize: 21, marginTop: 11 },
    heroDescription: {
      color: '#BDE2D2',
      fontFamily: fonts.regular,
      fontSize: 11,
      lineHeight: 17,
      textAlign: 'center',
      marginVertical: 7,
    },
    actionRow: { flexDirection: 'row', gap: 10 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    sectionTitle: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 16 },
    sectionSubtitle: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      marginTop: 2,
    },
    selectAll: { color: colors.primary, fontFamily: fonts.bold, fontSize: 10 },
    groupHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 },
    moduleIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    moduleName: { flex: 1, color: colors.text, fontFamily: fonts.extrabold, fontSize: 13 },
    moduleCount: { color: colors.primary, fontFamily: fonts.bold, fontSize: 11 },
    groupDivider: { height: 1, backgroundColor: colors.border, marginVertical: 11 },
    permissionRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 8 },
    permissionDivider: { borderTopWidth: 1, borderTopColor: colors.border },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: '#C8D4CE',
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
    permissionCopy: { flex: 1, gap: 3 },
    permissionName: { color: colors.text, fontFamily: fonts.bold, fontSize: 12 },
    permissionPath: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 9,
      lineHeight: 14,
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
