import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import type { Club, ClubDraft, ClubMembership } from '@/application';
import provinces from '@/application/vietnam-provinces.json';
import {
  Card,
  Avatar,
  EmptyState,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import {
  Copy,
  Title,
  sportOptions,
  useAction,
  useFeatureStyles,
} from '../../components/feature-ui';
import {
  CommunityAction,
  CommunityActions,
  CommunityNavigation,
  CommunityTabs,
} from '../../components/community-navigation';
import { AppIcon } from '../../components/app-icon';
import { useTheme } from '../../theme/theme';
import { Pager, RemoteState, useRemote } from '../../components/remote-data';
import { ModalPanel } from '../../components/modal-panel';
import { ProvinceField } from '../../components/province-field';
import { SignInPrompt } from '../../components/sign-in-prompt';
import { OpenPlayerCalls } from '../../components/open-player-calls';
import { useApplication, useSession } from '../../providers/application-provider';
import { ClubForm } from './clubs-screen';
import { winRatePercent } from '../../utils/formatters';

const empty: ClubDraft = {
  name: '',
  description: '',
  city: '',
  location: '',
  tags: [],
  sportType: 'BADMINTON',
  privacy: 'PUBLIC',
  approvalMode: 'MANUAL',
};
export function ClubBrowserScreen({
  onBack,
  onClub,
}: {
  onBack: () => void;
  onClub: (id: string) => void;
}) {
  const { social, clientFeatures } = useApplication();
  const { user } = useSession();
  const { colors } = useTheme();
  const styles = useFeatureStyles();
  const { tab: initialTab } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState(
    ['mine', 'featured', 'explore', 'invitations', 'requests', 'activities'].includes(
      initialTab || '',
    )
      ? initialTab!
      : user
        ? 'mine'
        : 'featured',
  );
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const clubCache = useRef(new Map<string, Club[]>());
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(q.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);
  const [sport, setSport] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('RELEVANCE');
  const [page, setPage] = useState(0);
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState<ClubDraft>(empty);
  const { run, busy } = useAction();
  const profiles = useRemote(
    useCallback(
      () => (user ? clientFeatures.getSportProfiles().catch(() => []) : Promise.resolve([])),
      [clientFeatures, user],
    ),
  );
  const remote = useRemote(
    useCallback(async () => {
      let items: Club[] = [];
      let total = 0;
      let reasons: Record<string, string> = {};
      let memberships: ClubMembership[] = [];
      const activities =
        tab === 'activities' && user ? await social.workspace.upcomingClubActivities(page) : null;
      const invites = tab === 'invitations' && user ? await social.workspace.clubInvitations() : [];
      const requests = tab === 'requests' && user ? await social.workspace.clubRequests() : [];
      if (tab === 'featured') {
        const p = profiles.data ?? [];
        const result = await social.workspace.featuredClubs(page, {
          sport: sport || undefined,
          city: city || undefined,
          sports: p.map((s) => s.sportType),
          cities: p
            .map((s) => provinces.find((v) => v.name === s.city || v.code === s.city)?.code)
            .filter((c): c is string => !!c),
        });
        items = result.items.map((r) => r.club);
        total = result.total;
        reasons = Object.fromEntries(
          result.items.map((r) => [
            r.club.clubId,
            [
              r.sameSport ? 'Cùng môn với bạn' : '',
              r.sameCity ? 'Cùng khu vực' : '',
              `${r.recentActivities} buổi sinh hoạt gần đây`,
              `${r.newMembers} thành viên mới`,
            ]
              .filter(Boolean)
              .join(' · '),
          ]),
        );
      } else if (tab === 'explore') {
        const key = JSON.stringify([search, sport, city]);
        let all = clubCache.current.get(key);
        if (!all) {
          const first = await social.workspace.clubPage(
            0,
            search,
            sport || undefined,
            city || undefined,
          );
          all = [...first.items];
          for (let next = 1; next < first.pages; next++)
            all = all.concat(
              (await social.workspace.clubPage(next, search, sport || undefined, city || undefined))
                .items,
            );
          all = [...new Map(all.map((c) => [c.clubId, c])).values()];
          clubCache.current.set(key, all);
        }
        all = [...all];
        all.sort((a, b) =>
          sort === 'MEMBERS'
            ? b.memberCount - a.memberCount
            : sort === 'WIN_RATE'
              ? b.winRate - a.winRate
              : b.memberCount * 2 + b.winRate / 100 - (a.memberCount * 2 + a.winRate / 100),
        );
        items = all.slice(page * 20, page * 20 + 20);
        total = all.length;
      } else if (tab === 'mine' && user) {
        memberships = (await social.workspace.myClubs()).filter(
          (m) => m.status === 'ACTIVE' && !m.club.disbandedAt,
        );
        items = memberships.map((m) => m.club);
        total = items.length;
      }
      return { items, total, reasons, activities, invites, requests, memberships };
    }, [social, tab, page, search, sport, city, sort, profiles.data, user]),
  );
  const reloadClubs = remote.reload;
  useFocusEffect(
    useCallback(() => {
      clubCache.current.clear();
      void reloadClubs();
    }, [reloadClubs]),
  );
  const headings: Record<string, string> = {
    mine: 'CLB của tôi',
    featured: 'Nổi bật dành cho bạn',
    explore: 'Khám phá câu lạc bộ',
    invitations: 'Lời mời tham gia',
    requests: 'Yêu cầu đang chờ duyệt',
    activities: 'Lịch hoạt động của tôi',
  };
  return (
    <Screen contentStyle={{ paddingBottom: 104 }}>
      <PageHeader title="Câu lạc bộ" onBack={onBack} />
      <CommunityNavigation active="clubs" />
      {!user ? (
        <SignInPrompt message="Khám phá CLB công khai. Đăng nhập để tham gia hoặc tạo CLB." />
      ) : null}
      <CommunityTabs
        value={tab}
        onChange={(value) => {
          setTab(value);
          setPage(0);
        }}
        options={[
          ...(user ? [{ value: 'mine', label: 'CLB của tôi' }] : []),
          { value: 'featured', label: 'Nổi bật' },
          { value: 'explore', label: 'Khám phá' },
          ...(user
            ? [
                { value: 'invitations', label: 'Lời mời' },
                { value: 'requests', label: 'Chờ duyệt' },
                { value: 'activities', label: 'Lịch hoạt động' },
              ]
            : []),
        ]}
      />
      <CommunityActions>
        {user ? (
          <CommunityAction
            label="Tạo CLB"
            icon="add"
            primary
            onPress={() => {
              setDraft(empty);
              setVisible(true);
            }}
          />
        ) : null}
        <CommunityAction
          label="Làm mới"
          icon="refresh"
          disabled={remote.loading}
          onPress={() => {
            clubCache.current.clear();
            void remote.reload();
          }}
        />
      </CommunityActions>
      {tab === 'featured' || tab === 'explore' ? (
        <>
          {tab === 'explore' ? (
            <FormField
              label="Tìm CLB"
              value={q}
              onChangeText={(value) => {
                setQ(value);
                setPage(0);
              }}
            />
          ) : null}
          <SegmentedControl
            value={sport}
            options={[{ value: '', label: 'Mọi môn' }, ...sportOptions]}
            onChange={(value) => {
              setSport(value);
              setPage(0);
            }}
          />
          <ProvinceField
            value={city}
            onChange={(value) => {
              setCity(value);
              setPage(0);
            }}
          />
          {tab === 'explore' ? (
            <SegmentedControl
              value={sort}
              onChange={(value) => {
                setSort(value);
                setPage(0);
              }}
              options={[
                { value: 'RELEVANCE', label: 'Phù hợp' },
                { value: 'MEMBERS', label: 'Đông thành viên' },
                { value: 'WIN_RATE', label: 'Tỷ lệ thắng' },
              ]}
            />
          ) : null}
        </>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Title>{headings[tab]}</Title>
        </View>
        {tab === 'mine' && remote.data ? (
          <StatusBadge label={`${remote.data.total} CLB`} tone="success" />
        ) : null}
      </View>
      {tab === 'mine' ? (
        <Text style={styles.muted}>Các câu lạc bộ bạn đang tham gia hoặc quản lý.</Text>
      ) : null}
      <RemoteState remote={remote}>
        {tab === 'activities' ? (
          <>
            {remote.data?.activities?.items.length ? (
              remote.data.activities.items.map((a) => (
                <Card key={a.activityId}>
                  <Title>{a.title}</Title>
                  <Copy>{a.description}</Copy>
                  <Copy>
                    {a.startAt} – {a.endAt}
                  </Copy>
                  {a.clubId ? (
                    <PrimaryButton
                      label="Xem CLB"
                      variant="secondary"
                      onPress={() => onClub(a.clubId!)}
                    />
                  ) : null}
                </Card>
              ))
            ) : (
              <EmptyState title="Chưa có hoạt động sắp tới" />
            )}
            <Pager page={page} total={remote.data?.activities?.total ?? 0} onChange={setPage} />
          </>
        ) : tab === 'requests' ? (
          remote.data?.requests.length ? (
            remote.data.requests.map((m) => (
              <Card key={m.membershipId}>
                <Title>{m.club.name}</Title>
                <Copy>Đang chờ duyệt · {m.introMessage}</Copy>
                <PrimaryButton
                  label="Xem CLB"
                  variant="secondary"
                  onPress={() => onClub(m.club.clubId)}
                />
              </Card>
            ))
          ) : (
            <EmptyState title="Không có yêu cầu đang chờ" />
          )
        ) : tab === 'invitations' ? (
          remote.data?.invites.length ? (
            remote.data.invites.map((i) => (
              <Card key={i.invitationId}>
                <Title>{i.club.name}</Title>
                <Copy>{i.message}</Copy>
                <PrimaryButton
                  label="Nhận lời mời"
                  disabled={busy}
                  onPress={() =>
                    void run(async () => {
                      await social.workspace.respondClubInvitation(i.invitationId, true);
                      await remote.reload();
                    })
                  }
                />
                <PrimaryButton
                  label="Từ chối"
                  variant="secondary"
                  disabled={busy}
                  onPress={() =>
                    void run(async () => {
                      await social.workspace.respondClubInvitation(i.invitationId, false);
                      await remote.reload();
                    })
                  }
                />
              </Card>
            ))
          ) : (
            <EmptyState title="Không có lời mời CLB" />
          )
        ) : (
          <>
            {remote.data?.items.length ? (
              remote.data.items.map((c) => (
                <Pressable
                  key={c.clubId}
                  accessibilityRole="button"
                  accessibilityLabel={`Xem CLB ${c.name}`}
                  onPress={() => onClub(c.clubId)}
                >
                  <Card style={{ gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <Avatar name={c.name} uri={c.logoUrl} size={50} />
                      <View style={{ flex: 1, gap: 4 }}>
                        <Title>{c.name}</Title>
                        <Text style={styles.muted}>
                          {sportOptions.find((s) => s.value === c.sportType)?.label ?? c.sportType}{' '}
                          · {c.location || c.city || 'Chưa cập nhật địa điểm'}
                        </Text>
                      </View>
                      <AppIcon name="chevronRight" size={20} color={colors.primary} />
                    </View>
                    {tab === 'mine' ? (
                      <StatusBadge
                        tone="success"
                        label={
                          c.ownerId === user?.userId
                            ? 'Chủ CLB'
                            : remote.data?.memberships.find((m) => m.club.clubId === c.clubId)
                                  ?.role === 'ADMIN'
                              ? 'Quản trị viên'
                              : 'Thành viên'
                        }
                      />
                    ) : null}
                    <Copy>
                      {c.memberCount} thành viên · {winRatePercent(c.winRate)}% thắng
                    </Copy>
                    {c.description ? (
                      <Text numberOfLines={2} style={styles.text}>
                        {c.description}
                      </Text>
                    ) : null}
                    {remote.data?.reasons[c.clubId] ? (
                      <Text style={styles.muted}>{remote.data.reasons[c.clubId]}</Text>
                    ) : null}
                    <Text style={[styles.muted, { color: colors.primary }]}>
                      {tab === 'mine' ? 'Mở không gian CLB' : 'Xem câu lạc bộ'} →
                    </Text>
                  </Card>
                </Pressable>
              ))
            ) : (
              <>
                <EmptyState
                  title={
                    tab === 'mine' ? 'Bạn chưa tham gia câu lạc bộ nào' : 'Chưa có CLB phù hợp'
                  }
                  description={
                    tab === 'mine'
                      ? 'Khám phá CLB cùng môn hoặc tạo cộng đồng của riêng bạn.'
                      : 'Thử đổi môn thể thao hoặc khu vực.'
                  }
                />
                {tab === 'mine' ? (
                  <PrimaryButton
                    label="Khám phá CLB"
                    onPress={() => {
                      setTab('explore');
                      setPage(0);
                    }}
                  />
                ) : null}
              </>
            )}
            {tab !== 'mine' ? (
              <Pager
                page={page}
                total={remote.data?.total ?? 0}
                onChange={setPage}
                loading={remote.loading}
              />
            ) : null}
          </>
        )}
      </RemoteState>
      {user && (tab === 'featured' || tab === 'explore') ? (
        <OpenPlayerCalls club sport={sport || undefined} />
      ) : null}
      <ModalPanel
        visible={visible}
        title="Tạo câu lạc bộ"
        onClose={() => {
          if (!busy) setVisible(false);
        }}
      >
        <ClubForm draft={draft} onChange={setDraft} />
        <PrimaryButton
          label="Tạo CLB"
          loading={busy}
          disabled={!draft.name.trim() || !draft.city}
          onPress={() =>
            void run(async () => {
              const club = await social.workspace.createClub({
                ...draft,
                tags: draft.tags.filter(Boolean),
              });
              setVisible(false);
              onClub(club.clubId);
            })
          }
        />
      </ModalPanel>
    </Screen>
  );
}
