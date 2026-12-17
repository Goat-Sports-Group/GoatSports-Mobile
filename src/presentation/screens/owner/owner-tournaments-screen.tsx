import { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Switch, View } from 'react-native';
import type {
  OwnerTournament,
  PlayFormat,
  TournamentUpsert,
  TournamentFixture,
  TournamentRegistration,
  TournamentStanding,
  MatchSchedule,
  TournamentStatus,
  TournamentSport,
  TournamentFormat,
} from '@/application/owner/owner-tournament';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import type { OwnerTimeSlot } from '@/application/owner/owner-schedule';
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
import { DateField } from '../../components/date-field';
import { TimeField } from '../../components/time-field';
import {
  Copy,
  useFeatureStyles,
  sportOptions,
  Title,
  today,
  useAction,
} from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { formatCurrency } from '../../utils/formatters';
import { useRemote } from '../../components/remote-data';
const statusOptions: { value: TournamentStatus; label: string }[] = [
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'PUBLISHED', label: 'Công bố' },
  { value: 'REGISTRATION_OPEN', label: 'Mở đăng ký' },
  { value: 'REGISTRATION_CLOSED', label: 'Đóng đăng ký' },
  { value: 'IN_PROGRESS', label: 'Đang diễn ra' },
  { value: 'COMPLETED', label: 'Kết thúc' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];
