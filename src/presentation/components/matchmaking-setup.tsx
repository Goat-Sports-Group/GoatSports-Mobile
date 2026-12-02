import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import {
  buildMatchmakingRequest,
  getErrorMessage,
  matchmakingCriteria,
  matchmakingDefaults,
  matchmakingSkills,
  matchmakingStyles,
  matchmakingTimeError,
  matchScheduleConflict,
  matchSetupLabels,
  matchSetupSteps,
  type MatchmakingRequest,
  type MatchModel,
  type MatchPlayStyle,
  type MatchSelectionMode,
  type MatchSession,
  type MatchSetupStep,
  type SkillLevel,
  type SportProfile,
  type SportType,
} from '@/application';
import { sportFormats } from '@/application/sport-formats';
import { Avatar, Card, FormField, PrimaryButton, SegmentedControl, StatusBadge } from './ui';
import { Copy, Title, sportOptions } from './feature-ui';
import { RemoteState, useRemote } from './remote-data';
import { ClubTeammates } from './club-teammates';
import { HomeLocationPicker, type HomeLocation } from './home-location-picker';
import { MatchScheduleFields } from './match-schedule-fields';
import { useFeedAuthors } from './use-feed-authors';
import { useApplication, useSession } from '../providers/application-provider';
import { formatDate, formatTime } from '../utils/formatters';
import { fonts, useThemedStyles, type ThemeColors } from '../theme/theme';

