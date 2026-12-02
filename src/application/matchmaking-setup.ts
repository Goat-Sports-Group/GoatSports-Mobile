import { ApplicationError } from './errors';
import { validCoordinates } from './home-location';
import type { MatchSession, SkillLevel, SportType } from './community';
import type { User } from '@/domain';
import type { SportProfile } from './client-features';
import type { MatchModel } from './social-features';
import { sportFormats } from './sport-formats';

export const matchmakingSkills = [
  { value: 'BEGINNER', label: 'Mới chơi', helper: 'Dưới 6 tháng', elo: 1000 },
  { value: 'INTERMEDIATE', label: 'Trung bình', helper: '6 tháng – 2 năm', elo: 1200 },
  { value: 'ADVANCED', label: 'Khá', helper: '2 – 5 năm', elo: 1500 },
  { value: 'PRO', label: 'Nâng cao', helper: 'Trên 5 năm', elo: 1800 },
] as const;
export const matchmakingStyles = [
  { value: 'BALANCED', label: 'Cân bằng', helper: 'Vui và cạnh tranh vừa đủ' },
  { value: 'FAIR_PLAY', label: 'Fair-play', helper: 'Ưu tiên tinh thần thể thao' },
  { value: 'COMPETITIVE', label: 'Cạnh tranh', helper: 'Thi đấu nghiêm túc' },
] as const;
export type MatchPlayStyle = (typeof matchmakingStyles)[number]['value'];
export type MatchSelectionMode = 'AI' | 'MANUAL';
export type MatchSetupStep = 'SPORT' | 'TEAM' | 'TIME' | 'PREFS';
export const matchSetupLabels: Record<MatchSetupStep, string> = {
  SPORT: 'Môn & hình thức',
  TEAM: 'Đồng đội',
  TIME: 'Thời gian & nơi chơi',
  PREFS: 'Tiêu chí ghép',
};
export const matchSetupSteps = (size: number): MatchSetupStep[] =>
  size > 1 ? ['SPORT', 'TEAM', 'TIME', 'PREFS'] : ['SPORT', 'TIME', 'PREFS'];

const localDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function matchmakingDefaults(profile?: SportProfile, now = new Date()) {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const next = (profile?.availabilities ?? [])
    .filter((s) => s.active && days.includes(s.dayOfWeek))
    .map((slot) => {
      let ahead = (days.indexOf(slot.dayOfWeek) - now.getDay() + 7) % 7;
      if (
        ahead === 0 &&
        slot.startTime.slice(0, 5) <=
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      )
        ahead = 7;
      const date = new Date(now);
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + ahead);
      return { slot, date };
    })
    .sort(
      (a, b) =>
        a.date.getTime() - b.date.getTime() || a.slot.startTime.localeCompare(b.slot.startTime),
    )[0];
  return {
    skill: profile?.skillLevel ?? 'INTERMEDIATE',
    elo: profile?.eloRating ?? 1200,
    radius: Math.max(2, Math.min(50, Math.round(profile?.playRadiusKm || 10))),
    style: (matchmakingStyles.some((s) => s.value === profile?.playStyle)
      ? profile!.playStyle
      : 'BALANCED') as MatchPlayStyle,
    date: next ? localDate(next.date) : localDate(tomorrow),
    start: next?.slot.startTime.slice(0, 5) ?? '18:00',
    end: next?.slot.endTime.slice(0, 5) ?? '20:00',
    timezone: next?.slot.timezone || 'Asia/Ho_Chi_Minh',
    location:
      profile && validCoordinates(profile)
        ? {
            latitude: profile.latitude,
            longitude: profile.longitude,
            label: profile.city ? `Hồ sơ thể thao · ${profile.city}` : 'Từ hồ sơ thể thao',
            accuracyKm: null,
          }
        : null,
  };
}

