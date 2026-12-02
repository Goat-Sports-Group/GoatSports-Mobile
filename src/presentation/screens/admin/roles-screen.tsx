import { router } from 'expo-router';
import { getErrorMessage, type Role } from '@/application';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../../components/app-icon';
import { ModalPanel } from '../../components/modal-panel';
import { SearchBar } from '../../components/search-bar';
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
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';

export function RolesScreen({ onRole }: { onRole: (roleId: string) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();

  const { roles: roleUseCases } = useApplication();
  const { showToast } = useToast();
  const [items, setItems] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [createVisible, setCreateVisible] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const pageSize = 10;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [response, all] = await Promise.all([
        roleUseCases.getRoles(page, pageSize, search),
        roleUseCases.getRoles(0, 1000),
      ]);
      setItems(response.result);
      setTotal(response.meta?.total ?? response.result.length);
      setStats({
        total: all.result.length,
        active: all.result.filter((role) => role.active).length,
        inactive: all.result.filter((role) => !role.active).length,
      });
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải danh sách vai trò.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, roleUseCases, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const createRole = async () => {
    setCreating(true);
    try {
      await roleUseCases.createRole({ name, description });
      showToast('Tạo vai trò mới thành công.', 'success');
      setName('');
      setDescription('');
      setCreateVisible(false);
      await load();
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tạo vai trò.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Screen>
      <PageHeader
        title="Vai trò & quyền"
        subtitle={`${total} nhóm quyền trong hệ thống`}
        action={
          <Pressable onPress={() => setCreateVisible(true)} style={styles.addButton}>
            <AppIcon name="add" color={colors.white} size={23} />
          </Pressable>
        }
      />
      <PrimaryButton
        label="Quản lý quyền API"
        variant="secondary"
        onPress={() => router.push('/permissions')}
      />
      <View style={styles.statsRow}>
        {[
          { label: 'Tổng vai trò', value: stats.total, color: colors.info },
          { label: 'Kích hoạt', value: stats.active, color: colors.primary },
          { label: 'Tạm khóa', value: stats.inactive, color: colors.warning },
        ].map((stat) => (
          <Card key={stat.label} style={styles.statCard}>
            <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </Card>
        ))}
      </View>
      <SearchBar
        value={search}
        onChangeText={setSearch}
        onSubmit={() => {
          setPage(0);
          void load();
        }}
      />
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="Không tìm thấy vai trò" icon="shield" />
      ) : (
        items.map((role) => (
          <Pressable key={role.roleId} onPress={() => onRole(role.roleId)}>
            <Card style={styles.roleCard}>
              <View style={[styles.roleIcon, !role.active && styles.roleIconInactive]}>
                <AppIcon
                  name="shield"
                  color={role.active ? colors.primary : colors.warning}
                  size={24}
                />
              </View>
              <View style={styles.roleCopy}>
                <View style={styles.nameRow}>
                  <Text style={styles.roleName}>{role.name}</Text>
                  <StatusBadge
                    label={role.active ? 'Kích hoạt' : 'Tạm khóa'}
                    tone={role.active ? 'success' : 'warning'}
                  />
                </View>
                <Text style={styles.description} numberOfLines={2}>
                  {role.description || 'Không có mô tả'}
                </Text>
                <Text style={styles.permissionCount}>
                  {role.permissions?.length ?? 0} quyền được gán
                </Text>
              </View>
              <AppIcon name="chevronRight" color={colors.textMuted} size={21} />
            </Card>
          </Pressable>
        ))
      )}
      {!loading && totalPages > 1 ? (
        <View style={styles.pagination}>
          <Pressable
            disabled={page === 0}
            onPress={() => setPage((value) => Math.max(0, value - 1))}
            style={[styles.pageButton, page === 0 && styles.disabled]}
          >
            <AppIcon name="back" color={colors.primary} size={19} />
          </Pressable>
          <Text style={styles.pageText}>
            Trang {page + 1} / {totalPages}
          </Text>
          <Pressable
            disabled={page + 1 >= totalPages}
            onPress={() => setPage((value) => value + 1)}
            style={[styles.pageButton, page + 1 >= totalPages && styles.disabled]}
          >
            <AppIcon name="chevronRight" color={colors.primary} size={19} />
          </Pressable>
        </View>
      ) : null}

      <ModalPanel
        visible={createVisible}
        title="Tạo vai trò mới"
        subtitle="Tạo nhóm quyền để phân cho người dùng"
        onClose={() => setCreateVisible(false)}
        footer={<PrimaryButton label="Tạo vai trò" onPress={createRole} loading={creating} />}
      >
        <FormField
          label="Tên vai trò"
          icon="shield"
          value={name}
          onChangeText={setName}
          placeholder="Ví dụ: CONTENT_MANAGER"
          autoCapitalize="characters"
        />
        <FormField
          label="Mô tả"
          value={description}
          onChangeText={setDescription}
          placeholder="Mô tả trách nhiệm của vai trò"
          multiline
          numberOfLines={4}
        />
      </ModalPanel>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    addButton: {
      width: 46,
      height: 46,
      borderRadius: 16,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statsRow: { flexDirection: 'row', gap: 8 },
    statCard: {
      flex: 1,
      padding: 11,
      minHeight: 84,
      justifyContent: 'center',
      gap: 3,
    },
    statValue: { fontFamily: fonts.extrabold, fontSize: 22 },
    statLabel: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 9,
    },
    roleCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: -6,
    },
    roleIcon: {
      width: 48,
      height: 48,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    roleIconInactive: { backgroundColor: colors.warningSoft },
    roleCopy: { flex: 1, gap: 4 },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 7,
    },
    roleName: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 14 },
    description: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      lineHeight: 15,
    },
    permissionCount: {
      color: colors.primary,
      fontFamily: fonts.bold,
      fontSize: 10,
    },
    pagination: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
    },
    pageButton: {
      width: 40,
      height: 40,
      borderRadius: 13,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pageText: { color: colors.text, fontFamily: fonts.bold, fontSize: 12 },
    disabled: { opacity: 0.35 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
