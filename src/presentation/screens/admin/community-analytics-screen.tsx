import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SocialTotals } from '@/application/operations';
import {
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { Copy, Title, sportOptions } from '../../components/feature-ui';
import { RemoteState, useRemote } from '../../components/remote-data';
import { useUserNames } from '../../components/user-directory';
import { useApplication } from '../../providers/application-provider';
import { fonts, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import { analyticsRange, changeOf, heatLevel, weekdays } from '../../utils/community-analytics';

const count = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const interactions = (total: SocialTotals) => total.likes + total.comments + total.shares;
const sportLabel = (sport: string | null) =>
  sportOptions.find((s) => s.value === sport)?.label || sport || 'Chung';
const metrics = [
  { value: 'activeUsers', label: 'Người hoạt động' },
  { value: 'posts', label: 'Bài viết' },
  { value: 'comments', label: 'Bình luận' },
  { value: 'likes', label: 'Lượt thích' },
] as const;
type Metric = (typeof metrics)[number]['value'];
const heatColors = ['#F1F5F3', '#D7F5E5', '#A6E8C6', '#6BD3A3', '#2DB67B', '#087A4D'];

export function CommunityAnalyticsScreen() {
  const { colors } = useTheme();
  const styles = useStyles();

  const router = useRouter();
  const { operations } = useApplication();
  const [range, setRange] = useState('30');
  const [metric, setMetric] = useState<Metric>('activeUsers');
  const [dayIndex, setDayIndex] = useState<number | null>(null);
  const [cell, setCell] = useState<{ dayOfWeek: number; hour: number; count: number } | null>(null);
  const remote = useRemote(
    useCallback(() => {
      const dates = analyticsRange(Number(range));
      return operations.workspace.socialStats(dates.fromDate, dates.toDate);
    }, [operations, range]),
  );
  const data = remote.data;
  const name = useUserNames([
    ...(data?.topPosts.map((p) => p.authorId) ?? []),
    ...(data?.topMembers.map((m) => m.userId) ?? []),
  ]);
  const total = data?.totals;
  const previous = data?.previous;
  const maxDay = Math.max(1, ...(data?.byDay.map((d) => d[metric]) ?? []));
  const heatMax = Math.max(0, ...(data?.heatmap.map((c) => c.count) ?? []));
  const peak = data?.heatmap.reduce<typeof cell>(
    (best, candidate) => (candidate.count > (best?.count ?? 0) ? candidate : best),
    null,
  );
  const maxSport = Math.max(1, ...(data?.bySport.map((s) => s.interactions) ?? []));
  const perPost = total?.posts ? interactions(total) / total.posts : null;
  const previousPerPost = previous?.posts ? interactions(previous) / previous.posts : null;
  const kpis =
    total && previous
      ? [
          {
            label: 'Người hoạt động',
            value: total.activeUsers,
            prior: previous.activeUsers,
            hint: `${count(total.postingUsers)} người có đăng bài`,
          },
          {
            label: 'Bài viết mới',
            value: total.posts,
            prior: previous.posts,
            hint: `${count(total.shares)} lượt chia sẻ lại`,
          },
          {
            label: 'Lượt tương tác',
            value: interactions(total),
            prior: interactions(previous),
            hint: `${count(total.likes)} thích · ${count(total.comments)} bình luận`,
          },
          {
            label: 'Tương tác mỗi bài',
            value: perPost,
            prior: previousPerPost,
            hint: `${count(total.saves)} lượt lưu bài (không tính vào tương tác)`,
          },
        ]
      : [];
  return (
    <Screen>
      <PageHeader
        title="Hoạt động cộng đồng"
        subtitle="Bài viết, tương tác và người chơi tích cực"
        onBack={() => router.back()}
      />
      <SegmentedControl
        value={range}
        options={['7', '30', '90'].map((value) => ({ value, label: `${value} ngày` }))}
        onChange={(value) => {
          setRange(value);
          setDayIndex(null);
          setCell(null);
        }}
      />
      <PrimaryButton
        label="Tải lại thống kê"
        variant="secondary"
        disabled={remote.loading}
        onPress={() => void remote.reload()}
      />
      <RemoteState remote={remote}>
        {data ? (
          <>
            <Copy>
              {data.fromDate} – {data.toDate}
            </Copy>
            <View style={styles.kpis}>
              {kpis.map((item) => (
                <Card key={item.label} style={styles.kpi}>
                  <Copy>{item.label}</Copy>
                  <Title>{item.value == null ? '—' : count(item.value)}</Title>
                  <Copy>
                    {item.value == null || item.prior == null
                      ? 'Chưa đủ dữ liệu so sánh'
                      : changeOf(item.value, item.prior) || 'Chưa có số kỳ trước để so sánh'}
                  </Copy>
                  <Copy>{item.hint}</Copy>
                </Card>
              ))}
            </View>
            <Card>
              <Title>{metrics.find((m) => m.value === metric)?.label} theo ngày</Title>
              <SegmentedControl
                value={metric}
                options={[...metrics]}
                onChange={(value) => {
                  setMetric(value);
                  setDayIndex(null);
                }}
              />
              {!data.byDay.length ? (
                <EmptyState title="Chưa có hoạt động theo ngày" />
              ) : (
                <>
                  <ScrollView horizontal showsHorizontalScrollIndicator>
                    <View style={styles.chart}>
                      {data.byDay.map((day, index) => (
                        <Pressable
                          key={day.date}
                          accessibilityRole="button"
                          accessibilityLabel={`${day.date}: ${day[metric]}`}
                          onPress={() => setDayIndex(index)}
                          style={styles.column}
                        >
                          <Text style={styles.small}>{count(day[metric])}</Text>
                          <View
                            style={[
                              styles.bar,
                              {
                                height: Math.max(2, (day[metric] / maxDay) * 120),
                                backgroundColor:
                                  index === dayIndex ? colors.primaryDark : colors.primary,
                              },
                            ]}
                          />
                          <Text style={styles.small}>{day.date.slice(5)}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>
                  {dayIndex != null && data.byDay[dayIndex] ? (
                    <Copy>
                      {data.byDay[dayIndex].date}: {count(data.byDay[dayIndex].activeUsers)} người
                      hoạt động · {count(data.byDay[dayIndex].posts)} bài ·{' '}
                      {count(data.byDay[dayIndex].likes)} thích ·{' '}
                      {count(data.byDay[dayIndex].comments)} bình luận
                    </Copy>
                  ) : (
                    <Copy>Chạm vào cột để xem số liệu trong ngày.</Copy>
                  )}
                </>
              )}
            </Card>
            <Card>
              <Title>Khung giờ hoạt động</Title>
              <ScrollView horizontal>
                <View style={{ gap: 5 }}>
                  <View style={styles.heatRow}>
                    <Text style={styles.dayLabel} />
                    {Array.from({ length: 24 }, (_, h) => (
                      <Text key={h} style={styles.hour}>
                        {h % 6 === 0 ? `${h}h` : ''}
                      </Text>
                    ))}
                  </View>
                  {weekdays.map((day, index) => (
                    <View key={day} style={styles.heatRow}>
                      <Text style={styles.dayLabel}>{index === 6 ? 'CN' : `T${index + 2}`}</Text>
                      {Array.from({ length: 24 }, (_, hour) => {
                        const value = data.heatmap.find(
                          (c) => c.dayOfWeek === index + 1 && c.hour === hour,
                        ) ?? { dayOfWeek: index + 1, hour, count: 0 };
                        return (
                          <Pressable
                            key={hour}
                            accessibilityRole="button"
                            accessibilityLabel={`${day} ${hour}–${hour + 1}h: ${value.count} hoạt động`}
                            onPress={() => setCell(value)}
                            style={[
                              styles.cell,
                              { backgroundColor: heatColors[heatLevel(value.count, heatMax)] },
                            ]}
                          />
                        );
                      })}
                    </View>
                  ))}
                </View>
              </ScrollView>
              <Copy>
                Màu càng đậm: càng nhiều hoạt động.{' '}
                {peak
                  ? `Cao điểm ${weekdays[peak.dayOfWeek - 1]} ${peak.hour}–${peak.hour + 1}h (${count(peak.count)}).`
                  : 'Chưa có hoạt động.'}
              </Copy>
              {cell ? (
                <Copy>
                  {weekdays[cell.dayOfWeek - 1]} {cell.hour}–{cell.hour + 1}h: {count(cell.count)}{' '}
                  hoạt động
                </Copy>
              ) : null}
            </Card>
            <Card>
              <Title>Môn thể thao nổi bật</Title>
              {!data.bySport.length ? (
                <Copy>Chưa có dữ liệu môn thể thao.</Copy>
              ) : (
                data.bySport.map((s) => (
                  <View key={s.sport} style={{ gap: 6 }}>
                    <Copy>
                      {sportLabel(s.sport)} · {count(s.posts)} bài · {count(s.interactions)} tương
                      tác
                    </Copy>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.sportBar,
                          { width: `${(s.interactions / maxSport) * 100}%` },
                        ]}
                      />
                    </View>
                  </View>
                ))
              )}
            </Card>
            <Card>
              <Title>Chủ đề thịnh hành</Title>
              {!data.trendingTags.length ? (
                <Copy>Chưa có chủ đề.</Copy>
              ) : (
                data.trendingTags.map((tag) => (
                  <View key={tag.tag} style={{ gap: 4 }}>
                    <Title>#{tag.tag}</Title>
                    <Copy>
                      {count(tag.posts)} bài · {count(tag.authors)} tác giả
                    </Copy>
                    <Copy>{changeOf(tag.posts, tag.previousPosts) || 'Chủ đề mới trong kỳ'}</Copy>
                  </View>
                ))
              )}
            </Card>
            <Card>
              <Title>Bài viết nổi bật</Title>
              {!data.topPosts.length ? (
                <Copy>Chưa có bài viết.</Copy>
              ) : (
                data.topPosts.map((post) => (
                  <Card key={post.postId}>
                    <Title>{name(post.authorId)}</Title>
                    <Copy>{post.excerpt}</Copy>
                    <Copy>
                      {sportLabel(post.sport)} · {post.publishedAt.slice(0, 10)}
                    </Copy>
                    <Copy>
                      {count(post.likes)} thích · {count(post.comments)} bình luận ·{' '}
                      {count(post.shares)} chia sẻ
                    </Copy>
                  </Card>
                ))
              )}
            </Card>
            <Card>
              <Title>Thành viên tích cực</Title>
              {!data.topMembers.length ? (
                <Copy>Chưa có thành viên.</Copy>
              ) : (
                data.topMembers.map((member, index) => (
                  <View key={member.userId}>
                    <Copy>
                      {index + 1}. {name(member.userId)}
                    </Copy>
                    <Copy>
                      {count(member.posts)} bài · {count(member.comments)} bình luận ·{' '}
                      {count(member.reactions)} tương tác
                    </Copy>
                  </View>
                ))
              )}
            </Card>
            <Card>
              <Title>Bài tuyển người</Title>
              <Copy>
                {count(data.totals.playerCalls)} bài · {count(data.totals.playerCallsFilled)} bài đủ
                người
              </Copy>
              <Copy>
                {data.totals.playerCalls
                  ? `${Math.round((data.totals.playerCallsFilled / data.totals.playerCalls) * 100)}% đủ người`
                  : 'Chưa có bài tuyển người trong kỳ'}
              </Copy>
            </Card>
          </>
        ) : null}
      </RemoteState>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    kpi: { flexGrow: 1, flexBasis: '45%', minWidth: 140 },
    chart: { height: 180, alignItems: 'flex-end', flexDirection: 'row', gap: 5 },
    column: { width: 43, alignItems: 'center', gap: 5 },
    bar: { width: 28, borderRadius: 5 },
    small: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 10 },
    heatRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    dayLabel: { width: 24, color: colors.textMuted, fontSize: 10 },
    hour: { width: 20, color: colors.textMuted, fontSize: 10 },
    cell: { width: 20, height: 24, borderRadius: 3 },
    track: { height: 7, backgroundColor: colors.surfaceMuted, borderRadius: 5 },
    sportBar: { height: 7, borderRadius: 5, backgroundColor: colors.primary },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
