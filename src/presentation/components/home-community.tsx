import { useCallback, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useApplication } from '../providers/application-provider';
import { fonts, useThemedStyles, type ThemeColors } from '../theme/theme';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { Avatar, Card, EmptyState, PrimaryButton } from './ui';
import { Copy, Title, sportOptions } from './feature-ui';
import { useFeedAuthors } from './use-feed-authors';
import { RemoteState, useRemote } from './remote-data';

export function HomeCommunity() {
  const { social } = useApplication();
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const clubs = useRemote(
    useCallback(async () => {
      const [memberships, activities] = await Promise.all([
        social.workspace.myClubs(),
        social.workspace.upcomingClubActivities(0).catch(() => ({ items: [] })),
      ]);
      return memberships
        .filter((m) => m.status === 'ACTIVE' && !m.club.disbandedAt)
        .map((membership) => ({
          membership,
          next: activities.items.find((a) => a.clubId === membership.club.clubId),
        }))
        .sort((a, b) => Number(!!b.next) - Number(!!a.next));
    }, [social]),
  );
  const tournaments = useRemote(
    useCallback(
      () =>
        social.workspace.tournamentPage(0, '', undefined, 'REGISTRATION_OPEN', false, {
          size: 8,
          sort: 'registrationCloseDate,asc',
        }),
      [social],
    ),
  );
  const friends = useRemote(
    useCallback(
      () => social.workspace.feed(0, { followingOnly: true, withFriends: true }, false, 8),
      [social],
    ),
  );
  const authors = useFeedAuthors(friends.data?.items.map((p) => p.authorId) ?? []);
  const reloadClubs = clubs.reload,
    reloadTournaments = tournaments.reload,
    reloadFriends = friends.reload;
  const focused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focused.current) {
        void reloadClubs();
        void reloadTournaments();
        void reloadFriends();
      }
      focused.current = true;
    }, [reloadClubs, reloadTournaments, reloadFriends]),
  );
  return (
    <>
      <Title>Cộng đồng của bạn</Title>
      <Copy>Câu lạc bộ, giải đấu đang mở và hoạt động của những người bạn theo dõi</Copy>
      <Card>
        <Title>CLB của tôi</Title>
        <RemoteState remote={clubs}>
          {clubs.data?.length ? (
            clubs.data.map(({ membership: m, next }) => (
              <Pressable
                key={m.club.clubId}
                accessibilityRole="button"
                accessibilityLabel={`Mở CLB ${m.club.name}`}
                style={styles.row}
                onPress={() =>
                  router.push({ pathname: '/player/clubs/[id]', params: { id: m.club.clubId } })
                }
              >
                <Avatar uri={m.club.logoUrl} name={m.club.name} size={42} />
                <View style={styles.copy}>
                  <Text style={styles.name}>{m.club.name}</Text>
                  <Text style={styles.meta}>
                    {next
                      ? `Sắp tới: ${next.title} · ${formatDateTime(next.startAt)}`
                      : `${sportOptions.find((s) => s.value === m.club.sportType)?.label ?? m.club.sportType} · chưa có hoạt động sắp tới`}
                  </Text>
                  <Text style={styles.role}>
                    {{ OWNER: 'Chủ CLB', ADMIN: 'Quản lý', MEMBER: 'Thành viên' }[m.role]}
                  </Text>
                </View>
              </Pressable>
            ))
          ) : (
            <EmptyState
              title="Bạn chưa tham gia CLB nào"
              description="Tham gia CLB để có lịch tập chung và đồng đội thi đấu."
            />
          )}
        </RemoteState>
        <PrimaryButton
          label="Khám phá CLB"
          variant="ghost"
          onPress={() => router.push('/player/clubs')}
        />
      </Card>
      <Card>
        <Title>Giải đấu đang mở đăng ký</Title>
        <RemoteState remote={tournaments}>
          {tournaments.data?.items.length ? (
            tournaments.data.items.map((t) => (
              <Pressable
                key={t.tournamentId}
                accessibilityRole="button"
                accessibilityLabel={`Mở giải ${t.name}`}
                style={styles.item}
                onPress={() =>
                  router.push({
                    pathname: '/player/tournaments/[id]',
                    params: { id: t.tournamentId },
                  })
                }
              >
                <Text style={styles.name}>{t.name}</Text>
                <Text style={styles.meta}>
                  {sportOptions.find((s) => s.value === t.sportType)?.label ?? t.sportType} ·{' '}
                  {t.playFormatLabel}
                </Text>
                <Text style={styles.meta}>
                  Hạn đăng ký: {formatDateTime(t.registrationCloseDate)}
                </Text>
                <Text style={styles.meta}>Khởi tranh: {formatDateTime(t.startDate)}</Text>
                <Text style={styles.role}>
                  {t.currentParticipants}/{t.maxParticipants} đội ·{' '}
                  {t.entryFee ? formatCurrency(t.entryFee) : 'Miễn phí'}
                </Text>
              </Pressable>
            ))
          ) : (
            <EmptyState title="Chưa có giải nào mở đăng ký" />
          )}
        </RemoteState>
        <PrimaryButton
          label="Xem tất cả giải đấu"
          variant="ghost"
          onPress={() => router.push('/player/tournaments')}
        />
      </Card>
      <Card>
        <Title>Bạn bè đang hoạt động</Title>
        <RemoteState remote={friends}>
          {friends.data?.items.length ? (
            friends.data.items.map((p) => (
              <Pressable
                key={p.postId}
                accessibilityRole="button"
                accessibilityLabel={`Mở bài của ${authors[p.authorId]?.name ?? 'Người chơi'}`}
                style={styles.row}
                onPress={() =>
                  router.push({ pathname: '/player/feed', params: { post: p.postId } })
                }
              >
                <Avatar
                  uri={authors[p.authorId]?.avatar}
                  name={authors[p.authorId]?.name ?? 'Người chơi'}
                  size={42}
                />
                <View style={styles.copy}>
                  <Text style={styles.name}>{authors[p.authorId]?.name}</Text>
                  <Text style={styles.meta}>{formatDateTime(p.publishedAt || p.createdAt)}</Text>
                  <Text numberOfLines={3} style={styles.meta}>
                    {p.content}
                  </Text>
                </View>
              </Pressable>
            ))
          ) : (
            <EmptyState
              title="Chưa có hoạt động mới"
              description="Theo dõi bạn bè và người chơi cùng sân để xem hoạt động mới."
            />
          )}
        </RemoteState>
        <PrimaryButton
          label="Cộng đồng"
          variant="ghost"
          onPress={() => router.push('/player/feed')}
        />
      </Card>
    </>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
    copy: { flex: 1, gap: 4 },
    item: { gap: 6, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
    name: { fontFamily: fonts.bold, color: colors.text, fontSize: 13 },
    meta: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 11, lineHeight: 18 },
    role: { fontFamily: fonts.semibold, color: colors.primary, fontSize: 11 },
  });