type Teammate = { userId: string; clubId?: string | null };
type Source = 'FRIENDS' | 'CLUB_MEMBERS' | 'CLUB_SIDE' | 'CALL';
function Choice({
  label,
  helper,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  helper?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <Text style={[styles.choiceLabel, selected && styles.selectedText]}>{label}</Text>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </Pressable>
  );
}
export function MatchmakingSetup({
  profiles,
  matches,
  busy,
  onSubmit,
  onStepChange,
}: {
  profiles: SportProfile[];
  matches: MatchSession[];
  busy: boolean;
  onSubmit: (request: MatchmakingRequest) => Promise<unknown>;
  onStepChange: () => void;
}) {
  const { community, social, users } = useApplication();
  const { user } = useSession();
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const defaults = matchmakingDefaults(profiles.find((p) => p.sportType === 'BADMINTON'));
  const [sport, setSport] = useState<SportType>('BADMINTON');
  const [format, setFormat] = useState('BADMINTON_SINGLES');
  const [step, setStep] = useState<MatchSetupStep>('SPORT');
  const goToStep = (key: MatchSetupStep) => {
    setStep(key);
    onStepChange();
  };
  const [date, setDate] = useState(defaults.date);
  const [start, setStart] = useState(defaults.start);
  const [end, setEnd] = useState(defaults.end);
  const [timezone, setTimezone] = useState(defaults.timezone);
  const [location, setLocation] = useState<HomeLocation | null>(defaults.location);
  const [skill, setSkill] = useState<SkillLevel>(defaults.skill);
  const [elo, setElo] = useState(defaults.elo);
  const [eloDifference, setEloDifference] = useState('300');
  const [radius, setRadius] = useState(String(defaults.radius));
  const [playStyle, setPlayStyle] = useState<MatchPlayStyle>(defaults.style);
  const [mode, setMode] = useState<MatchSelectionMode>('AI');
  const [teamSource, setTeamSource] = useState<Source | null>(null);
  const [memberClubId, setMemberClubId] = useState('');
  const [clubId, setClubId] = useState('');
  const [partners, setPartners] = useState<Teammate[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const profile = profiles.find((p) => p.sportType === sport);
  const clubs = useRemote(useCallback(() => social.workspace.myClubs(), [social]));
  const friends = useRemote(
    useCallback(async () => {
      if (!user) return [];
      const friendships = await community.getFriends(user.userId);
      const ids = [
        ...new Set(
          friendships
            .filter((f) => f.status === 'ACCEPTED')
            .map((f) => (f.requesterId === user.userId ? f.addresseeId : f.requesterId)),
        ),
      ].filter((id) => id !== user.userId);
      return Promise.all(
        ids.map(async (id) => ({
          id,
          name: await users
            .getUserById(id)
            .then((p) => p.fullName || p.username)
            .catch(() => 'Người chơi GOAT'),
        })),
      );
    }, [community, users, user]),
  );
  const people = useFeedAuthors(partners.map((p) => p.userId));
  const formats = sportFormats[sport].map((f) => ({
    ...f,
    label: f.size === 1 ? 'Đánh đơn' : f.size === 2 ? 'Đánh đôi' : f.label,
    helper:
      f.size === 1
        ? 'Một đấu một'
        : f.size === 2
          ? 'Đi cùng một người bạn'
          : `${f.size} người mỗi đội`,
  }));
  const selectedFormat = formats.find((f) => f.value === format)!;
  const size = selectedFormat.size;
  const steps = matchSetupSteps(size),
    index = steps.indexOf(step);
  const sportClubs = (clubs.data ?? []).filter(
    (m) =>
      m.status === 'ACTIVE' &&
      m.club.sportType === sport &&
      m.club.active !== false &&
      !m.club.disbandedAt,
  );
  const managed = size > 2 ? sportClubs.filter((m) => ['OWNER', 'ADMIN'].includes(m.role)) : [];
  const source =
    teamSource === 'CLUB_SIDE' && !managed.length
      ? 'FRIENDS'
      : (teamSource ?? (sportClubs.length ? 'CLUB_MEMBERS' : 'FRIENDS'));
  const memberClub = sportClubs.some((m) => m.club.clubId === memberClubId)
    ? memberClubId
    : (sportClubs[0]?.club.clubId ?? '');
  const representedClub = managed.some((m) => m.club.clubId === clubId)
    ? clubId
    : (managed[0]?.club.clubId ?? '');
  const representsClub = size > 2 && source === 'CLUB_SIDE';
  const teamError =
    size <= 1 || (representsClub ? !!representedClub : partners.length === size - 1)
      ? ''
      : representsClub
        ? 'Hãy chọn CLB mà bạn đại diện thi đấu.'
        : `Cần thêm ${Math.max(0, size - 1 - partners.length)} đồng đội. Chưa đủ người thì đăng tìm người chơi ở Cộng đồng.`;
  const timeError = matchmakingTimeError(date, start, end);
  const conflict = matchScheduleConflict(matches, date, start, end);
  const stepError = (key: MatchSetupStep) =>
    key === 'TEAM' ? teamError : key === 'TIME' ? timeError : '';
  const sportName = sportOptions.find((s) => s.value === sport)?.label ?? sport;
  const summary = (key: MatchSetupStep) =>
    key === 'SPORT'
      ? `${sportName} · ${selectedFormat.label}`
      : key === 'TEAM'
        ? representsClub
          ? managed.find((m) => m.club.clubId === representedClub)?.club.name
          : `${partners.length + 1}/${size} người`
        : key === 'TIME'
          ? `${formatDate(date)} · ${start}–${end}`
          : `${matchmakingSkills.find((s) => s.value === skill)?.label} · ELO ${elo}`;
  const changeSport = (value: SportType) => {
    const next = matchmakingDefaults(profiles.find((p) => p.sportType === value));
    setSport(value);
    setFormat(sportFormats[value][0].value);
    setPartners([]);
    setTeamSource(null);
    setMemberClubId('');
    setClubId('');
    setSkill(next.skill);
    setElo(next.elo);
    setRadius(String(next.radius));
    setPlayStyle(next.style);
    setLocation(next.location);
    setDate(next.date);
    setStart(next.start);
    setEnd(next.end);
    setTimezone(next.timezone);
    setError('');
  };
  const choosePartners = (ids: string[]) =>
    setPartners((current) =>
      ids.map(
        (userId) =>
          current.find((p) => p.userId === userId) ?? {
            userId,
            clubId: source === 'CLUB_MEMBERS' ? memberClub : null,
          },
      ),
    );
  const submit = async () => {
    setError('');
    for (const key of steps) {
      const message = stepError(key);
      if (message) {
        goToStep(key);
        setError(message);
        return;
      }
    }
    if (conflict) {
      goToStep('TIME');
      setError(
        'Khung giờ này đang bị giữ. Chọn giờ không trùng trận đã chốt và chừa 1 giờ trước/sau trận.',
      );
      return;
    }
    if (!eloDifference.trim()) {
      setError('Nhập chênh lệch ELO tối đa.');
      return;
    }
    try {
      if (!user) throw new Error('Đăng nhập để tìm đối thủ.');
      let point = location;
      if (!point) {
        setLocating(true);
        if (!(await Location.requestForegroundPermissionsAsync()).granted)
          throw new Error(
            'Cho phép vị trí hoặc quay lại bước Thời gian & nơi chơi để chọn địa chỉ.',
          );
        const result = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        point = {
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          label: 'Vị trí thiết bị',
          accuracyKm: null,
        };
        setLocation(point);
      }
      const request = buildMatchmakingRequest(
        user,
        {
          sport,
          format,
          date,
          start,
          end,
          timezone,
          skill,
          style: playStyle,
          elo,
          eloDifference: Number(eloDifference),
          radius: Number(radius),
          location: point,
          mode,
          partners,
          representsClub,
          clubId: representedClub,
          allowedClubIds: managed.map((m) => m.club.clubId),
        },
        profile,
      );
      await onSubmit(request);
    } catch (e) {
      setError(getErrorMessage(e));
      onStepChange();
    } finally {
      setLocating(false);
    }
  };
  const fold = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .toLowerCase();
  return (
    <Card style={styles.card}>
      <View style={styles.heading}>
        <View style={{ flex: 1 }}>
          <Title>Thiết lập kèo</Title>
          <Text style={styles.helper}>
            Bước {index + 1}/{steps.length} · {matchSetupLabels[step]}
          </Text>
        </View>
        {profile ? <StatusBadge label="Đã dùng hồ sơ" tone="success" /> : null}
      </View>
      <View style={styles.stepper}>
        {steps.map((key, i) => {
          const disabled =
            busy || locating || (i > index && steps.slice(0, i).some((k) => !!stepError(k)));
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={`Bước ${i + 1}: ${matchSetupLabels[key]}`}
              accessibilityState={{ selected: i === index, disabled }}
              disabled={disabled}
              onPress={() => {
                goToStep(key);
                setError('');
              }}
              style={styles.step}
            >
              <View style={[styles.stepBar, i <= index && styles.activeBar]} />
              <Text style={[styles.stepNumber, i <= index && styles.selectedText]}>
                {i < index ? '✓' : i + 1}
              </Text>
              <Text style={[styles.stepLabel, i === index && styles.selectedText]}>
                {{ SPORT: 'Môn', TEAM: 'Đồng đội', TIME: 'Thời gian', PREFS: 'Tiêu chí' }[key]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.summary}>{summary(step)}</Text>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {step === 'SPORT' ? (
        <>
          <Text style={styles.label}>Môn thể thao</Text>
          <View style={styles.grid}>
            {(
              [
                'BADMINTON',
                'PICKLEBALL',
                'TENNIS',
                'FOOTBALL',
                'BASKETBALL',
                'VOLLEYBALL',
              ] as SportType[]
            ).map((value) => (
              <Choice
                key={value}
                label={sportOptions.find((s) => s.value === value)!.label}
                selected={sport === value}
                onPress={() => changeSport(value)}
              />
            ))}
          </View>
          <Text style={styles.label}>Hình thức thi đấu</Text>
          <View style={styles.grid}>
            {formats.map((f) => (
              <Choice
                key={f.value}
                label={f.label}
                helper={f.helper}
                selected={format === f.value}
                onPress={() => {
                  setFormat(f.value);
                  setPartners((p) => p.slice(0, f.size - 1));
                  if (f.size <= 2 && source === 'CLUB_SIDE') setTeamSource(null);
                  setError('');
                }}
              />
            ))}
          </View>
          {!profile ? (
            <Text style={styles.helper}>
              Chưa có hồ sơ môn này? Bạn có thể chọn trình độ và tiếp tục ở bước Tiêu chí ghép.
            </Text>
          ) : null}
        </>
      ) : null}
      {step === 'TEAM' ? (
        <>
          <Text style={styles.label}>Đồng đội đi cùng</Text>
          <RemoteState remote={clubs}>
            <SegmentedControl
              value={source}
              onChange={(value) => {
                setTeamSource(value);
                setQuery('');
                setError('');
              }}
              options={[
                { value: 'CLUB_MEMBERS', label: 'Thành viên CLB' },
                { value: 'FRIENDS', label: 'Bạn bè' },
                ...(managed.length ? [{ value: 'CLUB_SIDE' as const, label: 'Đại diện CLB' }] : []),
                { value: 'CALL', label: 'Đăng tìm người' },
              ]}
            />
          </RemoteState>
          {representsClub ? (
            <>
              <SegmentedControl
                value={representedClub}
                onChange={setClubId}
                options={managed.map((m) => ({ value: m.club.clubId, label: m.club.name }))}
              />
              <Copy>
                Ghép CLB đấu CLB. Chủ hoặc quản lý xác nhận, đặt sân và nhập tỷ số thay cả đội.
              </Copy>
            </>
          ) : (
            <>
              <View style={styles.team}>
                <Avatar name={user?.fullName || user?.username || 'Bạn'} size={34} />
                <Text style={styles.label}>{user?.fullName || user?.username} · Người dẫn đội</Text>
              </View>
              {partners.map((p) => (
                <PrimaryButton
                  key={p.userId}
                  label={`${people[p.userId]?.name ?? 'Đồng đội'} · Bỏ chọn`}
                  variant="secondary"
                  onPress={() => setPartners((v) => v.filter((x) => x.userId !== p.userId))}
                />
              ))}
              <Copy>
                Đội của bạn: {partners.length + 1}/{size} người
              </Copy>
              {source === 'CLUB_MEMBERS' ? (
                sportClubs.length ? (
                  <>
                    <SegmentedControl
                      value={memberClub}
                      onChange={(id) => {
                        setMemberClubId(id);
                        setPartners((v) => v.filter((p) => !p.clubId || p.clubId === id));
                      }}
                      options={sportClubs.map((m) => ({
                        value: m.club.clubId,
                        label: m.club.name,
                      }))}
                    />
                    <ClubTeammates
                      key={memberClub}
                      clubId={memberClub}
                      selected={partners.map((p) => p.userId)}
                      limit={size - 1}
                      onChange={choosePartners}
                    />
                  </>
                ) : (
                  <Copy>Bạn chưa tham gia CLB cùng môn. Chọn Bạn bè hoặc đăng tìm người.</Copy>
                )
              ) : null}
              {source === 'FRIENDS' ? (
                <RemoteState remote={friends}>
                  <FormField label="Tìm bạn bè" value={query} onChangeText={setQuery} />
                  {friends.data
                    ?.filter((p) => fold(p.name).includes(fold(query)))
                    .map((p) => (
                      <PrimaryButton
                        key={p.id}
                        label={`${partners.some((x) => x.userId === p.id) ? '✓ ' : ''}${p.name}`}
                        variant="secondary"
                        disabled={
                          !partners.some((x) => x.userId === p.id) && partners.length >= size - 1
                        }
                        onPress={() =>
                          choosePartners(
                            partners.some((x) => x.userId === p.id)
                              ? partners.filter((x) => x.userId !== p.id).map((x) => x.userId)
                              : [...partners.map((x) => x.userId), p.id],
                          )
                        }
                      />
                    ))}
                  {!friends.data?.length ? (
                    <Copy>Bạn chưa có bạn bè trên GOAT Sports. Hãy thử Đăng tìm người.</Copy>
                  ) : null}
                </RemoteState>
              ) : null}
              {source === 'CALL' ? (
                <>
                  <Copy>
                    Thiếu người? Đăng bài tuyển người chơi cùng môn và hình thức. Người quan tâm sẽ
                    nhắn tin; kết bạn xong thì quay lại chọn đồng đội.
                  </Copy>
                  <PrimaryButton
                    label="Đăng tìm người chơi"
                    onPress={() =>
                      router.push({
                        pathname: '/player/feed',
                        params: { compose: 'find-players', sportType: sport, format },
                      })
                    }
                  />
                </>
              ) : null}
            </>
          )}
        </>
      ) : null}
      {step === 'TIME' ? (
        <>
          <Text style={styles.label}>Khung giờ rảnh</Text>
          <MatchScheduleFields
            date={date}
            start={start}
            end={end}
            onDate={setDate}
            onStart={setStart}
            onEnd={setEnd}
          />
          <Copy>Trận đấu là một khung giờ của sân nằm trong phần rảnh chung của hai bên.</Copy>
          <Text style={styles.label}>Nơi chơi</Text>
          <HomeLocationPicker
            value={location}
            onChange={setLocation}
            restoreSaved={false}
            rememberSelection={false}
          />
          {!location ? (
            <Text style={styles.helper}>
              Chưa có vị trí · Sẽ xin quyền định vị khi bắt đầu tìm. Bạn cũng có thể chọn địa chỉ
              trước.
            </Text>
          ) : null}
          <FormField
            label="Phạm vi tìm đối thủ (km)"
            value={radius}
            onChangeText={setRadius}
            keyboardType="numeric"
            helper="Từ 2 đến 50 km quanh nơi chơi"
          />
        </>
      ) : null}
      {step === 'PREFS' ? (
        <>
          <Text style={styles.label}>Trình độ{profile ? ' (theo hồ sơ)' : ''}</Text>
          <View style={styles.grid}>
            {matchmakingSkills.map((s) => (
              <Choice
                key={s.value}
                label={s.label}
                helper={s.helper}
                selected={skill === s.value}
                disabled={!!profile}
                onPress={() => {
                  setSkill(s.value);
                  setElo(s.elo);
                }}
              />
            ))}
          </View>
          <FormField
            label="ELO hiện tại"
            value={String(elo)}
            editable={false}
            helper={
              profile ? 'Theo hồ sơ thi đấu của môn đã chọn' : 'Điểm khởi đầu theo trình độ đã chọn'
            }
          />
          <FormField
            label="Chênh lệch ELO tối đa"
            value={eloDifference}
            onChangeText={setEloDifference}
            keyboardType="numeric"
            helper="Từ 0 đến 2.000 ELO"
          />
          <Text style={styles.label}>Phong cách chơi</Text>
          <View style={styles.grid}>
            {matchmakingStyles.map((s) => (
              <Choice
                key={s.value}
                label={s.label}
                helper={s.helper}
                selected={playStyle === s.value}
                onPress={() => setPlayStyle(s.value)}
              />
            ))}
          </View>
          <Text style={styles.label}>Cách chọn đối thủ</Text>
          <View style={styles.grid}>
            <Choice
              label="AI tự chọn"
              helper="Tự động ghép người"
              selected={mode === 'AI'}
              onPress={() => setMode('AI')}
            />
            <Choice
              label="Tôi sẽ chọn"
              helper="Xem Top đối thủ và lý do"
              selected={mode === 'MANUAL'}
              onPress={() => setMode('MANUAL')}
            />
          </View>
          <Copy>
            {sportName} · {selectedFormat.label} · {formatDate(date)} · {start}–{end}
          </Copy>
        </>
      ) : null}
      {conflict ? (
        <Text style={styles.error}>
          Khung giờ này đang bị giữ: {formatDate(conflict.playDate)} ·{' '}
          {formatTime(conflict.startTime)}–{formatTime(conflict.endTime)}. Chừa 1 giờ trước/sau trận
          đã chốt.
        </Text>
      ) : null}
      <View style={styles.footer}>
        {index > 0 ? (
          <PrimaryButton
            label="Bước trước"
            variant="ghost"
            disabled={busy || locating}
            onPress={() => {
              goToStep(steps[index - 1]);
              setError('');
            }}
          />
        ) : null}
        <View style={{ flex: 1, minWidth: 120 }}>
          <PrimaryButton
            label={index === steps.length - 1 ? 'Tìm đối thủ' : 'Tiếp tục'}
            loading={busy || locating}
            onPress={() => {
              if (index === steps.length - 1) {
                void submit();
                return;
              }
              const message = stepError(step);
              if (message) {
                setError(message);
                return;
              }
              setError('');
              goToStep(steps[index + 1]);
            }}
          />
        </View>
      </View>
    </Card>
  );
}

export function MatchCriteriaCard({ model }: { model: MatchModel | null }) {
  const styles = useThemedStyles(createStyles);
  const criteria = matchmakingCriteria(model),
    max = Math.max(1, ...criteria.map((c) => c.weight));
  return (
    <Card style={styles.card}>
      <Text style={styles.eyebrow}>
        {model?.mode === 'LEARNED' ? 'MÔ HÌNH HỌC MÁY' : 'TRỌNG SỐ MẶC ĐỊNH'}
      </Text>
      <Title>AI chọn đối thủ thế nào?</Title>
      <Copy>
        {model?.mode === 'LEARNED'
          ? `Mô hình học từ ${model.trainedSamples ?? model.samples} kèo đã có kết quả để xếp hạng đối thủ phù hợp.`
          : 'Mỗi ứng viên được chấm trên bảy tiêu chí, cộng theo trọng số dưới đây.'}
      </Copy>
      {model?.mode === 'LEARNED' && model.auc != null ? (
        <Copy>
          Độ chính xác (AUC) {model.auc.toFixed(2)}
          {model.version ? ` · Bản ${model.version}` : ''}
        </Copy>
      ) : null}
      {criteria.map((c) => (
        <View key={c.key} style={{ gap: 5 }}>
          <View style={styles.heading}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{c.label}</Text>
              <Text style={styles.helper}>{c.helper}</Text>
            </View>
            <Text style={styles.selectedText}>{Math.round(c.weight)}%</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${(c.weight * 100) / max}%` }]} />
          </View>
        </View>
      ))}
    </Card>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: { gap: 14, padding: 16 },
    heading: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    label: { fontFamily: fonts.bold, color: colors.text, fontSize: 13, lineHeight: 21 },
    helper: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: 11, lineHeight: 19 },
    summary: { fontFamily: fonts.semibold, color: colors.primary, fontSize: 12, lineHeight: 21 },
    error: { fontFamily: fonts.regular, color: colors.danger, fontSize: 12, lineHeight: 21 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choice: {
      width: '48%',
      flexGrow: 1,
      minHeight: 70,
      padding: 10,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      justifyContent: 'center',
      gap: 3,
    },
    choiceSelected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
    choiceLabel: { fontFamily: fonts.bold, color: colors.text, fontSize: 12, lineHeight: 20 },
    selectedText: { color: colors.primary, fontFamily: fonts.bold },
    stepper: { flexDirection: 'row', gap: 6 },
    step: { flex: 1, minWidth: 0, alignItems: 'center', gap: 5, minHeight: 64 },
    stepBar: { width: '100%', height: 3, backgroundColor: colors.border, borderRadius: 4 },
    activeBar: { backgroundColor: colors.primary },
    stepNumber: { fontFamily: fonts.bold, color: colors.textMuted, fontSize: 13, paddingTop: 3 },
    stepLabel: {
      fontFamily: fonts.semibold,
      color: colors.textMuted,
      fontSize: 10,
      textAlign: 'center',
      lineHeight: 16,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 14,
      flexWrap: 'wrap',
    },
    team: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
    eyebrow: { fontFamily: fonts.bold, color: colors.primary, fontSize: 11, letterSpacing: 1 },
    track: { height: 4, backgroundColor: colors.surfaceMuted, borderRadius: 4, overflow: 'hidden' },
    bar: { height: 4, backgroundColor: colors.primary, borderRadius: 4 },
  });
