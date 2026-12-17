import {
  Gender,
  accountStatusLabel,
  getErrorMessage,
  isVerifiedStatus,
  passwordStrength,
  type CreateUserRequest,
  type User,
  type UserFilters,
} from '@/application';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../../components/app-icon';
import { ModalPanel } from '../../components/modal-panel';
import { SearchBar } from '../../components/search-bar';
import {
  Avatar,
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { formatDate, userDisplayName, userRoleLabel } from '../../utils/formatters';
import { today } from '../../components/feature-ui';
import { DateField } from '../../components/date-field';

const emptyNewUser: CreateUserRequest = {
  username: '',
  fullName: '',
  email: '',
  gender: Gender.MALE,
  password: '',
};

export function UsersScreen({ onUser }: { onUser: (userId: string) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();

  const { users: userUseCases, operations } = useApplication();
  const { showToast } = useToast();
  const [items, setItems] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<UserFilters>({});
  const [filterVisible, setFilterVisible] = useState(false);
  const [createVisible, setCreateVisible] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState<CreateUserRequest>(emptyNewUser);
  const [stats, setStats] = useState<{
    total: number;
    verified: number;
    unverified: number;
    blocked: number;
  } | null>(null);
  const [loadError, setLoadError] = useState('');
  const requestVersion = useRef(0);
  const pageSize = 10;

  const load = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setLoadError('');
    try {
      const response = await userUseCases.getUsers(page, pageSize, {
        ...filters,
        keyword: search,
      });
      if (version !== requestVersion.current) return;
      setItems(response.result);
      setTotal(response.meta?.total ?? response.result.length);
    } catch (error) {
      if (version === requestVersion.current)
        setLoadError(getErrorMessage(error, 'Không thể tải danh sách thành viên.'));
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [filters, page, search, userUseCases]);
  const loadStats = useCallback(async () => {
    try {
      const day = today();
      const counts = await operations.workspace.userStats(day, day);
      setStats({
        total: counts.total,
        verified: counts.byStatus.ACTIVE ?? 0,
        unverified: counts.byStatus.PENDING ?? 0,
        blocked: counts.byStatus.BLOCKED ?? 0,
      });
    } catch {
      setStats(null);
    }
  }, [operations]);
  useFocusEffect(
    useCallback(() => {
      void loadStats();
    }, [loadStats]),
  );

  useFocusEffect(
    useCallback(() => {
      requestVersion.current++;
      const timer = setTimeout(() => {
        void load();
      }, 300);
      return () => {
        clearTimeout(timer);
        requestVersion.current++;
      };
    }, [load]),
  );
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const strength = useMemo(() => passwordStrength(newUser.password), [newUser.password]);

  const submitCreate = async () => {
    setCreating(true);
    try {
      await userUseCases.createUser(newUser);
      showToast(`Tạo tài khoản ${newUser.username.trim()} thành công.`, 'success');
      setCreateVisible(false);
      setNewUser(emptyNewUser);
      setPage(0);
      await load();
      await loadStats();
    } catch (error) {
      showToast(getErrorMessage(error, 'Tạo tài khoản thất bại.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const updateNewUser = (key: keyof CreateUserRequest) => (value: string) =>
    setNewUser((current) => ({ ...current, [key]: value }));

  return (
    <Screen>
      <PageHeader
        title="Người dùng"
        subtitle={`${total} tài khoản trong hệ thống`}
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm người dùng"
            onPress={() => setCreateVisible(true)}
            style={styles.addButton}
          >
            <AppIcon name="add" color={colors.white} size={23} />
          </Pressable>
        }
      />

      <View style={styles.statsRow}>
        {[
          { label: 'Tổng', value: stats?.total ?? '—', color: colors.info },
          {
            label: 'Đã xác thực',
            value: stats?.verified ?? '—',
            color: colors.primary,
          },
          {
            label: 'Chưa xác thực',
            value: stats?.unverified ?? '—',
            color: colors.warning,
          },
          { label: 'Đã khóa', value: stats?.blocked ?? '—', color: colors.danger },
        ].map((stat) => (
          <Card key={stat.label} style={styles.statCard}>
            <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </Card>
        ))}
      </View>

      <SearchBar
        placeholder="Tên, email hoặc username"
        value={search}
        onChangeText={(value) => {
          setSearch(value);
          setPage(0);
        }}
        onSubmit={() => {
          setPage(0);
          void load();
        }}
        onFilter={() => setFilterVisible(true)}
      />

      {loading ? (
        <LoadingState />
      ) : loadError ? (
        <>
          <EmptyState title="Chưa tải được người dùng" description={loadError} />
          <PrimaryButton
            label="Thử lại danh sách"
            variant="secondary"
            onPress={() => void load()}
          />
        </>
      ) : items.length === 0 ? (
        <EmptyState
          title="Không tìm thấy người dùng"
          description="Thử thay đổi từ khóa hoặc bộ lọc."
          icon="users"
        />
      ) : (
        items.map((user) => {
          const verified = isVerifiedStatus(user.status);
          return (
            <Pressable key={user.userId} onPress={() => onUser(user.userId)}>
              <Card style={styles.userCard}>
                <Avatar
                  uri={userUseCases.getAvatarUrl(user)}
                  name={userDisplayName(user)}
                  size={50}
                />
                <View style={styles.userCopy}>
                  <Text style={styles.userName}>{userDisplayName(user)}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>
                  <View style={styles.badgeRow}>
                    <StatusBadge label={userRoleLabel(user.role?.name)} tone="info" />
                    <StatusBadge
                      label={accountStatusLabel(user.status)}
                      tone={verified ? 'success' : 'warning'}
                    />
                  </View>
                  <Text style={styles.createdAt}>Tham gia {formatDate(user.createdAt)}</Text>
                </View>
                <AppIcon name="chevronRight" color={colors.textMuted} size={21} />
              </Card>
            </Pressable>
          );
        })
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
        visible={filterVisible}
        title="Bộ lọc người dùng"
        subtitle="Lọc theo email, họ tên và khoảng ngày tạo"
        onClose={() => setFilterVisible(false)}
        footer={
          <View style={styles.footerButtons}>
            <View style={styles.flex}>
              <PrimaryButton
                label="Đặt lại"
                variant="secondary"
                onPress={() => {
                  setFilters({});
                  setSearch('');
                }}
              />
            </View>
            <View style={styles.flex}>
              <PrimaryButton
                label="Áp dụng"
                onPress={() => {
                  setPage(0);
                  setFilterVisible(false);
                  void load();
                }}
              />
            </View>
          </View>
        }
      >
        <SegmentedControl
          value={filters.status || ''}
          onChange={(status) => setFilters((current) => ({ ...current, status }))}
          options={[
            { value: '', label: 'Mọi trạng thái' },
            { value: 'ACTIVE', label: 'Đã xác thực' },
            { value: 'PENDING', label: 'Chưa xác thực' },
            { value: 'BLOCKED', label: 'Đã khóa' },
            { value: 'PENDING_DELETION', label: 'Chờ xóa' },
            { value: 'DELETED', label: 'Đã xóa' },
          ]}
        />
        <FormField
          label="Email"
          icon="mail"
          value={filters.email ?? ''}
          onChangeText={(email) => setFilters((current) => ({ ...current, email }))}
          placeholder="Tìm theo email"
          autoCapitalize="none"
        />
        <FormField
          label="Họ và tên"
          icon="person"
          value={filters.fullName ?? ''}
          onChangeText={(fullName) => setFilters((current) => ({ ...current, fullName }))}
          placeholder="Tìm theo họ tên"
        />
        <DateField
          label="Từ ngày"
          value={filters.fromDate ?? ''}
          max={filters.toDate || undefined}
          onChange={(fromDate) => {
            setFilters((current) => ({ ...current, fromDate }));
            setPage(0);
          }}
        />
        <DateField
          label="Đến ngày"
          value={filters.toDate ?? ''}
          min={filters.fromDate || undefined}
          onChange={(toDate) => {
            setFilters((current) => ({ ...current, toDate }));
            setPage(0);
          }}
        />
      </ModalPanel>

      <ModalPanel
        visible={createVisible}
        title="Tạo tài khoản"
        subtitle="Thêm người dùng mới vào hệ thống"
        onClose={() => setCreateVisible(false)}
        footer={<PrimaryButton label="Tạo tài khoản" onPress={submitCreate} loading={creating} />}
      >
        <FormField
          label="Tên đăng nhập"
          icon="person"
          value={newUser.username}
          onChangeText={updateNewUser('username')}
          placeholder="Tên đăng nhập"
          autoCapitalize="none"
        />
        <FormField
          label="Họ và tên"
          icon="person"
          value={newUser.fullName}
          onChangeText={updateNewUser('fullName')}
          placeholder="Họ tên đầy đủ"
        />
        <FormField
          label="Email"
          icon="mail"
          value={newUser.email}
          onChangeText={updateNewUser('email')}
          placeholder="example@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Text style={styles.fieldLabel}>GIỚI TÍNH</Text>
        <SegmentedControl
          value={newUser.gender as Gender}
          onChange={(gender) => setNewUser((current) => ({ ...current, gender }))}
          options={[
            { value: Gender.MALE, label: 'Nam' },
            { value: Gender.FEMALE, label: 'Nữ' },
            { value: Gender.OTHER, label: 'Khác' },
          ]}
        />
        <FormField
          label="Mật khẩu"
          icon="lock"
          value={newUser.password}
          onChangeText={updateNewUser('password')}
          placeholder="Mật khẩu mạnh"
          secureTextEntry
        />
        <View style={styles.strengthRow}>
          {[1, 2, 3, 4].map((step) => (
            <View
              key={step}
              style={[styles.strengthBar, strength >= step && styles.strengthActive]}
            />
          ))}
        </View>
      </ModalPanel>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    addButton: {
      width: 46,
      height: 46,
      borderRadius: 16,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    statCard: {
      flex: 1,
      flexBasis: '45%',
      padding: 11,
      minHeight: 86,
      justifyContent: 'center',
      gap: 4,
    },
    statValue: { fontFamily: fonts.extrabold, fontSize: 22 },
    statLabel: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 9,
      lineHeight: 13,
    },
    userCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: -6,
    },
    userCopy: { flex: 1, gap: 4 },
    userName: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
    userEmail: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
    },
    badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 2 },
    createdAt: { color: '#8A9791', fontFamily: fonts.regular, fontSize: 9 },
    pagination: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      marginTop: 4,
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
    footerButtons: { flexDirection: 'row', gap: 10 },
    fieldLabel: {
      color: colors.text,
      fontFamily: fonts.bold,
      fontSize: 12,
      letterSpacing: 0.35,
    },
    strengthRow: { flexDirection: 'row', gap: 6, marginTop: -7 },
    strengthBar: {
      flex: 1,
      height: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.border,
    },
    strengthActive: { backgroundColor: colors.primary },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
