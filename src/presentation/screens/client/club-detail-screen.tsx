import { useCallback, useEffect, useState } from 'react';
import { Alert, Image } from 'react-native';
import { router } from 'expo-router';
import type { Club, ClubDraft, ClubMember, ClubActivity, PlayerSummary } from '@/application';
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
import { ModalPanel } from '../../components/modal-panel';
import { Copy, useFeatureStyles, Title, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { ClubForm } from './clubs-screen';
import { winRatePercent } from '../../utils/formatters';
import { ClubGallery, ClubHistory } from '../../components/club-history';
import { SignInPrompt } from '../../components/sign-in-prompt';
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
  const [membership, setMembership] = useState<ClubMember | null>(null);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [activities, setActivities] = useState<ClubActivity[]>([]);
  const [activityPage, setActivityPage] = useState(0);
  const [activityPages, setActivityPages] = useState(0);
  const [tab, setTab] = useState('activities');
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
    if (tab === 'members') void run(() => loadMembers());
  }, [loadMembers, run, tab]);
  const confirm = (label: string, action: () => Promise<unknown>) =>
    Alert.alert(label, 'Xác nhận thực hiện thao tác này?', [
      { text: 'Quay lại', style: 'cancel' },
      { text: 'Xác nhận', onPress: () => void run(action) },
    ]);
  return (
    <Screen>
      <PageHeader title={club?.name ?? 'Câu lạc bộ'} onBack={onBack} />
      {!club ? (
        <>
          <LoadingState />
          <PrimaryButton label="Thử lại" onPress={() => void run(load)} />
        </>
      ) : (
        <>
          <Card style={featureStyles.card}>
            <Title>{club.name}</Title>
            {club.logoUrl ? (
              <Image
                source={{ uri: club.logoUrl }}
                style={{ width: 72, height: 72, borderRadius: 18 }}
              />
            ) : null}
            {club.bannerUrl ? (
              <Image
                source={{ uri: club.bannerUrl }}
                style={{ width: '100%', height: 150, borderRadius: 14 }}
              />
            ) : null}
            {admin && !club.disbandedAt ? (
              <PrimaryButton
                label="Tuyển thành viên (scouting)"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/player/club-scouting',
                    params: { clubId: club.clubId },
                  })
                }
              />
            ) : null}
            <Copy>{club.description}</Copy>
            <Copy>
              {club.sportType} · {club.memberCount} thành viên · {winRatePercent(club.winRate)}%
              thắng
            </Copy>
            <StatusBadge
              label={club.disbandedAt ? 'Đã giải tán' : membership?.status || club.privacy}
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
          ) : membership?.status === 'ACTIVE' && !owner ? (
            <PrimaryButton
              label="Rời CLB"
              variant="secondary"
              disabled={busy}
              onPress={() =>
                confirm('Rời câu lạc bộ', async () => {
                  await community.leaveClub(id);
                  await load();
                })
              }
            />
          ) : null}
          {membership?.status === 'ACTIVE' && club.conversationId ? (
            <PrimaryButton label="Chat câu lạc bộ" onPress={() => onChat(club.conversationId!)} />
          ) : null}
          {admin && !club.disbandedAt ? (
            <>
              <PrimaryButton
                label="Sửa thông tin CLB"
                variant="secondary"
                onPress={() =>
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
                  })
                }
              />
              <PrimaryButton
                label="Mời thành viên"
                variant="secondary"
                onPress={() => setInvite(true)}
              />
            </>
          ) : null}
          <SegmentedControl
            value={tab}
            options={[
              { value: 'activities', label: 'Hoạt động' },
              { value: 'members', label: 'Thành viên' },
              { value: 'gallery', label: 'Album ảnh' },
              { value: 'history', label: 'Lịch sử thi đấu' },
            ]}
            onChange={setTab}
          />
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
          ) : tab === 'members' ? (
            <>
              {admin ? (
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
              <PrimaryButton
                label="Tải lại thành viên"
                loading={busy}
                variant="secondary"
                onPress={() => void run(() => loadMembers())}
              />
              {members.map((m) => (
                <Card key={m.membershipId} style={featureStyles.card}>
                  <Title>{names[m.userId] || 'Người chơi'}</Title>
                  <StatusBadge label={`${m.role} · ${m.status}`} />
                  {m.introMessage ? <Copy>{m.introMessage}</Copy> : null}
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
                </Card>
              ))}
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
          {owner && !club.disbandedAt ? (
            <PrimaryButton
              label="Giải tán câu lạc bộ"
              variant="danger"
              onPress={() =>
                confirm('Giải tán CLB', async () => {
                  await social.workspace.disbandClub(id);
                  await load();
                })
              }
            />
          ) : null}
        </>
      )}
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
            <FormField
              label="Bắt đầu (YYYY-MM-DDTHH:mm)"
              value={activity.startAt}
              onChangeText={(startAt) => setActivity((a) => (a ? { ...a, startAt } : a))}
            />
            <FormField
              label="Kết thúc (YYYY-MM-DDTHH:mm)"
              value={activity.endAt}
              onChangeText={(endAt) => setActivity((a) => (a ? { ...a, endAt } : a))}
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
