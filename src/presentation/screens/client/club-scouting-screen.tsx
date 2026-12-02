import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Club, ScoutedPlayer, ShortlistEntry, SentClubInvitation } from '@/application';
import { getErrorMessage } from '@/application';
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
} from '../../components/ui';
import {
  Copy,
  Title,
  useFeatureStyles,
  skillOptions,
  dayOptions,
  useAction,
} from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { ModalPanel } from '../../components/modal-panel';
import { formatTime, winRatePercent } from '../../utils/formatters';

export function ClubScoutingScreen() {
  const featureStyles = useFeatureStyles();

  const { clubId } = useLocalSearchParams<{ clubId: string }>();
  const router = useRouter();
  const { community, social, users } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [club, setClub] = useState<Club | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selected, setSelected] = useState<ScoutedPlayer | null>(null);
  const [tab, setTab] = useState('candidates');
  const [radius, setRadius] = useState('10');
  const [skill, setSkill] = useState('');
  const [position, setPosition] = useState('');
  const [day, setDay] = useState('');
  const [candidates, setCandidates] = useState<ScoutedPlayer[]>([]);
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>([]);
  const [invitations, setInvitations] = useState<SentClubInvitation[]>([]);
  const [relations, setRelations] = useState<Record<string, ShortlistEntry['relation']>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const filters = useRef({ radius, skill, position, day });
  filters.current = { radius, skill, position, day };
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [details, membership] = await Promise.all([
        community.getClub(clubId),
        social.workspace.clubMembership(clubId),
      ]);
      setClub(details);
      const canManage =
        details.active !== false &&
        !details.disbandedAt &&
        (details.ownerId === user?.userId ||
          (membership?.status === 'ACTIVE' && membership.role === 'ADMIN'));
      setAllowed(canManage);
      if (!canManage) return;
      const filter = filters.current;
      if (!Number.isFinite(Number(filter.radius)) || Number(filter.radius) <= 0)
        throw new Error('Nhập bán kính tìm kiếm hợp lệ.');
      const [players, saved, sent] = await Promise.all([
        social.workspace.scouting(clubId, {
          radiusKm: Number(filter.radius),
          skillLevels: filter.skill ? [filter.skill] : undefined,
          position: filter.position.trim() || undefined,
          availableOn: filter.day || undefined,
        }),
        social.workspace.shortlist(clubId),
        social.workspace.sentClubInvitations(clubId),
      ]);
      const relationship = await social.workspace.clubRelations(
        clubId,
        Array.from(new Set([...players.map((p) => p.userId), ...saved.map((p) => p.userId)])),
      );
      setCandidates(players);
      setShortlist(saved);
      setInvitations(sent);
      setRelations(relationship);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [clubId, community, social, user]);
  useEffect(() => {
    void run(load);
  }, [load, run]);
  const card = (player: ScoutedPlayer, entry?: ShortlistEntry) => {
    const relation = relations[player.userId] ?? entry?.relation ?? 'NONE';
    const saved = shortlist.some((p) => p.userId === player.userId);
    return (
      <Card key={player.userId} style={featureStyles.card}>
        <Avatar name={player.fullName || player.username} uri={users.getAvatarUrl(player)} />
        <Title>{player.fullName || player.username}</Title>
        {player.profileVisible ? (
          <>
            <Copy>
              {skillOptions.find((s) => s.value === player.skillLevel)?.label ?? 'Chưa rõ trình độ'}{' '}
              · ELO {player.eloRating ?? '–'} · {player.city}
            </Copy>
            <Copy>
              {player.distanceKm?.toFixed(1) ?? '–'} km · Phù hợp {player.fitScore ?? '–'}%
            </Copy>
            <Copy>{player.preferredPositions?.join(', ')}</Copy>
            <PrimaryButton
              label="Xem hồ sơ tuyển thành viên"
              variant="ghost"
              onPress={() => setSelected(player)}
            />
          </>
        ) : (
          <Copy>Người chơi đang ẩn hồ sơ thể thao.</Copy>
        )}
        <Copy>
          {relation === 'NONE'
            ? 'Chưa có lời mời'
            : relation === 'INVITED'
              ? 'Đã mời'
              : relation === 'REQUESTED'
                ? 'Đã yêu cầu tham gia'
                : relation === 'MEMBER'
                  ? 'Đã là thành viên'
                  : 'Đã bị chặn khỏi CLB'}
        </Copy>
        {saved || (player.profileVisible && relation !== 'MEMBER') ? (
          <>
            <FormField
              label="Ghi chú tuyển thành viên"
              value={notes[player.userId] ?? entry?.note ?? ''}
              onChangeText={(note) => setNotes((v) => ({ ...v, [player.userId]: note }))}
              maxLength={280}
              helper="Tối đa 280 ký tự · Ban quản lý CLB đều xem được"
            />
            <PrimaryButton
              label={saved ? 'Lưu ghi chú' : 'Thêm vào danh sách theo dõi'}
              variant="secondary"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  await social.workspace.saveShortlist(
                    clubId,
                    player.userId,
                    notes[player.userId] ?? entry?.note ?? '',
                  );
                  await load();
                })
              }
            />
            {saved ? (
              <PrimaryButton
                label="Bỏ khỏi danh sách"
                variant="ghost"
                disabled={busy}
                onPress={() =>
                  void run(async () => {
                    await social.workspace.removeShortlist(clubId, player.userId);
                    await load();
                  })
                }
              />
            ) : null}
          </>
        ) : null}
        {player.profileVisible && relation === 'NONE' ? (
          <PrimaryButton
            label="Mời tham gia CLB"
            loading={busy}
            onPress={() =>
              void run(async () => {
                await social.workspace.inviteClubMember(clubId, player.userId);
                await load();
              }, 'Đã gửi lời mời.')
            }
          />
        ) : null}
      </Card>
    );
  };
  return (
    <Screen>
      <PageHeader title="Tuyển thành viên CLB" subtitle={club?.name} onBack={() => router.back()} />
      {allowed === false ? (
        <EmptyState
          title="Bạn không có quyền tuyển thành viên"
          description="Chủ và quản lý CLB đang hoạt động có thể sử dụng tính năng này."
        />
      ) : allowed === null ? (
        <>
          {loading ? (
            <LoadingState />
          ) : (
            <PrimaryButton label="Thử lại" onPress={() => void run(load)} />
          )}
        </>
      ) : (
        <>
          <SegmentedControl
            value={tab}
            onChange={setTab}
            options={[
              { value: 'candidates', label: 'Ứng viên' },
              { value: 'shortlist', label: 'Danh sách theo dõi' },
              { value: 'invitations', label: 'Đã mời' },
            ]}
          />
          {tab === 'candidates' ? (
            <>
              <FormField
                label="Bán kính km"
                value={radius}
                onChangeText={setRadius}
                keyboardType="numeric"
              />
              <SegmentedControl
                value={skill}
                onChange={setSkill}
                options={[{ value: '', label: 'Mọi trình độ' }, ...skillOptions]}
              />
              <FormField label="Vị trí thi đấu" value={position} onChangeText={setPosition} />
              <SegmentedControl
                value={day}
                onChange={setDay}
                options={[
                  { value: '', label: 'Mọi ngày' },
                  ...[
                    'MONDAY',
                    'TUESDAY',
                    'WEDNESDAY',
                    'THURSDAY',
                    'FRIDAY',
                    'SATURDAY',
                    'SUNDAY',
                  ].map((value, i) => ({ value, label: i === 6 ? 'Chủ nhật' : `Thứ ${i + 2}` })),
                ]}
              />
            </>
          ) : null}
          <PrimaryButton label="Tìm / tải lại" loading={busy} onPress={() => void run(load)} />
          {loading ? (
            <LoadingState />
          ) : loadError ? (
            <Card>
              <EmptyState title="Không tải được dữ liệu tuyển thành viên" description={loadError} />
              <PrimaryButton label="Thử lại" onPress={() => void run(load)} />
            </Card>
          ) : tab === 'candidates' ? (
            candidates.length ? (
              candidates.map((p) => card(p))
            ) : (
              <EmptyState title="Không có ứng viên phù hợp" />
            )
          ) : tab === 'shortlist' ? (
            shortlist.length ? (
              shortlist.map((entry) =>
                entry.player ? (
                  card(entry.player, entry)
                ) : (
                  <Card key={entry.userId}>
                    <Copy>Tài khoản không còn tồn tại.</Copy>
                    <PrimaryButton
                      label="Bỏ khỏi danh sách"
                      variant="ghost"
                      loading={busy}
                      onPress={() =>
                        void run(async () => {
                          await social.workspace.removeShortlist(clubId, entry.userId);
                          await load();
                        })
                      }
                    />
                  </Card>
                ),
              )
            ) : (
              <EmptyState title="Danh sách theo dõi trống" />
            )
          ) : invitations.length ? (
            invitations.map((invitation) => (
              <Card key={invitation.invitationId} style={featureStyles.card}>
                <Title>
                  {invitation.player?.fullName || invitation.player?.username || 'Người chơi'}
                </Title>
                <Copy>
                  {(
                    {
                      PENDING: 'Chờ phản hồi',
                      ACCEPTED: 'Đã chấp nhận',
                      DECLINED: 'Đã từ chối',
                      CANCELLED: 'Đã thu hồi',
                      EXPIRED: 'Đã hết hạn',
                    } as Record<string, string>
                  )[invitation.status] ?? invitation.status}{' '}
                  · {invitation.message}
                </Copy>
                {invitation.status === 'PENDING' ? (
                  <PrimaryButton
                    label="Thu hồi lời mời"
                    variant="secondary"
                    loading={busy}
                    onPress={() =>
                      void run(async () => {
                        await social.workspace.cancelClubInvitation(
                          clubId,
                          invitation.invitationId,
                        );
                        await load();
                      })
                    }
                  />
                ) : null}
              </Card>
            ))
          ) : (
            <EmptyState title="Chưa có lời mời" />
          )}
        </>
      )}
      <ModalPanel
        visible={!!selected}
        title="Hồ sơ tuyển thành viên"
        onClose={() => setSelected(null)}
      >
        {selected?.profileVisible ? (
          <>
            <Title>{selected.fullName || selected.username}</Title>
            <Copy>
              Phù hợp {selected.fitScore ?? '–'}/100 · {selected.distanceKm?.toFixed(1) ?? '–'} km
            </Copy>
            <Copy>
              {selected.withinPlayerRadius ? 'Trong phạm vi di chuyển' : 'Ngoài phạm vi di chuyển'}
            </Copy>
            <Copy>
              {skillOptions.find((s) => s.value === selected.skillLevel)?.label ??
                'Chưa rõ trình độ'}{' '}
              · ELO {selected.eloRating ?? '–'}
            </Copy>
            <Copy>
              {selected.matchCount ?? 0} trận đã chơi · Thắng - Hòa - Thua: {selected.winCount ?? 0}{' '}
              - {selected.drawCount ?? 0} - {selected.lossCount ?? 0}
            </Copy>
            <Copy>
              Tỷ lệ thắng: {selected.winRate == null ? '–' : `${winRatePercent(selected.winRate)}%`}
            </Copy>
            <Title>Vị trí sở trường</Title>
            <Copy>{selected.preferredPositions?.join(', ') || 'Chưa khai báo vị trí.'}</Copy>
            {selected.playStyle ? (
              <>
                <Title>Lối chơi</Title>
                <Copy>{selected.playStyle}</Copy>
              </>
            ) : null}
            <Title>Lịch rảnh trong tuần</Title>
            {selected.availabilities?.length ? (
              dayOptions.map((day) => {
                const slots = selected.availabilities!.filter((s) => s.dayOfWeek === day.value);
                return slots.length ? (
                  <Copy key={day.value}>
                    {day.label}:{' '}
                    {slots
                      .map((s) => `${formatTime(s.startTime)}–${formatTime(s.endTime)}`)
                      .join(', ')}
                  </Copy>
                ) : null;
              })
            ) : (
              <Copy>Người chơi chưa đặt lịch rảnh.</Copy>
            )}
          </>
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
