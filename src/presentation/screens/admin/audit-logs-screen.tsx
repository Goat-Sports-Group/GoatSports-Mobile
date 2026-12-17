import {
  getErrorMessage,
  type AuditLog,
  type AuditLogFilters,
  type AuditLogOverview,
} from '@/application';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { DateField } from '../../components/date-field';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { auditActionLabel, formatDateTime, serviceLabel } from '../../utils/formatters';
import { AlertsPanel } from './system-screen';
import { useLocalSearchParams } from 'expo-router';

const emptyFilters: AuditLogFilters = {};

function statusTone(statusCode: number): 'success' | 'info' | 'warning' | 'danger' {
  if (statusCode >= 500) return 'danger';
  if (statusCode >= 400) return 'warning';
  if (statusCode >= 300) return 'info';
  return 'success';
}

export function AuditLogsScreen() {
  const params = useLocalSearchParams<{ alerts?: string }>();
  const [showAlerts, setShowAlerts] = useState(params.alerts === 'open');
  const { colors } = useTheme();
  const styles = useStyles();

  const { auditLogs } = useApplication();
  const { showToast } = useToast();
  const [items, setItems] = useState<AuditLog[]>([]);
  const [overview, setOverview] = useState<AuditLogOverview | null>(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<AuditLogFilters>(emptyFilters);
  const [draftFilters, setDraftFilters] = useState<AuditLogFilters>(emptyFilters);
  const [filterVisible, setFilterVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshingOverview, setRefreshingOverview] = useState(true);
  const pageSize = 10;

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const response = await auditLogs.getLogs(page, pageSize, filters);
      setItems(response.result ?? []);
      setTotal(response.meta?.total ?? response.result.length);
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải nhật ký hệ thống.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [auditLogs, filters, page, showToast]);

  const loadOverview = useCallback(async () => {
    setRefreshingOverview(true);
    try {
      setOverview(await auditLogs.getOverview());
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải thống kê nhật ký.'), 'error');
    } finally {
      setRefreshingOverview(false);
    }
  }, [auditLogs, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadLogs();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadLogs]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadOverview]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const maxTraffic = Math.max(
    1,
    ...(overview?.stats.trafficTrend.map((point) => point.value) ?? [1]),
  );
  const visibleTraffic = useMemo(
    () => overview?.stats.trafficTrend.filter((_, index) => index % 2 === 0) ?? [],
    [overview],
  );

  const applyFilters = () => {
    setPage(0);
    setFilters(draftFilters);
    setFilterVisible(false);
  };

  const resetFilters = () => {
    setPage(0);
    setDraftFilters(emptyFilters);
    setFilters(emptyFilters);
    setFilterVisible(false);
  };

  return (
    <Screen>
      <PageHeader
        title="Nhật ký hệ thống"
        subtitle={`${total} bản ghi phù hợp`}
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bộ lọc nhật ký"
            onPress={() => {
              setDraftFilters(filters);
              setFilterVisible(true);
            }}
            style={styles.filterButton}
          >
            <AppIcon name="filter" color={colors.primary} size={21} />
          </Pressable>
        }
      />

      <PrimaryButton
        label={showAlerts ? 'Ẩn cảnh báo đăng nhập' : 'Cảnh báo đăng nhập thất bại'}
        variant="secondary"
        onPress={() => setShowAlerts((v) => !v)}
      />
      {showAlerts ? <AlertsPanel /> : null}
      <View style={styles.statsGrid}>
        {[
          { label: 'Yêu cầu', value: overview?.stats.totalRequests ?? 0, color: colors.primary },
          {
            label: 'Tỷ lệ lỗi',
            value: `${(overview?.stats.errorRate ?? 0).toFixed(2)}%`,
            color: colors.danger,
          },
          { label: 'Nghiệp vụ', value: overview?.stats.activeActions ?? 0, color: colors.warning },
          { label: 'Người dùng', value: overview?.stats.activeUsers ?? 0, color: colors.info },
        ].map((stat) => (
          <Card key={stat.label} style={styles.statCard}>
            <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </Card>
        ))}
      </View>

      <Card>
        <View style={styles.cardHeading}>
          <View>
            <Text style={styles.cardTitle}>Lưu lượng hôm nay</Text>
            <Text style={styles.cardSubtitle}>Số request theo từng 2 giờ</Text>
          </View>
          <Pressable onPress={() => void loadOverview()} hitSlop={10}>
            <AppIcon name="refresh" color={colors.primary} size={19} />
          </Pressable>
        </View>
        {refreshingOverview && !overview ? (
          <LoadingState label="Đang tính thống kê..." />
        ) : (
          <View style={styles.chartRow}>
            {visibleTraffic.map((point) => (
              <View key={point.label} style={styles.chartColumn}>
                <Text style={styles.chartValue}>{point.value}</Text>
                <View style={styles.chartTrack}>
                  <View
                    style={[
                      styles.chartBar,
                      { height: Math.max(3, (point.value / maxTraffic) * 62) },
                    ]}
                  />
                </View>
                <Text style={styles.chartLabel}>{point.label.slice(0, 2)}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.distributionRow}>
          {overview
            ? [
                {
                  label: '2xx',
                  value: overview.stats.statusDistribution.status2xx,
                  tone: 'success' as const,
                },
                {
                  label: '3xx',
                  value: overview.stats.statusDistribution.status3xx,
                  tone: 'info' as const,
                },
                {
                  label: '4xx',
                  value: overview.stats.statusDistribution.status4xx,
                  tone: 'warning' as const,
                },
                {
                  label: '5xx',
                  value: overview.stats.statusDistribution.status5xx,
                  tone: 'danger' as const,
                },
              ].map((status) => (
                <StatusBadge
                  key={status.label}
                  label={`${status.label}: ${status.value}`}
                  tone={status.tone}
                />
              ))
            : null}
        </View>
      </Card>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Chi tiết request</Text>
        <Pressable onPress={() => void loadLogs()} style={styles.refreshRow}>
          <AppIcon name="refresh" color={colors.primary} size={17} />
          <Text style={styles.refreshText}>Làm mới</Text>
        </Pressable>
      </View>
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          title="Không tìm thấy nhật ký"
          description="Thử đổi nghiệp vụ hoặc khoảng ngày lọc."
          icon="logs"
        />
      ) : (
        items.map((log) => (
          <Card key={log.logId} style={styles.logCard}>
            <View style={styles.logHeader}>
              <StatusBadge label={auditActionLabel(log.action || 'UNKNOWN')} tone="info" />
              <StatusBadge label={String(log.statusCode)} tone={statusTone(log.statusCode)} />
            </View>
            <Text style={styles.description}>{log.description || 'Không có mô tả'}</Text>
            {log.sourceService || log.eventType ? (
              <Text style={styles.metaText}>
                {serviceLabel(log.sourceService || '—')} · {log.eventType || 'Sự kiện'}
              </Text>
            ) : null}
            {log.requestUri ? (
              <Text style={styles.metaText}>
                {log.httpMethod} {log.requestUri}
              </Text>
            ) : null}
            {log.correlationId ? (
              <Text selectable style={styles.metaText}>
                Correlation: {log.correlationId}
              </Text>
            ) : null}
            {log.resourceType ? (
              <Text style={styles.metaText}>
                {log.resourceType} · {log.resourceId}
              </Text>
            ) : null}
            {log.errorMessage ? <Text style={styles.errorMessage}>{log.errorMessage}</Text> : null}
            <View style={styles.metaGrid}>
              <Text style={styles.metaText}>👤 {log.userId || 'anonymous'}</Text>
              <Text style={styles.metaText}>🌐 {log.ipAddress || '—'}</Text>
              <Text style={styles.metaText}>🕒 {formatDateTime(log.timestamp)}</Text>
            </View>
          </Card>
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
        visible={filterVisible}
        title="Lọc nhật ký"
        subtitle="Theo nội dung, nghiệp vụ và thời gian"
        onClose={() => setFilterVisible(false)}
        footer={
          <View style={styles.modalFooter}>
            <View style={styles.flex}>
              <PrimaryButton label="Đặt lại" variant="secondary" onPress={resetFilters} />
            </View>
            <View style={styles.flex}>
              <PrimaryButton label="Áp dụng" onPress={applyFilters} />
            </View>
          </View>
        }
      >
        <FormField
          label="Nội dung"
          icon="search"
          value={draftFilters.description ?? ''}
          onChangeText={(description) =>
            setDraftFilters((current) => ({ ...current, description }))
          }
          placeholder="Tìm trong mô tả"
        />
        <Text style={styles.fieldLabel}>NGHIỆP VỤ</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <SegmentedControl
            value={draftFilters.action || 'ALL'}
            options={[
              { value: 'ALL', label: 'Tất cả' },
              ...(overview?.actions ?? []).map((action) => ({ value: action, label: action })),
            ]}
            onChange={(action) =>
              setDraftFilters((current) => ({
                ...current,
                action: action === 'ALL' ? undefined : action,
              }))
            }
          />
        </ScrollView>
        <DateField
          label="Từ ngày"
          value={draftFilters.fromDate ?? ''}
          max={draftFilters.toDate || undefined}
          onChange={(fromDate) => setDraftFilters((current) => ({ ...current, fromDate }))}
        />
        <DateField
          label="Đến ngày"
          value={draftFilters.toDate ?? ''}
          min={draftFilters.fromDate || undefined}
          onChange={(toDate) => setDraftFilters((current) => ({ ...current, toDate }))}
        />
      </ModalPanel>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    filterButton: {
      width: 44,
      height: 44,
      borderRadius: 15,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
    statCard: {
      width: '50%',
      borderWidth: 4,
      borderColor: colors.background,
      borderRadius: radius.lg,
      minHeight: 90,
      justifyContent: 'center',
      gap: 4,
    },
    statValue: { fontFamily: fonts.extrabold, fontSize: 23 },
    statLabel: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 10,
      textTransform: 'uppercase',
    },
    cardHeading: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    cardTitle: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 15 },
    cardSubtitle: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      marginTop: 3,
    },
    chartRow: { height: 96, flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
    chartColumn: { flex: 1, height: 96, alignItems: 'center', justifyContent: 'flex-end' },
    chartTrack: {
      height: 64,
      width: '58%',
      borderRadius: 5,
      backgroundColor: colors.surfaceMuted,
      justifyContent: 'flex-end',
      overflow: 'hidden',
    },
    chartBar: { width: '100%', borderRadius: 5, backgroundColor: colors.primary },
    chartValue: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 7,
      marginBottom: 2,
    },
    chartLabel: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 7, marginTop: 3 },
    distributionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 15 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    sectionTitle: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 17 },
    refreshRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    refreshText: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 11 },
    logCard: { gap: 10, marginBottom: -6 },
    logHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    description: { color: colors.text, fontFamily: fonts.bold, fontSize: 12, lineHeight: 19 },
    errorMessage: {
      color: colors.danger,
      fontFamily: fonts.semibold,
      fontSize: 10,
      lineHeight: 16,
      backgroundColor: colors.dangerSoft,
      borderRadius: 10,
      padding: 9,
    },
    metaGrid: { gap: 4 },
    metaText: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 9, lineHeight: 14 },
    pagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14 },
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
    modalFooter: { flexDirection: 'row', gap: 10 },
    flex: { flex: 1 },
    fieldLabel: { color: colors.text, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.35 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
