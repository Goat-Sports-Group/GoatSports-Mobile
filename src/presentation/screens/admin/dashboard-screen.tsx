import { getErrorMessage, OwnerApplicationStatus, type DashboardSnapshot } from '@/application';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { VenueMap } from '../../components/venue-map';
import {
  Avatar,
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  StatusBadge,
} from '../../components/ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import {
  applicationStatusLabel,
  formatDate,
  userDisplayName,
  userRoleLabel,
} from '../../utils/formatters';

interface DashboardScreenProps {
  onUsers: () => void;
  onApplications: () => void;
  onRoles: () => void;
  onNotifications: () => void;
  onUser: (userId: string) => void;
  onApplication: (applicationId: string) => void;
  onLoggedOut: () => void;
}

export function DashboardScreen(props: DashboardScreenProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  const { dashboard, notifications, session, users } = useApplication();
  const { user } = useSession();
  const { showToast } = useToast();
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, unreadCount] = await Promise.all([
        dashboard.execute(),
        notifications.getUnreadCount().catch(() => 0),
      ]);
      setSnapshot(data);
      setUnread(unreadCount);
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải dữ liệu tổng quan.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [dashboard, notifications, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void notifications
        .getUnreadCount()
        .then((count) => {
          if (active) setUnread(count);
        })
        .catch(() => undefined);
    };
    const realtime = notifications.subscribe((_, replayed) => {
      if (!replayed) refresh();
    });
    const synced = notifications.onSync(refresh);
    return () => {
      active = false;
      realtime();
      synced();
    };
  }, [notifications]);

  const confirmLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn kết thúc phiên đăng nhập?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => {
          void session.logout().finally(props.onLoggedOut);
        },
      },
    ]);
  };

  if (loading && !snapshot)
    return (
      <Screen>
        <PageHeader title="Tổng quan" />
        <LoadingState />
      </Screen>
    );

  const metrics: {
    title: string;
    value: number;
    icon: AppIconName;
    tone: string;
    iconColor: string;
    trend?: { text: string; positive: boolean };
    onPress: () => void;
  }[] = [
    {
      title: 'Tổng người dùng',
      value: snapshot?.totalUsers ?? 0,
      icon: 'users',
      tone: colors.primarySoft,
      iconColor: colors.primary,
      trend: snapshot?.trends.totalUsers,
      onPress: props.onUsers,
    },
    {
      title: 'Đơn chờ duyệt',
      value: snapshot?.pendingApplications ?? 0,
      icon: 'warning',
      tone: colors.warningSoft,
      iconColor: colors.warning,
      trend: snapshot?.trends.pendingApplications,
      onPress: props.onApplications,
    },
    {
      title: 'Sân hoạt động',
      value: snapshot?.approvedApplications ?? 0,
      icon: 'stadium',
      tone: colors.infoSoft,
      iconColor: colors.info,
      trend: snapshot?.trends.approvedApplications,
      onPress: props.onApplications,
    },
    {
      title: 'Hồ sơ từ chối',
      value: snapshot?.rejectedApplications ?? 0,
      icon: 'close',
      tone: colors.dangerSoft,
      iconColor: colors.danger,
      trend: snapshot?.trends.rejectedApplications,
      onPress: props.onApplications,
    },
  ];

  const formattedDate = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  const adminName = user?.fullName || 'Quản trị viên GOAT Sports';
  const greetingName = adminName.split(' ').slice(-1)[0];
  const today = new Date();
  const calendarDays = Array.from(
    { length: new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate() },
    (_, index) => index + 1,
  );
  const calendarOffset = new Date(today.getFullYear(), today.getMonth(), 1).getDay();
  const districtMaximum = Math.max(
    1,
    ...(snapshot?.districtBreakdown.map((district) => district.count) ?? [1]),
  );

  return (
    <Screen>
      <PageHeader
        title="Tổng quan"
        action={
          <Pressable onPress={props.onNotifications} style={styles.notificationButton}>
            <AppIcon name="notifications" color={colors.primary} size={23} />
            {unread > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{unread > 99 ? '99+' : unread}</Text>
              </View>
            ) : null}
          </Pressable>
        }
      />

      <PrimaryButton
        label="Cơ sở trên nền tảng"
        variant="secondary"
        onPress={() => router.push('/platform-venues')}
      />
      <PrimaryButton
        label="Kiểm duyệt đánh giá"
        variant="secondary"
        onPress={() => router.push('/platform-reviews')}
      />
      <PrimaryButton
        label="Báo cáo & khiếu nại"
        variant="secondary"
        onPress={() => router.push('/moderation')}
      />
      <PrimaryButton
        label="Hộp thư hỗ trợ"
        variant="secondary"
        onPress={() => router.push('/messages')}
      />
      <Card style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroDate}>{formattedDate}</Text>
            <Text style={styles.heroTitle}>Xin chào, {greetingName}! ⚽</Text>
            <Text style={styles.heroDescription}>
              Trung tâm điều hành GOAT Sports Admin. Theo dõi người dùng và hồ sơ chủ sân ngay trên
              điện thoại.
            </Text>
          </View>
          <Pressable onPress={confirmLogout} hitSlop={8} style={styles.logoutButton}>
            <AppIcon name="logout" color={colors.danger} size={21} />
          </Pressable>
        </View>
        <View style={styles.adminRow}>
          <Avatar uri={user ? users.getAvatarUrl(user) : null} name={adminName} size={46} />
          <View style={styles.profileCopy}>
            <Text style={styles.profileName}>{adminName}</Text>
            <Text style={styles.profileMeta}>{user?.email}</Text>
          </View>
          <StatusBadge label={userRoleLabel(user?.role?.name)} tone="success" />
        </View>
      </Card>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Chỉ số hệ thống</Text>
        <Pressable onPress={() => void load()} style={styles.refreshRow}>
          <AppIcon name="refresh" color={colors.primary} size={17} />
          <Text style={styles.refreshText}>Làm mới</Text>
        </Pressable>
      </View>
      <View style={styles.metricGrid}>
        {metrics.map((metric) => (
          <Pressable key={metric.title} onPress={metric.onPress} style={styles.metricPressable}>
            <Card style={styles.metricCard}>
              <View style={[styles.metricIcon, { backgroundColor: metric.tone }]}>
                <AppIcon name={metric.icon} color={metric.iconColor} size={24} />
              </View>
              <Text style={styles.metricValue}>{metric.value}</Text>
              <Text style={styles.metricTitle}>{metric.title}</Text>
              {metric.trend ? (
                <Text
                  style={[styles.metricTrend, !metric.trend.positive && styles.metricTrendNegative]}
                >
                  {metric.trend.positive ? '↗' : '↘'} {metric.trend.text} trong 7 ngày
                </Text>
              ) : null}
            </Card>
          </Pressable>
        ))}
      </View>

      <View style={styles.operationsGrid}>
        <Card style={[styles.operationCard, styles.weatherCard]}>
          <Text style={styles.operationEyebrow}>THỜI TIẾT TP.HCM</Text>
          <Text style={styles.weatherTemperature}>{snapshot?.weather.temperature ?? 28}°</Text>
          <Text style={styles.weatherDescription}>
            {snapshot?.weather.description ?? 'Nhiều mây ☁️'}
          </Text>
        </Card>
        <Card style={[styles.operationCard, styles.approvalCard]}>
          <Text style={styles.operationEyebrow}>TỶ LỆ PHÊ DUYỆT</Text>
          <Text style={styles.approvalValue}>{snapshot?.approvalRate ?? 100}%</Text>
          <Text style={styles.approvalDescription}>Trên tổng số hồ sơ đã tiếp nhận</Text>
        </Card>
      </View>

      <Card>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.cardTitle}>Phân bố hồ sơ theo khu vực</Text>
            <Text style={styles.cardSubtitle}>
              {snapshot?.unlocatedVenueCount ?? 0} hồ sơ chưa có tọa độ chính xác
            </Text>
          </View>
          <AppIcon name="location" color={colors.primary} size={22} />
        </View>
        <View style={styles.districtList}>
          {snapshot?.districtBreakdown.slice(0, 6).map((district) => (
            <View key={district.name} style={styles.districtRow}>
              <Text style={styles.districtName}>{district.name}</Text>
              <View style={styles.districtTrack}>
                <View
                  style={[
                    styles.districtBar,
                    { width: `${Math.max(6, (district.count / districtMaximum) * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.districtCount}>{district.count}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.cardTitle}>Bản đồ hồ sơ chủ sân</Text>
            <Text style={styles.cardSubtitle}>
              Màu xanh: đã duyệt · vàng: chờ duyệt · đỏ: từ chối
            </Text>
          </View>
          <AppIcon name="stadium" color={colors.primary} size={22} />
        </View>
        <View style={styles.mapWrap}>
          <VenueMap markers={snapshot?.venueMarkers ?? []} />
        </View>
      </Card>

      <Card>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.cardTitle}>Lịch tháng {today.getMonth() + 1}</Text>
            <Text style={styles.cardSubtitle}>Theo dõi lịch vận hành trong tháng</Text>
          </View>
          <AppIcon name="calendar" color={colors.primary} size={22} />
        </View>
        <View style={styles.calendarGrid}>
          {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((label) => (
            <Text key={label} style={styles.weekday}>
              {label}
            </Text>
          ))}
          {Array.from({ length: calendarOffset }, (_, index) => (
            <View key={`empty-${index}`} style={styles.calendarCell} />
          ))}
          {calendarDays.map((day) => (
            <View
              key={day}
              style={[styles.calendarCell, day === today.getDate() && styles.todayCell]}
            >
              <Text style={[styles.calendarDay, day === today.getDate() && styles.todayText]}>
                {day}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {snapshot?.upcomingSurveys.length ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Hồ sơ chờ khảo sát</Text>
            <Pressable onPress={props.onApplications}>
              <Text style={styles.seeAll}>Xem tất cả</Text>
            </Pressable>
          </View>
          {snapshot.upcomingSurveys.map((item) => (
            <Pressable
              key={item.ownerApplicationId}
              onPress={() => props.onApplication(item.ownerApplicationId)}
            >
              <Card style={styles.listCard}>
                <View style={[styles.listSquare, styles.listSquareWarning]}>
                  <AppIcon name="calendar" color={colors.warning} size={21} />
                </View>
                <View style={styles.listCopy}>
                  <Text style={styles.listTitle}>{item.businessName}</Text>
                  <Text style={styles.listMeta}>
                    {item.address?.district || 'Chưa xác định'} · {formatDate(item.createdAt)}
                  </Text>
                </View>
                <StatusBadge label="Chờ duyệt" tone="warning" />
              </Card>
            </Pressable>
          ))}
        </>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Người dùng mới</Text>
        <Pressable onPress={props.onUsers}>
          <Text style={styles.seeAll}>Xem tất cả</Text>
        </Pressable>
      </View>
      {snapshot?.recentUsers.length ? (
        snapshot.recentUsers.map((item) => (
          <Pressable key={item.userId} onPress={() => props.onUser(item.userId)}>
            <Card style={styles.listCard}>
              <Avatar uri={users.getAvatarUrl(item)} name={userDisplayName(item)} size={44} />
              <View style={styles.listCopy}>
                <Text style={styles.listTitle}>{userDisplayName(item)}</Text>
                <Text style={styles.listMeta}>
                  {item.email} · {formatDate(item.createdAt)}
                </Text>
              </View>
              <AppIcon name="chevronRight" color={colors.textMuted} size={20} />
            </Card>
          </Pressable>
        ))
      ) : (
        <EmptyState title="Chưa có người dùng mới" />
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Hồ sơ gần đây</Text>
        <Pressable onPress={props.onApplications}>
          <Text style={styles.seeAll}>Xem tất cả</Text>
        </Pressable>
      </View>
      {snapshot?.recentApplications.length ? (
        snapshot.recentApplications.map((item) => (
          <Pressable
            key={item.ownerApplicationId}
            onPress={() => props.onApplication(item.ownerApplicationId)}
          >
            <Card style={styles.listCard}>
              <View
                style={[
                  styles.listSquare,
                  item.status === OwnerApplicationStatus.PENDING && styles.listSquareWarning,
                ]}
              >
                <AppIcon
                  name="business"
                  color={
                    item.status === OwnerApplicationStatus.PENDING ? colors.warning : colors.primary
                  }
                  size={21}
                />
              </View>
              <View style={styles.listCopy}>
                <Text style={styles.listTitle}>{item.businessName}</Text>
                <Text style={styles.listMeta}>
                  {item.fullName} · {formatDate(item.createdAt)}
                </Text>
              </View>
              <StatusBadge
                label={applicationStatusLabel(item.status)}
                tone={
                  item.status === OwnerApplicationStatus.PENDING
                    ? 'warning'
                    : item.status === OwnerApplicationStatus.APPROVED
                      ? 'success'
                      : 'danger'
                }
              />
            </Card>
          </Pressable>
        ))
      ) : (
        <EmptyState title="Chưa có hồ sơ gần đây" />
      )}

      <PrimaryButton
        label="Quản lý vai trò & quyền"
        onPress={props.onRoles}
        variant="secondary"
        icon="shield"
      />
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    notificationButton: {
      width: 46,
      height: 46,
      borderRadius: 16,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    unreadBadge: {
      position: 'absolute',
      right: 3,
      top: 3,
      minWidth: 17,
      height: 17,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: colors.surface,
    },
    unreadText: { color: colors.white, fontFamily: fonts.bold, fontSize: 8 },
    heroCard: { gap: 18, backgroundColor: '#064E3B', borderColor: '#065F46', overflow: 'hidden' },
    heroTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    heroCopy: { flex: 1, gap: 7 },
    heroDate: {
      color: '#D1FAE5',
      fontFamily: fonts.semibold,
      fontSize: 11,
      textTransform: 'capitalize',
    },
    heroTitle: { color: '#34D399', fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 31 },
    heroDescription: { color: '#ECFDF5', fontFamily: fonts.semibold, fontSize: 11, lineHeight: 18 },
    adminRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: 'rgba(255,255,255,0.14)',
    },
    profileCopy: { flex: 1, gap: 4 },
    profileName: { color: colors.white, fontFamily: fonts.bold, fontSize: 15 },
    profileMeta: { color: '#A7F3D0', fontFamily: fonts.regular, fontSize: 11 },
    logoutButton: {
      width: 39,
      height: 39,
      borderRadius: 13,
      backgroundColor: colors.dangerSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 3,
    },
    sectionTitle: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 17 },
    seeAll: { color: colors.primary, fontFamily: fonts.bold, fontSize: 11 },
    refreshRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    refreshText: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 11 },
    metricGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
    metricPressable: { width: '50%', padding: 5 },
    metricCard: { minHeight: 148, gap: 8 },
    metricIcon: {
      width: 43,
      height: 43,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    metricValue: {
      color: colors.primary,
      fontFamily: fonts.extrabold,
      fontSize: 28,
      lineHeight: 33,
    },
    metricTitle: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 11,
      lineHeight: 16,
    },
    metricTrend: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 8, lineHeight: 13 },
    metricTrendNegative: { color: colors.danger },
    operationsGrid: { flexDirection: 'row', gap: 10 },
    operationCard: { flex: 1, minHeight: 142, justifyContent: 'center', gap: 7 },
    weatherCard: { backgroundColor: colors.infoSoft, borderColor: colors.border },
    approvalCard: { backgroundColor: colors.primarySoft, borderColor: colors.border },
    operationEyebrow: {
      color: colors.textMuted,
      fontFamily: fonts.bold,
      fontSize: 8,
      letterSpacing: 0.5,
    },
    weatherTemperature: { color: colors.info, fontFamily: fonts.extrabold, fontSize: 34 },
    weatherDescription: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 10,
      lineHeight: 15,
    },
    approvalValue: { color: colors.primary, fontFamily: fonts.extrabold, fontSize: 34 },
    approvalDescription: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 9,
      lineHeight: 14,
    },
    cardTitle: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 14 },
    cardSubtitle: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 9,
      lineHeight: 14,
      marginTop: 3,
    },
    districtList: { gap: 10, marginTop: 15 },
    districtRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
    districtName: { width: 82, color: colors.text, fontFamily: fonts.semibold, fontSize: 9 },
    districtTrack: {
      flex: 1,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.surfaceMuted,
      overflow: 'hidden',
    },
    districtBar: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
    districtCount: {
      width: 22,
      textAlign: 'right',
      color: colors.primary,
      fontFamily: fonts.bold,
      fontSize: 10,
    },
    mapWrap: { marginTop: 14, borderRadius: radius.md, overflow: 'hidden' },
    calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 15 },
    weekday: {
      width: '14.285%',
      textAlign: 'center',
      color: colors.textMuted,
      fontFamily: fonts.bold,
      fontSize: 8,
      marginBottom: 7,
    },
    calendarCell: { width: '14.285%', height: 33, alignItems: 'center', justifyContent: 'center' },
    calendarDay: { color: colors.text, fontFamily: fonts.semibold, fontSize: 10 },
    todayCell: { backgroundColor: colors.primary, borderRadius: 11 },
    todayText: { color: colors.white, fontFamily: fonts.bold },
    listCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: -6 },
    listCopy: { flex: 1, gap: 4 },
    listTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 13 },
    listMeta: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 10, lineHeight: 15 },
    listSquare: {
      width: 44,
      height: 44,
      borderRadius: 15,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    listSquareWarning: { backgroundColor: colors.warningSoft },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
