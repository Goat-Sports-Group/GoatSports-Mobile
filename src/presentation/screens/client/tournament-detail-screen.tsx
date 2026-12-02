import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import QRCode from 'react-native-qrcode-svg';
import { BusinessChatButton } from '../../components/business-chat-button';
import type {
  Tournament,
  TeamInvitee,
  PlayerSummary,
  FeeCheckout,
  SkillLevel,
} from '@/application';
import type {
  TournamentRegistration,
  TournamentFixture,
  TournamentStanding,
  MatchSchedule,
  EligibilityRule,
} from '@/application/owner/owner-tournament';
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
import {
  Copy,
  useFeatureStyles,
  skillOptions,
  Title,
  useAction,
} from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { formatCurrency } from '../../utils/formatters';
import { SignInPrompt } from '../../components/sign-in-prompt';
const ruleLabels: Record<EligibilityRule['ruleType'], string> = {
  AGE: 'Tuổi',
  GENDER: 'Giới tính',
  SKILL_LEVEL: 'Trình độ',
  ELO_RATING: 'Điểm ELO',
  CLUB_MEMBERSHIP: 'Thành viên CLB',
  TEAM_SIZE: 'Số thành viên đội',
};
const operatorLabels: Record<EligibilityRule['operator'], string> = {
  EQUAL: 'bằng',
  NOT_EQUAL: 'khác',
  GREATER_THAN: 'lớn hơn',
  GREATER_THAN_OR_EQUAL: 'từ',
  LESS_THAN: 'nhỏ hơn',
  LESS_THAN_OR_EQUAL: 'tối đa',
  IN: 'thuộc',
  BETWEEN: 'trong khoảng',
};
export function TournamentDetailScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const featureStyles = useFeatureStyles();

  const { community, social, clientFeatures } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [item, setItem] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<TournamentRegistration[]>([]);
  const [fixtures, setFixtures] = useState<TournamentFixture[]>([]);
  const [standings, setStandings] = useState<TournamentStanding[]>([]);
  const [reservations, setReservations] = useState<MatchSchedule[]>([]);
  const [rules, setRules] = useState<EligibilityRule[]>([]);
  const [tab, setTab] = useState('overview');
  const [register, setRegister] = useState(false);
  const [skill, setSkill] = useState<SkillLevel>('INTERMEDIATE');
  const [teamName, setTeamName] = useState('');
  const [selected, setSelected] = useState<TeamInvitee[]>([]);
  const [q, setQ] = useState('');
  const [players, setPlayers] = useState<PlayerSummary[]>([]);
  const [adding, setAdding] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<FeeCheckout | null>(null);
  const [feeStatus, setFeeStatus] = useState('');
  const load = useCallback(async () => {
    const [t, teams, fixtures, standings, reservations, eligibility] = await Promise.all([
      community.getTournament(id),
      social.workspace.tournamentTeams(id),
      social.workspace.tournamentFixtures(id),
      social.workspace.tournamentStandings(id),
      social.workspace.tournamentReservations(id),
      social.workspace.tournamentRules(id),
    ]);
    setItem(t);
    setTeams(teams);
    setFixtures(fixtures);
    setStandings(standings);
    setReservations(reservations);
    setRules(eligibility);
  }, [community, id, social]);
  useEffect(() => {
    void run(load);
  }, [load, run]);
  useEffect(() => {
    if (!checkout || ['SUCCEEDED', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(feeStatus)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const p = await clientFeatures.getPayment(checkout.paymentId);
        if (!active) return;
        setFeeStatus(p.status);
        if (p.status === 'SUCCEEDED') {
          await load();
          return;
        }
      } catch {
        /* Temporary failures can be retried. */
      }
      if (active) timer = setTimeout(poll, 4000);
    };
    timer = setTimeout(poll, 4000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [checkout, clientFeatures, feeStatus, load]);
  const holdingStatuses = [
    'PENDING_MEMBERS',
    'PENDING_ELIGIBILITY',
    'PENDING_PAYMENT',
    'CONFIRMED',
  ];
  const mineEntries = user
    ? teams.filter(
        (t) =>
          t.registeredBy === user?.userId ||
          t.playerId === user?.userId ||
          t.lineups.some(
            (l) =>
              l.playerId === user?.userId &&
              !['INVITED', 'DECLINED'].includes(l.memberStatus ?? ''),
          ),
      )
    : [];
  const mine =
    mineEntries.find((t) => holdingStatuses.includes(t.status)) ??
    mineEntries[mineEntries.length - 1];
  const holding = !!mine && holdingStatuses.includes(mine.status);
  const nameOf = (key?: string) =>
    teams.find((t) => t.registrationId === key)?.teamName ||
    teams.find((t) => t.registrationId === key)?.lineups[0]?.playerName ||
    'Chờ đội';
  const registrationOpen = item?.status === 'REGISTRATION_OPEN';
  return (
    <Screen>
      <PageHeader title={item?.name ?? 'Giải đấu'} onBack={onBack} />
      {!user ? <SignInPrompt message="Đăng nhập để đăng ký và nhận lời mời thi đấu." /> : null}
      {item ? (
        <BusinessChatButton
          ownerId={item.organizerId}
          subjectType="TOURNAMENT"
          subjectId={item.tournamentId}
        />
      ) : null}
      {!item ? (
        <>
          <LoadingState />
          <PrimaryButton label="Thử tải lại" onPress={() => void run(load)} />
        </>
      ) : (
        <>
          <Card style={featureStyles.card}>
            <StatusBadge label={item.status} />
            <Title>{item.name}</Title>
            {rules.length ? (
              <Card>
                <Title>Điều kiện tham gia</Title>
                {rules.map((rule, i) => (
                  <Copy key={rule.ruleId || i}>
                    {ruleLabels[rule.ruleType]} {operatorLabels[rule.operator]} {rule.expectedValue}
                  </Copy>
                ))}
              </Card>
            ) : null}
            <Copy>
              {item.playFormatLabel || item.sportType} · {item.format}
            </Copy>
            <Copy>
              {item.startDate}–{item.endDate}
            </Copy>
            <Copy>
              Phí {formatCurrency(item.entryFee)} · Giải thưởng {formatCurrency(item.prizePool)}
            </Copy>
            <Copy>
              {item.currentParticipants}/{item.maxParticipants} suất
            </Copy>
          </Card>
          <PrimaryButton
            label="Tải lại trạng thái"
            variant="secondary"
            loading={busy}
            onPress={() => void run(load)}
          />
          {user &&
          registrationOpen &&
          !holding &&
          item.currentParticipants < item.maxParticipants ? (
            <PrimaryButton
              label={item.participantType === 'TEAM' ? 'Đăng ký đội' : 'Đăng ký cá nhân'}
              onPress={() => {
                setRegister(true);
                setSelected([]);
                setTeamName('');
              }}
            />
          ) : null}
          {mine ? (
            <Card style={featureStyles.card}>
              <Title>Đăng ký của bạn · {mine.teamName || 'Cá nhân'}</Title>
              <StatusBadge label={mine.status} />
              <Copy>
                {mine.statusReason} · {mine.paymentStatus}
              </Copy>
              {mine.paymentDeadline ? (
                <Copy>
                  Hạn thanh toán: {new Date(mine.paymentDeadline).toLocaleString('vi-VN')}
                </Copy>
              ) : null}
              {mine.status === 'PENDING_PAYMENT' && mine.registeredBy === user?.userId ? (
                <PrimaryButton
                  label="Thanh toán lệ phí"
                  loading={busy}
                  onPress={() =>
                    void run(async () => {
                      const c = await social.workspace.tournamentCheckout(id, mine.registrationId);
                      setCheckout(c);
                      setFeeStatus(c.status ?? 'PENDING');
                      if (c.checkoutUrl) await WebBrowser.openBrowserAsync(c.checkoutUrl);
                      await load();
                    })
                  }
                />
              ) : null}
              {registrationOpen && holding && mine.registeredBy === user?.userId ? (
                <>
                  {item.participantType === 'TEAM' ? (
                    <PrimaryButton
                      label="Mời thêm người vào đội"
                      variant="secondary"
                      onPress={() => {
                        setAdding(mine.registrationId);
                        setSelected([]);
                      }}
                    />
                  ) : null}
                  <PrimaryButton
                    label="Hủy đăng ký"
                    variant="danger"
                    onPress={() =>
                      Alert.alert('Hủy đăng ký', 'Xác nhận hủy suất tham gia giải?', [
                        { text: 'Quay lại', style: 'cancel' },
                        {
                          text: 'Hủy đăng ký',
                          style: 'destructive',
                          onPress: () =>
                            void run(async () => {
                              await social.workspace.cancelRegistration(id, mine.registrationId);
                              await load();
                            }),
                        },
                      ])
                    }
                  />
                </>
              ) : null}
            </Card>
          ) : null}
          <SegmentedControl
            value={tab}
            options={[
              { value: 'overview', label: 'Tổng quan' },
              { value: 'teams', label: 'Đội hình' },
              { value: 'fixtures', label: 'Lịch thi đấu' },
              { value: 'standings', label: 'Xếp hạng' },
            ]}
            onChange={setTab}
          />
          {tab === 'overview' ? (
            <Card style={featureStyles.card}>
              <Copy>{item.description}</Copy>
              {(item.rules ?? []).map((r, i) => (
                <Copy key={i}>• {r}</Copy>
              ))}
            </Card>
          ) : tab === 'teams' ? (
            teams.length ? (
              teams.map((t) => (
                <Card key={t.registrationId} style={featureStyles.card}>
                  <Title>{nameOf(t.registrationId)}</Title>
                  <StatusBadge label={t.status} />
                  {t.lineups.map((l) => (
                    <Card key={l.lineupId} style={featureStyles.card}>
                      <Copy>
                        {l.playerName || 'Người chơi'} · {l.lineupRole} · {l.memberStatus}
                      </Copy>
                      {registrationOpen &&
                      t.registeredBy === user?.userId &&
                      l.playerId !== user.userId ? (
                        <PrimaryButton
                          label="Gỡ khỏi đội"
                          variant="ghost"
                          loading={busy}
                          onPress={() =>
                            void run(async () => {
                              await social.workspace.removeTeamMember(
                                id,
                                t.registrationId,
                                l.playerId,
                              );
                              await load();
                            })
                          }
                        />
                      ) : null}
                    </Card>
                  ))}
                </Card>
              ))
            ) : (
              <EmptyState title="Chưa có đội đăng ký" />
            )
          ) : tab === 'fixtures' ? (
            fixtures.length ? (
              fixtures.map((f) => {
                const r = reservations.find((r) => r.reservationId === f.reservationId);
                return (
                  <Card key={f.fixtureId} style={featureStyles.card}>
                    <Copy>
                      {f.roundName} · Trận {f.matchNumber} · {f.status}
                    </Copy>
                    <Title>
                      {nameOf(f.registration1Id)} {f.score1 ?? '–'} : {f.score2 ?? '–'}{' '}
                      {nameOf(f.registration2Id)}
                    </Title>
                    {r ? (
                      <Copy>
                        {r.playDate} · {r.startTime}–{r.endTime}
                      </Copy>
                    ) : null}
                  </Card>
                );
              })
            ) : (
              <EmptyState title="Chưa công bố lịch thi đấu" />
            )
          ) : standings.length ? (
            standings.map((s) => (
              <Card key={s.registrationId}>
                <Title>
                  #{s.rank} {nameOf(s.registrationId)}
                </Title>
                <Copy>
                  {s.points} điểm · {s.won} thắng / {s.drawn} hòa / {s.lost} thua
                </Copy>
              </Card>
            ))
          ) : (
            <EmptyState title="Chưa có bảng xếp hạng" />
          )}
        </>
      )}
      <ModalPanel
        visible={register || !!adding}
        title={adding ? 'Mời thành viên đội' : 'Đăng ký giải'}
        onClose={() => {
          setRegister(false);
          setAdding(null);
        }}
      >
        {!adding ? (
          <>
            <SegmentedControl value={skill} options={skillOptions} onChange={setSkill} />
            {item?.participantType === 'TEAM' ? (
              <FormField label="Tên đội" value={teamName} onChangeText={setTeamName} />
            ) : null}
          </>
        ) : null}
        {adding || item?.participantType === 'TEAM' ? (
          <>
            <Copy>
              Đội hình: {item?.rosterMin ?? 1}–{item?.rosterMax ?? 1} người, gồm đội trưởng.
            </Copy>
            <FormField label="Tìm đồng đội" value={q} onChangeText={setQ} />
            <PrimaryButton
              label="Tìm người chơi"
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
                  label={selected.some((s) => s.playerId === p.userId) ? 'Bỏ chọn' : 'Mời vào đội'}
                  variant="secondary"
                  onPress={() =>
                    setSelected((v) =>
                      v.some((s) => s.playerId === p.userId)
                        ? v.filter((s) => s.playerId !== p.userId)
                        : [
                            ...v,
                            {
                              playerId: p.userId,
                              playerName: p.fullName || p.username,
                              lineupRole: 'PLAYER',
                            },
                          ],
                    )
                  }
                />
              </Card>
            ))}
            <Copy>Đã chọn {selected.length} đồng đội</Copy>
          </>
        ) : null}
        <PrimaryButton
          label={adding ? 'Gửi lời mời' : 'Đăng ký'}
          loading={busy}
          onPress={() =>
            void run(async () => {
              if (!user) return;
              if (adding) await social.workspace.addTeamMembers(id, adding, selected);
              else {
                if (item?.participantType === 'TEAM' && !teamName.trim())
                  throw new Error('Nhập tên đội.');
                await social.workspace.registerTeam(id, {
                  playerId: user.userId,
                  type: item?.participantType === 'TEAM' ? 'TEAM' : 'INDIVIDUAL',
                  teamName: item?.participantType === 'TEAM' ? teamName : undefined,
                  skillLevel: skill,
                  lineups: selected,
                });
              }
              setRegister(false);
              setAdding(null);
              await load();
            }, 'Đã gửi đăng ký / lời mời.')
          }
        />
      </ModalPanel>
      <ModalPanel visible={!!checkout} title="Thanh toán lệ phí" onClose={() => setCheckout(null)}>
        {checkout ? (
          <>
            <Copy>
              {formatCurrency(checkout.amount)} · {feeStatus}
            </Copy>
            {checkout.qrCodeContent && feeStatus !== 'SUCCEEDED' ? (
              <QRCode value={checkout.qrCodeContent} size={210} />
            ) : null}
            {checkout.checkoutUrl && feeStatus !== 'SUCCEEDED' ? (
              <PrimaryButton
                label="Mở PayOS"
                onPress={() => void run(() => WebBrowser.openBrowserAsync(checkout.checkoutUrl!))}
              />
            ) : null}
            <PrimaryButton
              label="Kiểm tra kết quả"
              loading={busy}
              variant="secondary"
              onPress={() =>
                void run(async () => {
                  setFeeStatus((await clientFeatures.getPayment(checkout.paymentId)).status);
                  await load();
                })
              }
            />
          </>
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
