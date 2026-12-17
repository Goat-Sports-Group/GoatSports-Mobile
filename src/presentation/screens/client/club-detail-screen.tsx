import { useCallback, useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Club, ClubDraft, ClubMember, ClubActivity, PlayerSummary } from '@/application';
import {
  Card,
  Avatar,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { ModalPanel } from '../../components/modal-panel';
import { DateTimeField } from '../../components/date-time-field';
import {
  Copy,
  useFeatureStyles,
  Title,
  useAction,
  sportOptions,
} from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { ClubForm } from './clubs-screen';
import { winRatePercent } from '../../utils/formatters';
import { ClubGallery, ClubHistory } from '../../components/club-history';
import { SignInPrompt } from '../../components/sign-in-prompt';
import {
  CommunityAction,
  CommunityActions,
  CommunityTabs,
} from '../../components/community-navigation';
import { ClubOverview } from '../../components/club-overview';
import { publicImageUrl } from '../../utils/public-image';
export function ClubDetailScreen({
  id,
  onBack,
  onChat,
}: {
  id: string;
  onBack: () => void;
  onChat: (id: string) => void;
}) {
  const featureStyles = useFeatureStyles();

  const { community, social, users } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [club, setClub] = useState<Club | null>(null);
  const [failedBanner, setFailedBanner] = useState('');
  const [membership, setMembership] = useState<ClubMember | null>(null);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [activities, setActivities] = useState<ClubActivity[]>([]);
  const [activityPage, setActivityPage] = useState(0);
  const [activityPages, setActivityPages] = useState(0);
  const [tab, setTab] = useState('overview');
  const [managementOpen, setManagementOpen] = useState(false);
  const [memberMenu, setMemberMenu] = useState('');
  const [confirmation, setConfirmation] = useState<{
    label: string;
    action: () => Promise<unknown>;
  } | null>(null);
  const [status, setStatus] = useState('ACTIVE');
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [names, setNames] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<ClubDraft | null>(null);
  const [activity, setActivity] = useState<ClubActivity | null>(null);
  const [q, setQ] = useState('');
  const [players, setPlayers] = useState<PlayerSummary[]>([]);
  const [invite, setInvite] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');
  const load = useCallback(async () => {
    const [c, m, a] = await Promise.all([
      community.getClub(id),
      user ? social.workspace.clubMembership(id) : Promise.resolve(null),
      social.workspace.clubActivityPage(id, activityPage),
    ]);
    setClub(c);
    setMembership(m);
    setActivities(a.items);
    setActivityPages(a.pages);
  }, [community, id, social, user, activityPage]);
  useEffect(() => {
    void run(load);
  }, [load, run]);
  const admin =
    !!user &&
    (club?.ownerId === user.userId ||
      (membership?.status === 'ACTIVE' && membership.role === 'ADMIN'));
  const owner = club?.ownerId === user?.userId;
  const loadMembers = useCallback(
    async (target = 0) => {
      const result = await social.workspace.clubMembers(id, target, status);
      setMembers(result.items);
      setPage(result.page);
      setPages(result.pages);
      const profiles = await Promise.all(
        result.items.map((m) =>
          users
            .getUserById(m.userId)
            .then((p) => [p.userId, p.fullName || p.username] as const)
            .catch(() => [m.userId, 'Người chơi'] as const),
        ),
      );
      setNames((v) => ({ ...v, ...Object.fromEntries(profiles) }));
    },
    [id, social, status, users],
  );
  useEffect(() => {
    if (tab === 'members' || tab === 'requests') void run(() => loadMembers());
  }, [loadMembers, run, tab]);
  const confirm = (label: string, action: () => Promise<unknown>) => {
    setMemberMenu('');
    setManagementOpen(false);
    setConfirmation({ label, action });
  };
  return (
    <Screen contentStyle={{ paddingBottom: 104 }}>
      <PageHeader title="Chi tiết CLB" onBack={onBack} />
      {!club ? (
        <>
          <LoadingState />
          <PrimaryButton label="Thử lại" onPress={() => void run(load)} />
        </>
      ) : (
        <>
          <Card style={featureStyles.card}>
            {club.bannerUrl &&
            !/\/default-banner-(light|dark)\.png$/.test(club.bannerUrl) &&
            failedBanner !== club.bannerUrl ? (
              <Image
                source={{ uri: publicImageUrl(club.bannerUrl) }}
                onError={() => setFailedBanner(club.bannerUrl!)}
                style={{ width: '100%', height: 110, borderRadius: 14 }}
              />
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={club.name} uri={club.logoUrl} size={56} />
              <View style={{ flex: 1, gap: 6 }}>
                <Title>{club.name}</Title>
                <Text style={featureStyles.muted}>
                  {sportOptions.find((s) => s.value === club.sportType)?.label ?? club.sportType} ·{' '}
                  {club.location || club.city || 'Chưa cập nhật địa điểm'}
                </Text>
              </View>
            </View>
            <Copy>
              {club.memberCount} thành viên · {winRatePercent(club.winRate)}% thắng
            </Copy>
            <StatusBadge
              label={
                club.disbandedAt
                  ? 'Đã giải tán'
                  : owner
                    ? 'Chủ CLB'
                    : membership?.status === 'ACTIVE'
                      ? admin
                        ? 'Quản trị viên'
                        : 'Thành viên'
                      : membership?.status === 'PENDING'
                        ? 'Đang chờ duyệt'
                        : club.privacy === 'PRIVATE'
                          ? 'CLB riêng tư'
                          : 'CLB công khai'
              }
            />
          </Card>
          {!user ? (
            <SignInPrompt message="Đăng nhập để tham gia câu lạc bộ." />
          ) : !membership && !club.disbandedAt ? (
            <>
              <FormField
                label="Lời giới thiệu khi xin tham gia"
                value={joinMessage}
                onChangeText={setJoinMessage}
                multiline
              />
              <PrimaryButton
                label="Tham gia CLB"
                loading={busy}
                onPress={() =>
                  void run(async () => {
                    await community.joinClub(id, joinMessage.trim() || undefined);
                    await load();
                  }, 'Đã gửi yêu cầu tham gia.')
                }
              />
            </>
          ) : null}
          <CommunityActions>
            {membership?.status === 'ACTIVE' && club.conversationId && !club.disbandedAt ? (
              <CommunityAction
                label="Nhắn tin CLB"
                icon="chat"
                primary
                onPress={() => onChat(club.conversationId!)}
              />
            ) : null}
            {membership?.status === 'ACTIVE' && !club.disbandedAt ? (
              <CommunityAction
                label={admin ? 'Quản lý CLB' : 'Tùy chọn CLB'}
                icon="more"
                onPress={() => setManagementOpen(true)}
              />
            ) : null}
          </CommunityActions>
          {membership?.status === 'ACTIVE' && !club.disbandedAt && !club.conversationId ? (
            <Text style={featureStyles.muted}>CLB này chưa có nhóm trò chuyện.</Text>
          ) : null}
          <CommunityTabs
            value={tab}
            options={[
              { value: 'overview', label: 'Tổng quan' },
              { value: 'members', label: 'Thành viên' },
              { value: 'activities', label: 'Lịch hoạt động' },
              ...(admin ? [{ value: 'requests', label: 'Yêu cầu tham gia' }] : []),
              { value: 'history', label: 'Thi đấu' },
              { value: 'gallery', label: 'Thư viện' },
            ]}
            onChange={(value) => {
              setTab(value);
              setStatus(value === 'requests' ? 'PENDING' : 'ACTIVE');
            }}
          />
          {tab === 'overview' ? (
            <ClubOverview
              club={club}
              activities={activities}
              onTab={(value) => {
                setTab(value);
                setStatus('ACTIVE');
              }}
            />
          ) : null}
          <ModalPanel
            visible={managementOpen}
            title={admin ? 'Quản lý câu lạc bộ' : 'Tùy chọn câu lạc bộ'}
            onClose={() => setManagementOpen(false)}
          >
            {admin && !club.disbandedAt ? (
              <>
                <PrimaryButton
                  label="Sửa thông tin CLB"
                  variant="secondary"
                  onPress={() => {
                    setManagementOpen(false);
                    setDraft({
                      name: club.name,
                      logoUrl: club.logoUrl,
                      bannerUrl: club.bannerUrl,
                      description: club.description,
                      city: club.city,
                      location: club.location,
                      tags: club.tags ?? [],
                      sportType: club.sportType,
                      privacy: club.privacy as 'PUBLIC' | 'PRIVATE',
                      approvalMode: club.approvalMode as 'AUTO' | 'MANUAL',
                    });
                  }}
                />
                <PrimaryButton
                  label="Mời thành viên"
                  variant="secondary"
                  onPress={() => {
                    setManagementOpen(false);
                    setInvite(true);
                  }}
                />
                <PrimaryButton
                  label="Tìm thành viên phù hợp"
                  variant="secondary"
                  onPress={() => {
                    setManagementOpen(false);
                    router.push({
                      pathname: '/player/club-scouting',
                      params: { clubId: club.clubId },
                    });
                  }}
                />
              </>
            ) : null}
            {owner && !club.disbandedAt ? (
              <PrimaryButton
                label="Giải tán câu lạc bộ"
                variant="danger"
                disabled={busy}
                onPress={() => {
                  setManagementOpen(false);
                  confirm('Giải tán câu lạc bộ', async () => {
                    await social.workspace.disbandClub(id);
                    onBack();
                  });
                }}
              />
            ) : membership?.status === 'ACTIVE' && !club.disbandedAt ? (
              <PrimaryButton
                label="Rời CLB"
                variant="danger"
                disabled={busy}
                onPress={() => {
                  setManagementOpen(false);
                  confirm('Rời câu lạc bộ', async () => {
                    await community.leaveClub(id);
                    onBack();
                  });
                }}
              />
            ) : null}
          </ModalPanel>
          {tab === 'activities' ? (
            <>
              {admin ? (
                <PrimaryButton
                  label="Tạo hoạt động"
                  onPress={() =>
                    setActivity({
                      activityId: '',
                      title: '',
                      description: '',
                      startAt: '',
                      endAt: '',
                    })
                  }
                />
              ) : null}
              {activities.length ? (
                activities.map((a) => (
                  <Card key={a.activityId} style={featureStyles.card}>
                    <Title>{a.title}</Title>
                    <Copy>{a.description}</Copy>
                    <Copy>
                      {new Date(a.startAt).toLocaleString('vi-VN')}–
                      {new Date(a.endAt).toLocaleString('vi-VN')}
                    </Copy>
                    {admin ? (
                      <>
                        <PrimaryButton
                          label="Sửa hoạt động"
                          variant="secondary"
                          onPress={() =>
                            setActivity({
                              ...a,
                              startAt: new Date(
                                new Date(a.startAt).getTime() -
                                  new Date(a.startAt).getTimezoneOffset() * 60000,
                              )
                                .toISOString()
                                .slice(0, 16),
                              endAt: new Date(
                                new Date(a.endAt).getTime() -
                                  new Date(a.endAt).getTimezoneOffset() * 60000,
                              )
                                .toISOString()
                                .slice(0, 16),
                            })
                          }
                        />
                        <PrimaryButton
                          label="Xóa hoạt động"
                          variant="danger"
                          onPress={() =>
                            confirm('Xóa hoạt động', async () => {
                              await social.workspace.deleteActivity(id, a.activityId);
                              await load();
                            })
                          }
                        />
                      </>
                    ) : null}
                  </Card>
                ))
              ) : (
                <EmptyState title="Chưa có hoạt động" />
              )}
              {activityPages > 1 ? (
                <>
                  <Copy>
                    Trang {activityPage + 1}/{activityPages}
                  </Copy>
                  <PrimaryButton
                    label="Hoạt động trước"
                    variant="secondary"
                    disabled={activityPage === 0 || busy}
                    onPress={() => setActivityPage((v) => v - 1)}
                  />
                  <PrimaryButton
                    label="Hoạt động tiếp"
                    variant="secondary"
                    disabled={activityPage + 1 >= activityPages || busy}
                    onPress={() => setActivityPage((v) => v + 1)}
                  />
                </>
              ) : null}
            </>
          ) : tab === 'members' || tab === 'requests' ? (
            <>
              {admin && tab === 'members' ? (
                <SegmentedControl
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: 'ACTIVE', label: 'Thành viên' },
                    { value: 'PENDING', label: 'Chờ duyệt' },
                    { value: 'BANNED', label: 'Bị cấm' },
                  ]}
                />
              ) : null}
              <Title>{tab === 'requests' ? 'Yêu cầu tham gia' : 'Danh sách thành viên'}</Title>
              <PrimaryButton
                label="Tải lại thành viên"
                loading={busy}
                variant="secondary"
                onPress={() => void run(() => loadMembers())}
              />
              {members.map((m) => (
                <Card key={m.membershipId} style={featureStyles.card}>
                  <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                    <Avatar name={names[m.userId] || 'Người chơi'} size={40} />
                    <View style={{ flex: 1 }}>
                      <Title>{names[m.userId] || 'Người chơi'}</Title>
                    </View>
                  </View>
                  <StatusBadge
                    label={`${m.role === 'OWNER' ? 'Chủ CLB' : m.role === 'ADMIN' ? 'Quản trị viên' : 'Thành viên'} · ${m.status === 'ACTIVE' ? 'Đang hoạt động' : m.status === 'PENDING' ? 'Chờ duyệt' : 'Bị cấm'}`}
                  />
                  {m.introMessage ? <Copy>{m.introMessage}</Copy> : null}
                  {admin &&
                  m.role !== 'OWNER' &&
                  m.userId !== user?.userId &&
                  (owner || m.role !== 'ADMIN') ? (
                    <CommunityAction
                      label={m.status === 'PENDING' ? 'Xét duyệt yêu cầu' : 'Quản lý thành viên'}
                      icon="more"
                      onPress={() => setMemberMenu(m.membershipId)}
                    />
                  ) : null}
                  <ModalPanel
                    visible={memberMenu === m.membershipId}
                    title={names[m.userId] || 'Quản lý thành viên'}
                    onClose={() => setMemberMenu('')}
                  >
                    {admin && m.status === 'PENDING' ? (
                      <>
                        <PrimaryButton
                          label="Duyệt tham gia"
                          loading={busy}
                          onPress={() =>
                            void run(async () => {
                              await social.workspace.respondMember(id, m.membershipId, true);
                              await loadMembers();
                              await load();
                            })
                          }
                        />
                        <PrimaryButton
                          label="Từ chối"
                          variant="secondary"
                          loading={busy}
                          onPress={() =>
                            void run(async () => {
                              await social.workspace.respondMember(id, m.membershipId, false);
                              await loadMembers();
                            })
                          }
                        />
                      </>
                    ) : null}
                    {admin && m.status === 'BANNED' && (owner || m.respondedBy !== club.ownerId) ? (
                      <PrimaryButton
                        label="Bỏ cấm"
                        loading={busy}
                        variant="secondary"
                        onPress={() =>
                          void run(async () => {
                            await social.workspace.unban(id, m.membershipId);
                            await loadMembers();
                          })
                        }
                      />
                    ) : null}
                    {admin &&
                    m.status === 'ACTIVE' &&
                    m.role !== 'OWNER' &&
                    (owner || m.role !== 'ADMIN') &&
                    m.userId !== user?.userId ? (
                      <>
                        {owner ? (
                          <>
                            <PrimaryButton
                              label={m.role === 'ADMIN' ? 'Gỡ quản trị viên' : 'Đặt quản trị viên'}
                              variant="secondary"
                              loading={busy}
                              onPress={() =>
                                void run(async () => {
                                  await social.workspace.memberRole(
                                    id,
                                    m.membershipId,
                                    m.role === 'ADMIN' ? 'MEMBER' : 'ADMIN',
                                  );
                                  await loadMembers();
                                })
                              }
                            />
                            <PrimaryButton
                              label="Chuyển quyền sở hữu"
                              variant="secondary"
                              onPress={() =>
                                confirm('Chuyển quyền sở hữu CLB', async () => {
                                  await social.workspace.transferClub(id, m.membershipId);
                                  await load();
                                  await loadMembers();
                                })
                              }
                            />
                          </>
                        ) : null}
                        <PrimaryButton
                          label="Gỡ thành viên"
                          variant="secondary"
                          onPress={() =>
                            confirm('Gỡ thành viên', async () => {
                              await social.workspace.removeMember(id, m.membershipId, false);
                              await loadMembers();
                              await load();
                            })
                          }
                        />
                        <PrimaryButton
                          label="Cấm thành viên"
                          variant="danger"
                          onPress={() =>
                            confirm('Cấm thành viên', async () => {
                              await social.workspace.removeMember(id, m.membershipId, true);
                              await loadMembers();
                              await load();
                            })
                          }
                        />
                      </>
                    ) : null}
                  </ModalPanel>
                </Card>
              ))}
              {!busy && !members.length ? (
                <EmptyState
                  title={
                    tab === 'requests' || status === 'PENDING'
                      ? 'Không có yêu cầu đang chờ duyệt'
                      : status === 'BANNED'
                        ? 'Không có thành viên bị cấm'
                        : 'Chưa có thành viên'
                  }
                />
              ) : null}
              {pages > 1 ? (
                <>
                  <Copy>
                    Trang {page + 1}/{pages}
                  </Copy>
                  <PrimaryButton
                    label="Trang trước"
                    disabled={page === 0 || busy}
                    variant="secondary"
                    onPress={() => void run(() => loadMembers(page - 1))}
                  />
                  <PrimaryButton
                    label="Trang sau"
                    disabled={page + 1 >= pages || busy}
                    variant="secondary"
                    onPress={() => void run(() => loadMembers(page + 1))}
                  />
                </>
              ) : null}
            </>
          ) : null}
          {tab === 'gallery' ? (
            <ClubGallery
              id={id}
              admin={admin}
              canUpload={(admin || membership?.status === 'ACTIVE') && !club.disbandedAt}
            />
          ) : null}
          {tab === 'history' ? <ClubHistory id={id} canShare={admin && !club.disbandedAt} /> : null}
        </>
      )}
      <ModalPanel
        visible={!!confirmation}
        title={confirmation?.label ?? 'Xác nhận'}
        onClose={() => {
          if (!busy) setConfirmation(null);
        }}
        closeDisabled={busy}
      >
        <Copy>Bạn có chắc muốn thực hiện thao tác này?</Copy>
        <PrimaryButton
          label="Xác nhận"
          variant="danger"
          loading={busy}
          onPress={() =>
            void run(async () => {
              await confirmation?.action();
              setConfirmation(null);
            })
          }
        />
        <PrimaryButton
          label="Quay lại"
          variant="secondary"
          disabled={busy}
          onPress={() => setConfirmation(null)}
        />
      </ModalPanel>
      <ModalPanel visible={!!draft} title="Sửa câu lạc bộ" onClose={() => setDraft(null)}>
        {draft ? (
          <>
            <ClubForm draft={draft} onChange={setDraft} allowBanner />
            <PrimaryButton
              label="Lưu CLB"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  if (!draft.name.trim()) throw new Error('Nhập tên CLB.');
                  await social.workspace.updateClub(id, draft);
                  setDraft(null);
                  await load();
                })
              }
            />
          </>
        ) : null}
      </ModalPanel>
      <ModalPanel visible={!!activity} title="Hoạt động CLB" onClose={() => setActivity(null)}>
        {activity ? (
          <>
            <FormField
              label="Tên hoạt động"
              value={activity.title}
              onChangeText={(title) => setActivity((a) => (a ? { ...a, title } : a))}
            />
            <FormField
              label="Mô tả"
              value={activity.description ?? ''}
              onChangeText={(description) => setActivity((a) => (a ? { ...a, description } : a))}
            />
            <DateTimeField
              label="Bắt đầu"
              value={activity.startAt}
              onChange={(startAt) => setActivity((a) => (a ? { ...a, startAt } : a))}
            />
            <DateTimeField
              label="Kết thúc"
              value={activity.endAt}
              onChange={(endAt) => setActivity((a) => (a ? { ...a, endAt } : a))}
            />
            <PrimaryButton
              label="Lưu hoạt động"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  if (
                    !activity.title.trim() ||
                    !Number.isFinite(Date.parse(activity.startAt)) ||
                    !Number.isFinite(Date.parse(activity.endAt)) ||
                    Date.parse(activity.startAt) >= Date.parse(activity.endAt)
                  )
                    throw new Error('Nhập tên và khoảng thời gian hợp lệ.');
                  await social.workspace.saveActivity(
                    id,
                    {
                      title: activity.title,
                      description: activity.description,
                      startAt: new Date(activity.startAt).toISOString(),
                      endAt: new Date(activity.endAt).toISOString(),
                      venueId: activity.venueId,
                    },
                    activity.activityId || undefined,
                  );
                  setActivity(null);
                  await load();
                })
              }
            />
          </>
        ) : null}
      </ModalPanel>
      <ModalPanel visible={invite} title="Mời thành viên" onClose={() => setInvite(false)}>
        <FormField label="Tìm người chơi" value={q} onChangeText={setQ} />
        <PrimaryButton
          label="Tìm"
          loading={busy}
          disabled={q.trim().length < 2}
          onPress={() =>
            void run(async () => {
              if (user) setPlayers(await community.searchPlayers(q, user.userId));
            })
          }
        />
        {players.map((p) => (
          <Card key={p.userId} style={featureStyles.card}>
            <Copy>{p.fullName || p.username}</Copy>
            <PrimaryButton
              label="Gửi lời mời"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  await social.workspace.inviteClubMember(id, p.userId);
                  setPlayers((v) => v.filter((i) => i.userId !== p.userId));
                }, 'Đã gửi lời mời CLB.')
              }
            />
          </Card>
        ))}
      </ModalPanel>
    </Screen>
  );
}