export function matchmakingTimeError(
  date: string,
  start: string,
  end: string,
  now = new Date(),
): string {
  const day = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(day.getTime()) ||
    day.toISOString().slice(0, 10) !== date
  )
    return 'Chọn ngày chơi hợp lệ.';
  if (date < localDate(now)) return 'Ngày chơi không được nằm trong quá khứ.';
  if (![start, end].every((s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s)))
    return 'Chọn giờ chơi hợp lệ.';
  return end > start ? '' : 'Giờ kết thúc phải sau giờ bắt đầu.';
}

export function matchScheduleConflict(
  matches: MatchSession[],
  date: string,
  start: string,
  end: string,
  now = Date.now(),
) {
  const requestedStart = Date.parse(`${date}T${start}`),
    requestedEnd = Date.parse(`${date}T${end}`);
  if (!Number.isFinite(requestedStart) || requestedEnd <= requestedStart) return null;
  return (
    matches.find((m) => {
      if (!['CONFIRMED', 'CHECKED_IN', 'RESULT_PENDING', 'DISPUTED'].includes(m.status))
        return false;
      const bufferedStart = Date.parse(`${m.playDate}T${m.startTime}`) - 3_600_000;
      const bufferedEnd = Date.parse(`${m.playDate}T${m.endTime}`) + 3_600_000;
      return bufferedEnd > now && requestedStart < bufferedEnd && requestedEnd > bufferedStart;
    }) ?? null
  );
}

export interface MatchmakingSetupDraft {
  sport: SportType;
  format: string;
  date: string;
  start: string;
  end: string;
  timezone: string;
  skill: SkillLevel;
  style: MatchPlayStyle;
  elo: number;
  eloDifference: number;
  radius: number;
  location: { latitude: number; longitude: number };
  mode: MatchSelectionMode;
  partners: { userId: string; clubId?: string | null }[];
  representsClub: boolean;
  clubId?: string;
  allowedClubIds: string[];
}
export function buildMatchmakingRequest(
  user: Pick<User, 'userId' | 'fullName' | 'username' | 'email' | 'avatarUrl'>,
  draft: MatchmakingSetupDraft,
  profile?: SportProfile,
  now = new Date(),
) {
  const timeError = matchmakingTimeError(draft.date, draft.start, draft.end, now);
  if (timeError) throw new ApplicationError(timeError);
  const format = sportFormats[draft.sport]?.find((f) => f.value === draft.format);
  if (!format) throw new ApplicationError('Chọn hình thức thi đấu hợp lệ.');
  const elo = profile?.eloRating ?? draft.elo;
  if (!Number.isFinite(elo) || elo < 0 || elo > 5000)
    throw new ApplicationError('ELO phải nằm trong khoảng từ 0 đến 5.000.');
  if (
    !Number.isFinite(draft.eloDifference) ||
    draft.eloDifference < 0 ||
    draft.eloDifference > 2000
  )
    throw new ApplicationError('Chênh lệch ELO tối đa phải từ 0 đến 2.000.');
  if (!Number.isFinite(draft.radius) || draft.radius < 2 || draft.radius > 50)
    throw new ApplicationError('Phạm vi tìm đối thủ phải từ 2 đến 50 km.');
  if (!validCoordinates(draft.location))
    throw new ApplicationError('Chọn nơi chơi hoặc cho phép truy cập vị trí.');
  if (
    !matchmakingStyles.some((s) => s.value === draft.style) ||
    !matchmakingSkills.some((s) => s.value === draft.skill) ||
    !['AI', 'MANUAL'].includes(draft.mode)
  )
    throw new ApplicationError('Kiểm tra tiêu chí ghép trận.');
  const partners = draft.partners;
  if (draft.representsClub) {
    if (format.size <= 2 || !draft.clubId || !draft.allowedClubIds.includes(draft.clubId))
      throw new ApplicationError('Chọn CLB cùng môn mà bạn có quyền đại diện.');
  } else if (
    partners.length !== format.size - 1 ||
    new Set(partners.map((p) => p.userId)).size !== partners.length ||
    partners.some((p) => !p.userId || p.userId === user.userId)
  )
    throw new ApplicationError(`Chọn đúng ${format.size - 1} đồng đội đi cùng.`);
  const teammateClubs = [...new Set(partners.map((p) => p.clubId).filter(Boolean))];
  if (!draft.representsClub && teammateClubs.length > 1)
    throw new ApplicationError('Chọn đồng đội từ cùng một CLB hoặc từ bạn bè.');
  return {
    playerName: user.fullName || user.username || user.email,
    playerAvatar: user.avatarUrl,
    sportType: draft.sport,
    playFormat: draft.format,
    skillLevel: profile?.skillLevel ?? draft.skill,
    eloRating: elo,
    latitude: draft.location.latitude,
    longitude: draft.location.longitude,
    playDate: draft.date,
    startTime: draft.start,
    endTime: draft.end,
    timezone: draft.timezone,
    maxEloDifference: draft.eloDifference,
    maxDistanceKm: draft.radius,
    preferredPositions: profile?.preferredPositions ?? [],
    playStyle: draft.style,
    matchCount: profile?.matchCount ?? 0,
    winRate: profile?.winRate ?? 0,
    selectionMode: draft.mode,
    partnerIds:
      !draft.representsClub && partners.length ? partners.map((p) => p.userId) : undefined,
    teammateClubId: draft.representsClub ? undefined : (teammateClubs[0] ?? undefined),
    clubId: draft.representsClub ? draft.clubId : undefined,
  };
}
export type MatchmakingRequest = ReturnType<typeof buildMatchmakingRequest>;