export function OwnerTournamentsScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [items, setItems] = useState<OwnerTournament[]>([]);
  const summary = useRemote(useCallback(() => owner.workspace.tournamentSummary(), [owner]));
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [sport, setSport] = useState('');
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const load = useCallback(
    async (target = 0) => {
      const r = await owner.workspace.getTournaments(target, {
        keyword: q || undefined,
        status: (status || undefined) as TournamentStatus | undefined,
        sportType: (sport || undefined) as TournamentSport | undefined,
      });
      setItems(r.items);
      setPage(target);
      setPages(r.totalPages);
    },
    [owner, q, sport, status],
  );
  useEffect(() => {
    void run(() => load());
  }, [load, run]);
  return (
    <Screen>
      <PageHeader title="Giải đấu của tôi" onBack={() => router.back()} />
      {summary.data ? (
        <Card>
          <Title>
            {summary.data.total} giải đấu · {summary.data.seatsHeld} suất đang giữ
          </Title>
          {Object.entries(summary.data.byStatus).map(([key, value]) => (
            <Copy key={key}>
              {statusOptions.find((s) => s.value === key)?.label || key}: {value}
            </Copy>
          ))}
        </Card>
      ) : null}
      <PrimaryButton label="Tạo giải đấu" onPress={() => router.push('/owner/tournaments/edit')} />
      <FormField label="Tìm giải" value={q} onChangeText={setQ} />
      <SegmentedControl
        value={status}
        onChange={setStatus}
        options={[{ value: '', label: 'Tất cả' }, ...statusOptions]}
      />
      <SegmentedControl
        value={sport}
        onChange={setSport}
        options={[{ value: '', label: 'Mọi môn' }, ...sportOptions]}
      />
      <PrimaryButton
        label="Tải lại"
        variant="secondary"
        loading={busy}
        onPress={() => void run(() => load())}
      />
      {items.length ? (
        items.map((t) => (
          <Card key={t.tournamentId} style={featureStyles.card}>
            <Title>{t.name}</Title>
            <StatusBadge label={t.status} />
            <Copy>
              {t.startDate} · {t.currentParticipants}/{t.maxParticipants} đội / suất
            </Copy>
            <Copy>
              Phí {formatCurrency(t.entryFee)} · Giải thưởng {formatCurrency(t.prizePool)}
            </Copy>
            {t.championName ? <Copy>Vô địch: {t.championName}</Copy> : null}
            <PrimaryButton
              label="Quản lý giải"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/owner/tournaments/[id]',
                  params: { id: t.tournamentId },
                })
              }
            />
          </Card>
        ))
      ) : (
        <EmptyState title="Chưa có giải đấu phù hợp" />
      )}
      {pages > 1 ? (
        <>
          <Copy>
            Trang {page + 1}/{pages}
          </Copy>
          <PrimaryButton
            label="Trang trước"
            disabled={page === 0 || busy}
            variant="secondary"
            onPress={() => void run(() => load(page - 1))}
          />
          <PrimaryButton
            label="Trang sau"
            disabled={page + 1 >= pages || busy}
            variant="secondary"
            onPress={() => void run(() => load(page + 1))}
          />
        </>
      ) : null}
    </Screen>
  );
}
export function OwnerTournamentEditScreen() {
  const featureStyles = useFeatureStyles();

  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [venues, setVenues] = useState<OwnerVenueOverview[]>([]);
  const [formats, setFormats] = useState<PlayFormat[]>([]);
  const [loaded, setLoaded] = useState(!id);
  const [draft, setDraft] = useState<TournamentUpsert>({
    name: '',
    description: '',
    sportType: 'BADMINTON',
    format: 'SINGLE_ELIMINATION',
    maxParticipants: 8,
    entryFee: 0,
    prizePool: 0,
    registrationOpenDate: today(),
    registrationCloseDate: today(),
    startDate: today(),
    endDate: today(),
    rules: [],
    eligibilityRules: [],
    venueId: '',
    courtIds: [],
    dailyStartTime: '08:00',
    dailyEndTime: '18:00',
    matchDurationMinutes: 60,
    playFormat: '',
    publish: false,
  });
  useEffect(() => {
    void run(async () => {
      setVenues(await owner.workspace.getVenues());
      if (id) {
        const t = await owner.workspace.getTournament(id);
        const eligibility = await owner.workspace.getRules(id);
        setDraft({
          ...t,
          eligibilityRules: eligibility,
          venueId: t.venueId ?? '',
          courtIds: t.courtIds ?? [],
          dailyStartTime: t.dailyStartTime ?? '08:00',
          dailyEndTime: t.dailyEndTime ?? '18:00',
          matchDurationMinutes: t.matchDurationMinutes ?? 60,
          rules: t.rules ?? [],
        });
        setLoaded(true);
      }
    });
  }, [id, owner, run]);
  useEffect(() => {
    void run(async () => setFormats(await owner.workspace.getPlayFormats(draft.sportType)));
  }, [draft.sportType, owner, run]);
  const venue = venues.find((v) => v.venueId === draft.venueId);
  const format = formats.find((f) => f.code === draft.playFormat);
  return (
    <Screen>
      <PageHeader title={id ? 'Sửa giải đấu' : 'Tạo giải đấu'} onBack={() => router.back()} />
      {!loaded ? (
        <LoadingState />
      ) : (
        <>
          <FormField
            label="Tên giải"
            value={draft.name}
            onChangeText={(name) => setDraft((v) => ({ ...v, name }))}
          />
          <FormField
            label="Mô tả"
            value={draft.description ?? ''}
            onChangeText={(description) => setDraft((v) => ({ ...v, description }))}
            multiline
          />
          <SegmentedControl
            value={draft.sportType}
            options={sportOptions}
            onChange={(sportType) =>
              setDraft((v) => ({
                ...v,
                sportType,
                playFormat: '',
                courtIds: [],
              }))
            }
          />
          <SegmentedControl
            value={draft.format}
            options={[
              { value: 'SINGLE_ELIMINATION', label: 'Loại trực tiếp' },
              { value: 'ROUND_ROBIN', label: 'Vòng tròn' },
            ]}
            onChange={(format: TournamentFormat) => setDraft((v) => ({ ...v, format }))}
          />
          <Title>Hình thức thi đấu</Title>
          <SegmentedControl
            value={draft.playFormat}
            options={formats.map((f) => ({ value: f.code, label: f.label }))}
            onChange={(playFormat) => setDraft((v) => ({ ...v, playFormat }))}
          />
          {format ? (
            <Copy>
              Đội hình {format.rosterMin}–{format.rosterMax} người · {format.onField} người trên sân
            </Copy>
          ) : null}
          <SegmentedControl
            value={draft.venueId}
            options={venues.map((v) => ({ value: v.venueId, label: v.name }))}
            onChange={(venueId) => setDraft((v) => ({ ...v, venueId, courtIds: [] }))}
          />
          <Title>Sân thi đấu</Title>
          {venue?.courts
            .filter((c) => c.active && c.sportType === draft.sportType)
            .map((c) => (
              <View key={c.venueCourtId} style={featureStyles.row}>
                <Switch
                  value={draft.courtIds.includes(c.venueCourtId)}
                  onValueChange={(selected) =>
                    setDraft((v) => ({
                      ...v,
                      courtIds: selected
                        ? [...v.courtIds, c.venueCourtId]
                        : v.courtIds.filter((id) => id !== c.venueCourtId),
                    }))
                  }
                />
                <Copy>{c.name}</Copy>
              </View>
            ))}
          {(
            [
              ['maxParticipants', 'Số đội / suất tối đa'],
              ['entryFee', 'Lệ phí'],
              ['prizePool', 'Quỹ giải thưởng'],
              ['matchDurationMinutes', 'Thời lượng trận (phút)'],
            ] as const
          ).map(([key, label]) => (
            <FormField
              key={key}
              label={label}
              value={String(draft[key])}
              keyboardType="numeric"
              onChangeText={(text) => setDraft((v) => ({ ...v, [key]: Number(text) }))}
            />
          ))}
          {(
            [
              ['registrationOpenDate', 'Mở đăng ký'],
              ['registrationCloseDate', 'Đóng đăng ký'],
              ['startDate', 'Bắt đầu giải'],
              ['endDate', 'Kết thúc giải'],
            ] as const
          ).map(([key, label]) => (
            <DateField
              key={key}
              label={label}
              value={draft[key]}
              clearable={false}
              onChange={(text) => setDraft((v) => ({ ...v, [key]: text }))}
            />
          ))}
          <TimeField
            label="Giờ bắt đầu mỗi ngày"
            value={draft.dailyStartTime}
            onChange={(dailyStartTime) => setDraft((v) => ({ ...v, dailyStartTime }))}
          />
          <TimeField
            label="Giờ kết thúc mỗi ngày"
            value={draft.dailyEndTime}
            onChange={(dailyEndTime) => setDraft((v) => ({ ...v, dailyEndTime }))}
          />
          <FormField
            label="Nội quy (mỗi dòng một mục)"
            value={draft.rules.join('\n')}
            onChangeText={(text) => setDraft((v) => ({ ...v, rules: text.split('\n') }))}
            multiline
          />
          <Title>Điều kiện tham gia</Title>
          {draft.eligibilityRules.map((r, i) => (
            <Card key={i} style={featureStyles.card}>
              <SegmentedControl
                value={r.ruleType}
                options={[
                  'AGE',
                  'GENDER',
                  'SKILL_LEVEL',
                  'ELO_RATING',
                  'CLUB_MEMBERSHIP',
                  'TEAM_SIZE',
                ].map((value) => ({
                  value: value as typeof r.ruleType,
                  label: value,
                }))}
                onChange={(ruleType) =>
                  setDraft((v) => ({
                    ...v,
                    eligibilityRules: v.eligibilityRules.map((rule, j) =>
                      j === i ? { ...rule, ruleType } : rule,
                    ),
                  }))
                }
              />
              <SegmentedControl
                value={r.operator}
                options={[
                  'EQUAL',
                  'GREATER_THAN_OR_EQUAL',
                  'LESS_THAN_OR_EQUAL',
                  'IN',
                  'BETWEEN',
                ].map((value) => ({
                  value: value as typeof r.operator,
                  label: value,
                }))}
                onChange={(operator) =>
                  setDraft((v) => ({
                    ...v,
                    eligibilityRules: v.eligibilityRules.map((rule, j) =>
                      j === i ? { ...rule, operator } : rule,
                    ),
                  }))
                }
              />
              <FormField
                label="Giá trị điều kiện"
                value={r.expectedValue}
                onChangeText={(expectedValue) =>
                  setDraft((v) => ({
                    ...v,
                    eligibilityRules: v.eligibilityRules.map((rule, j) =>
                      j === i ? { ...rule, expectedValue } : rule,
                    ),
                  }))
                }
              />
              <PrimaryButton
                label="Gỡ điều kiện"
                variant="ghost"
                onPress={() =>
                  setDraft((v) => ({
                    ...v,
                    eligibilityRules: v.eligibilityRules.filter((_, j) => j !== i),
                  }))
                }
              />
            </Card>
          ))}
          <PrimaryButton
            label="Thêm điều kiện"
            variant="secondary"
            onPress={() =>
              setDraft((v) => ({
                ...v,
                eligibilityRules: [
                  ...v.eligibilityRules,
                  {
                    ruleType: 'SKILL_LEVEL',
                    operator: 'EQUAL',
                    expectedValue: 'INTERMEDIATE',
                  },
                ],
              }))
            }
          />
          <PrimaryButton
            label="Lưu giải"
            loading={busy}
            onPress={() =>
              void run(async () => {
                if (
                  !draft.name.trim() ||
                  !draft.venueId ||
                  !draft.courtIds.length ||
                  !draft.playFormat ||
                  draft.maxParticipants < 2 ||
                  draft.entryFee < 0 ||
                  draft.prizePool < 0 ||
                  draft.registrationOpenDate > draft.registrationCloseDate ||
                  draft.registrationCloseDate > draft.startDate ||
                  draft.startDate > draft.endDate ||
                  draft.dailyStartTime >= draft.dailyEndTime
                )
                  throw new Error('Kiểm tra thông tin, sân và khoảng thời gian của giải.');
                const t = await owner.workspace.saveTournament(draft, id);
                router.replace({
                  pathname: '/owner/tournaments/[id]',
                  params: { id: t.tournamentId },
                });
              }, 'Đã lưu giải đấu.')
            }
          />
        </>
      )}
    </Screen>
  );
}
export function OwnerTournamentDetailScreen() {
  const featureStyles = useFeatureStyles();

  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [tournament, setTournament] = useState<OwnerTournament | null>(null);
  const [teams, setTeams] = useState<TournamentRegistration[]>([]);
  const [fixtures, setFixtures] = useState<TournamentFixture[]>([]);
  const [standings, setStandings] = useState<TournamentStanding[]>([]);
  const [reservations, setReservations] = useState<MatchSchedule[]>([]);
  const [tab, setTab] = useState('teams');
  const [selected, setSelected] = useState<TournamentFixture | null>(null);
  const [score1, setScore1] = useState('0');
  const [score2, setScore2] = useState('0');
  const [schedule, setSchedule] = useState<TournamentFixture | null>(null);
  const [court, setCourt] = useState('');
  const [date, setDate] = useState(today());
  const [slots, setSlots] = useState<OwnerTimeSlot[]>([]);
  const [slot, setSlot] = useState('');
  const load = useCallback(async () => {
    const [t, teams, fixtures, standings, reservations] = await Promise.all([
      owner.workspace.getTournament(id),
      owner.workspace.getTeams(id),
      owner.workspace.getFixtures(id),
      owner.workspace.getStandings(id),
      owner.workspace.getReservations(id),
    ]);
    setTournament(t);
    setTeams(teams);
    setFixtures(fixtures);
    setStandings(standings);
    setReservations(reservations);
  }, [id, owner]);
  useEffect(() => {
    void run(load);
  }, [load, run]);
  const teamName = (key?: string) =>
    teams.find((t) => t.registrationId === key)?.teamName ||
    teams.find((t) => t.registrationId === key)?.lineups?.[0]?.playerName ||
    'Chờ đội';
  const closed = tournament && ['COMPLETED', 'CANCELLED'].includes(tournament.status);
  return (
    <Screen>
      <PageHeader title={tournament?.name ?? 'Giải đấu'} onBack={() => router.back()} />
      {!tournament ? (
        <LoadingState />
      ) : (
        <>
          <Card style={featureStyles.card}>
            <StatusBadge label={tournament.status} />
            <Copy>
              {tournament.playFormatLabel} · {tournament.currentParticipants}/
              {tournament.maxParticipants}
            </Copy>
            <Copy>Giải thưởng {formatCurrency(tournament.prizePool)}</Copy>
            {tournament.championName ? <Title>Vô địch: {tournament.championName}</Title> : null}
          </Card>
          <PrimaryButton
            label="Tải lại"
            variant="secondary"
            loading={busy}
            onPress={() => void run(load)}
          />
          {!closed && tournament.status !== 'IN_PROGRESS' ? (
            <>
              <PrimaryButton
                label="Sửa giải"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/owner/tournaments/edit',
                    params: { id },
                  })
                }
              />
              {statusOptions
                .filter((s) => s.value !== tournament.status && s.value !== 'DRAFT')
                .map((s) => (
                  <PrimaryButton
                    key={s.value}
                    label={s.label}
                    variant={s.value === 'CANCELLED' ? 'danger' : 'secondary'}
                    disabled={busy}
                    onPress={() =>
                      Alert.alert('Đổi trạng thái giải', `Chuyển sang ${s.label}?`, [
                        { text: 'Quay lại', style: 'cancel' },
                        {
                          text: 'Xác nhận',
                          onPress: () =>
                            void run(async () => {
                              await owner.workspace.tournamentStatus(id, s.value);
                              await load();
                            }),
                        },
                      ])
                    }
                  />
                ))}
            </>
          ) : null}
          <SegmentedControl
            value={tab}
            onChange={setTab}
            options={[
              { value: 'teams', label: 'Đăng ký' },
              { value: 'fixtures', label: 'Lịch thi đấu' },
              { value: 'standings', label: 'Xếp hạng' },
            ]}
          />
          {tab === 'teams' ? (
            teams.map((t) => (
              <Card key={t.registrationId} style={featureStyles.card}>
                <Title>{teamName(t.registrationId)}</Title>
                <StatusBadge label={t.status} />
                <Copy>
                  {t.paymentStatus} · Đã thu{' '}
                  {t.paymentStatus === 'SUCCEEDED'
                    ? formatCurrency(t.feeAmount ?? tournament.entryFee)
                    : formatCurrency(0)}
                </Copy>
                {t.lineups.map((l) => (
                  <Copy key={l.lineupId}>
                    {l.playerName || l.playerId} · {l.lineupRole} · {l.memberStatus}
                  </Copy>
                ))}
              </Card>
            ))
          ) : tab === 'standings' ? (
            standings.map((s) => (
              <Card key={s.registrationId}>
                <Title>
                  #{s.rank} {teamName(s.registrationId)}
                </Title>
                <Copy>
                  {s.points} điểm · {s.won} thắng / {s.drawn} hòa / {s.lost} thua
                </Copy>
              </Card>
            ))
          ) : (
            <>
              {!closed && tournament.status !== 'IN_PROGRESS' ? (
                <PrimaryButton
                  label="Sinh lịch thi đấu"
                  loading={busy}
                  onPress={() =>
                    void run(async () => {
                      await owner.workspace.generateFixtures(id);
                      await load();
                    }, 'Đã sinh lịch thi đấu.')
                  }
                />
              ) : null}
              {fixtures.map((f) => {
                const r = reservations.find((r) => r.reservationId === f.reservationId);
                return (
                  <Card key={f.fixtureId} style={featureStyles.card}>
                    <Copy>
                      {f.roundName} · Trận {f.matchNumber} · {f.status}
                    </Copy>
                    <Title>
                      {teamName(f.registration1Id)} {f.score1 ?? '–'} : {f.score2 ?? '–'}{' '}
                      {teamName(f.registration2Id)}
                    </Title>
                    {r ? (
                      <Copy>
                        {r.playDate} · {r.startTime}–{r.endTime} · {r.status}
                      </Copy>
                    ) : null}
                    {!closed &&
                    f.status !== 'COMPLETED' &&
                    f.registration1Id &&
                    f.registration2Id ? (
                      <PrimaryButton
                        label="Nhập kết quả"
                        variant="secondary"
                        onPress={() => {
                          setSelected(f);
                          setScore1(String(f.score1 ?? 0));
                          setScore2(String(f.score2 ?? 0));
                        }}
                      />
                    ) : null}
                    {!closed && tournament.status !== 'IN_PROGRESS' && f.status === 'SCHEDULED' ? (
                      <>
                        <PrimaryButton
                          label={r ? 'Xếp lại sân' : 'Xếp sân'}
                          variant="secondary"
                          onPress={() => {
                            setSchedule(f);
                            setCourt(tournament.courtIds?.[0] ?? '');
                            setDate(tournament.startDate);
                            setSlots([]);
                            setSlot('');
                          }}
                        />
                        {r ? (
                          <PrimaryButton
                            label="Giải phóng sân"
                            variant="danger"
                            disabled={busy}
                            onPress={() =>
                              Alert.alert('Giải phóng sân', 'Xác nhận gỡ lịch đặt sân của trận?', [
                                { text: 'Quay lại', style: 'cancel' },
                                {
                                  text: 'Xác nhận',
                                  onPress: () =>
                                    void run(async () => {
                                      await owner.workspace.releaseMatch(id, r.reservationId);
                                      await load();
                                    }),
                                },
                              ])
                            }
                          />
                        ) : null}
                      </>
                    ) : null}
                  </Card>
                );
              })}
            </>
          )}
        </>
      )}
      <ModalPanel visible={!!selected} title="Kết quả trận đấu" onClose={() => setSelected(null)}>
        <FormField
          label="Điểm đội 1"
          value={score1}
          onChangeText={setScore1}
          keyboardType="numeric"
        />
        <FormField
          label="Điểm đội 2"
          value={score2}
          onChangeText={setScore2}
          keyboardType="numeric"
        />
        <PrimaryButton
          label="Lưu kết quả"
          loading={busy}
          onPress={() =>
            void run(async () => {
              if (!selected) return;
              if ([score1, score2].some((s) => !Number.isInteger(Number(s)) || Number(s) < 0))
                throw new Error('Nhập điểm nguyên không âm.');
              await owner.workspace.scoreFixture(
                id,
                selected.fixtureId,
                Number(score1),
                Number(score2),
              );
              setSelected(null);
              await load();
            }, 'Đã lưu kết quả.')
          }
        />
      </ModalPanel>
      <ModalPanel
        visible={!!schedule}
        title="Xếp sân từ lịch khả dụng"
        onClose={() => setSchedule(null)}
      >
        <SegmentedControl
          value={court}
          options={(tournament?.courtIds ?? []).map((value, i) => ({
            value,
            label: `Sân ${i + 1}`,
          }))}
          onChange={(value) => {
            setCourt(value);
            setSlots([]);
            setSlot('');
          }}
        />
        <DateField
          label="Ngày thi đấu"
          value={date}
          clearable={false}
          onChange={(value) => {
            setDate(value);
            setSlots([]);
            setSlot('');
          }}
        />
        <PrimaryButton
          label="Tải lịch sân"
          loading={busy}
          onPress={() =>
            void run(async () => {
              setSlots(await owner.workspace.getSlots(court, date, date));
              setSlot('');
            })
          }
        />
        <SegmentedControl
          value={slot}
          options={slots
            .filter((s) => s.status === 'AVAILABLE' && (!s.tournamentId || s.tournamentId === id))
            .map((s) => ({
              value: s.timeSlotId,
              label: `${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)}`,
            }))}
          onChange={setSlot}
        />
        <PrimaryButton
          label="Lưu lịch sân"
          loading={busy}
          disabled={!slot}
          onPress={() =>
            void run(async () => {
              const s = slots.find((s) => s.timeSlotId === slot);
              if (!s || !schedule) return;
              await owner.workspace.scheduleMatch(
                id,
                {
                  courtId: court,
                  fixtureId: schedule.fixtureId,
                  playDate: date,
                  startTime: s.startTime,
                  endTime: s.endTime,
                },
                schedule.reservationId,
              );
              setSchedule(null);
              await load();
            }, 'Đã xếp sân.')
          }
        />
      </ModalPanel>
    </Screen>
  );
}
