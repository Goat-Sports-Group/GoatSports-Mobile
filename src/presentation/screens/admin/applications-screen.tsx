import { getErrorMessage, OwnerApplicationStatus, type OwnerApplication } from '@/application';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../../components/app-icon';
import { SearchBar } from '../../components/search-bar';
import {
  Card,
  EmptyState,
  LoadingState,
  PageHeader,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { applicationStatusLabel, businessTypeLabel, formatDate } from '../../utils/formatters';

type StatusFilter = 'ALL' | OwnerApplicationStatus;

export function ApplicationsScreen({
  onApplication,
}: {
  onApplication: (applicationId: string) => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  const { ownerApplications } = useApplication();
  const { showToast } = useToast();
  const [items, setItems] = useState<OwnerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 });
  const pageSize = 10;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [response, all] = await Promise.all([
        ownerApplications.getApplications(page, pageSize, { status, search }),
        ownerApplications.getApplications(0, 1000),
      ]);
      setItems(ownerApplications.sortPendingFirst(response.result));
      setTotal(response.meta?.total ?? response.result.length);
      setStats({
        pending: all.result.filter((item) => item.status === OwnerApplicationStatus.PENDING).length,
        approved: all.result.filter((item) => item.status === OwnerApplicationStatus.APPROVED)
          .length,
        rejected: all.result.filter((item) => item.status === OwnerApplicationStatus.REJECTED)
          .length,
      });
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải danh sách hồ sơ chủ sân.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [ownerApplications, page, search, showToast, status]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Screen>
      <PageHeader title="Hồ sơ chủ sân" subtitle="Xét duyệt đăng ký kinh doanh thể thao" />
      <View style={styles.statsRow}>
        {[
          {
            label: 'Chờ duyệt',
            value: stats.pending,
            tone: colors.warningSoft,
            color: colors.warning,
          },
          {
            label: 'Chấp nhận',
            value: stats.approved,
            tone: colors.primarySoft,
            color: colors.primary,
          },
          {
            label: 'Từ chối',
            value: stats.rejected,
            tone: colors.dangerSoft,
            color: colors.danger,
          },
        ].map((item) => (
          <Card key={item.label} style={[styles.statCard, { backgroundColor: item.tone }]}>
            <Text style={[styles.statValue, { color: item.color }]}>{item.value}</Text>
            <Text style={[styles.statLabel, { color: item.color }]}>{item.label}</Text>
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
      <SegmentedControl<StatusFilter>
        value={status}
        onChange={(value) => {
          setStatus(value);
          setPage(0);
        }}
        options={[
          { value: 'ALL', label: 'Tất cả' },
          { value: OwnerApplicationStatus.PENDING, label: 'Đang chờ' },
          { value: OwnerApplicationStatus.APPROVED, label: 'Đã duyệt' },
          { value: OwnerApplicationStatus.REJECTED, label: 'Từ chối' },
        ]}
      />

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          title="Không có hồ sơ phù hợp"
          description="Danh sách sẽ cập nhật khi có đơn đăng ký mới."
          icon="stadium"
        />
      ) : (
        items.map((application) => {
          const tone =
            application.status === OwnerApplicationStatus.PENDING
              ? 'warning'
              : application.status === OwnerApplicationStatus.APPROVED
                ? 'success'
                : 'danger';
          return (
            <Pressable
              key={application.ownerApplicationId}
              onPress={() => onApplication(application.ownerApplicationId)}
            >
              <Card style={styles.applicationCard}>
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.businessIcon,
                      tone === 'warning' && styles.businessIconWarning,
                      tone === 'danger' && styles.businessIconDanger,
                    ]}
                  >
                    <AppIcon
                      name="business"
                      color={
                        tone === 'warning'
                          ? colors.warning
                          : tone === 'danger'
                            ? colors.danger
                            : colors.primary
                      }
                      size={24}
                    />
                  </View>
                  <View style={styles.businessCopy}>
                    <Text style={styles.businessName}>{application.businessName}</Text>
                    <Text style={styles.ownerName}>
                      {application.fullName} · {businessTypeLabel(application.businessType)}
                    </Text>
                  </View>
                  <StatusBadge label={applicationStatusLabel(application.status)} tone={tone} />
                </View>
                <View style={styles.divider} />
                <View style={styles.metaRow}>
                  <AppIcon name="location" color={colors.textMuted} size={16} />
                  <Text style={styles.metaText} numberOfLines={2}>
                    {[
                      application.address?.address,
                      application.address?.ward,
                      application.address?.district,
                      application.address?.city,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <AppIcon name="calendar" color={colors.textMuted} size={16} />
                  <Text style={styles.metaText}>Gửi ngày {formatDate(application.createdAt)}</Text>
                </View>
                <View style={styles.openRow}>
                  <Text style={styles.openText}>Xem chi tiết hồ sơ</Text>
                  <AppIcon name="chevronRight" color={colors.primary} size={19} />
                </View>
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
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    statsRow: { flexDirection: 'row', gap: 8 },
    statCard: {
      flex: 1,
      minHeight: 83,
      padding: 11,
      justifyContent: 'center',
      gap: 3,
      borderColor: 'transparent',
    },
    statValue: { fontFamily: fonts.extrabold, fontSize: 22 },
    statLabel: { fontFamily: fonts.bold, fontSize: 9 },
    applicationCard: { gap: 11, marginBottom: -5 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
    businessIcon: {
      width: 46,
      height: 46,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    businessIconWarning: { backgroundColor: colors.warningSoft },
    businessIconDanger: { backgroundColor: colors.dangerSoft },
    businessCopy: { flex: 1, gap: 3 },
    businessName: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
    ownerName: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 10, lineHeight: 15 },
    divider: { height: 1, backgroundColor: colors.border },
    metaRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
    metaText: {
      flex: 1,
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      lineHeight: 16,
    },
    openRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
    openText: { color: colors.primary, fontFamily: fonts.bold, fontSize: 11 },
    pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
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