const criteria = [
  { key: 'eloScore', label: 'ELO theo môn', helper: 'Điểm thi đấu trong đúng môn', weight: 30 },
  { key: 'scheduleScore', label: 'Khung giờ', helper: 'Phần rảnh chung của hai bên', weight: 25 },
  { key: 'distanceScore', label: 'Khoảng cách', helper: 'Ưu tiên đối thủ gần bạn', weight: 15 },
  { key: 'skillScore', label: 'Trình độ', helper: 'Mức kỹ năng trong hồ sơ', weight: 10 },
  { key: 'playStyleScore', label: 'Phong cách', helper: 'Cùng tinh thần thể thao', weight: 10 },
  {
    key: 'positionScore',
    label: 'Vị trí yêu thích',
    helper: 'Vai trò hoặc vị trí thi đấu',
    weight: 5,
  },
  { key: 'experienceScore', label: 'Kinh nghiệm', helper: 'Số trận và tỷ lệ thắng', weight: 5 },
];
export function matchmakingCriteria(model: MatchModel | null) {
  const normalize = (key: string) =>
    key
      .replace(/_/g, '')
      .toLowerCase()
      .replace(/^stylescore$/, 'playstylescore');
  const weights = Object.fromEntries(
    Object.entries(model?.weights ?? {}).map(([key, value]) => [normalize(key), value]),
  );
  return criteria.map((c) => ({
    ...c,
    weight:
      model?.mode === 'LEARNED'
        ? Math.max(0, Math.min(100, Number(weights[normalize(c.key)]) || 0))
        : c.weight,
  }));
}
export function matchStatusLabel(status: string) {
  return (
    (
      {
        PROPOSED: 'Chờ xác nhận',
        ACCEPTED_BY_ONE: 'Một bên đã đồng ý',
        ACCEPTED: 'Hai bên đã đồng ý',
        VENUE_SELECTED: 'Đã chọn sân',
        BOOKING_PENDING: 'Chờ đặt cọc',
        CONFIRMED: 'Đã chốt kèo',
        CHECKED_IN: 'Đã nhận sân',
        RESULT_PENDING: 'Chờ xác nhận kết quả',
        COMPLETED: 'Đã hoàn thành',
        DISPUTED: 'Chưa thống nhất tỷ số',
        REJECTED: 'Đã từ chối',
        EXPIRED: 'Đã hết hạn',
        CANCELLED: 'Đã hủy',
      } as Record<string, string>
    )[status] ?? status
  );
}
