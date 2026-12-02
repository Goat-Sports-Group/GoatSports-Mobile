import {
  canSubmitMatchResult,
  type Booking,
  type ClubActivity,
  type MatchSession,
  type Tournament,
} from '@/application';

const activeMatchStatuses = [
  'PROPOSED',
  'ACCEPTED_BY_ONE',
  'ACCEPTED',
  'VENUE_SELECTED',
  'BOOKING_PENDING',
  'CONFIRMED',
  'CHECKED_IN',
  'RESULT_PENDING',
  'DISPUTED',
];
const matchLabels: Record<string, string> = {
  PROPOSED: 'Chờ phản hồi',
  ACCEPTED_BY_ONE: 'Chờ phản hồi',
  ACCEPTED: 'Đã chấp nhận',
  VENUE_SELECTED: 'Đã chọn sân',
  BOOKING_PENDING: 'Chờ đặt sân',
  CONFIRMED: 'Đã chốt kèo',
  CHECKED_IN: 'Đã nhận sân',
  RESULT_PENDING: 'Chờ kết quả',
  DISPUTED: 'Tỷ số chưa khớp',
};

export function buildPersonalAgenda(input: {
  bookings: Booking[];
  activities: ClubActivity[];
  tournaments: Tournament[];
  match?: MatchSession;
  now: number;
}) {
  const { bookings, activities, tournaments, match, now } = input;
  const activeMatch = match && activeMatchStatuses.includes(match.status) ? match : undefined;
  const agenda = [
    ...bookings
      .filter(
        (booking) =>
          ['CONFIRMED', 'CHECKED_IN', 'PENDING_PAYMENT'].includes(booking.status) &&
          booking.bookingId !== activeMatch?.proposal?.bookingId,
      )
      .map((booking) => ({
        key: `booking:${booking.bookingId}`,
        date: `${booking.playDate}T${booking.startTime}`,
        end: `${booking.playDate}T${booking.endTime}`,
        title: `${booking.venueName || 'Đặt sân'} · ${booking.startTime.slice(0, 5)}–${booking.endTime.slice(0, 5)}`,
        route: `/player/bookings/${encodeURIComponent(booking.bookingId)}`,
      })),
    ...activities.map((activity) => ({
      key: `club:${activity.activityId}`,
      date: activity.startAt,
      end: activity.endAt,
      title: activity.title,
      route: activity.clubId
        ? `/player/clubs/${encodeURIComponent(activity.clubId)}`
        : '/player/clubs?tab=mine',
    })),
    ...tournaments
      .filter((tournament) =>
        ['REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS'].includes(tournament.status),
      )
      .map((tournament) => ({
        key: `tournament:${tournament.tournamentId}`,
        date: `${tournament.startDate}T${tournament.dailyStartTime || '00:00:00'}`,
        end: `${tournament.endDate}T23:59:59`,
        title: tournament.name,
        route: `/player/tournaments/${encodeURIComponent(tournament.tournamentId)}`,
      })),
    ...(activeMatch
      ? [
          {
            key: `match:${activeMatch.sessionId}`,
            date: `${activeMatch.playDate}T${activeMatch.startTime}`,
            end: `${activeMatch.playDate}T${activeMatch.endTime}`,
            title: `Kèo AI · ${matchLabels[activeMatch.status] || 'Đang diễn ra'}`,
            route: `/player/matchmaking?sessionId=${encodeURIComponent(activeMatch.sessionId)}`,
          },
        ]
      : []),
  ];
  return agenda
    .filter((item) => Number.isFinite(Date.parse(item.date)) && Date.parse(item.end) >= now)
    .sort((left, right) => Date.parse(left.date) - Date.parse(right.date))
    .slice(0, 8);
}

export function frequentPlayedVenues(bookings: Booking[], now: number) {
  const venues = new Map<string, { id: string; name: string; count: number; lastPlayed: number }>();
  for (const booking of bookings) {
    const played = Date.parse(`${booking.playDate}T${booking.startTime}`);
    if (
      !booking.venueId ||
      !['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(booking.status) ||
      !Number.isFinite(played) ||
      played > now
    )
      continue;
    const previous = venues.get(booking.venueId);
    venues.set(booking.venueId, {
      id: booking.venueId,
      name: booking.venueName || 'Sân từng chơi',
      count: (previous?.count ?? 0) + 1,
      lastPlayed: Math.max(previous?.lastPlayed ?? 0, played),
    });
  }
  return [...venues.values()].sort((left, right) => right.lastPlayed - left.lastPlayed).slice(0, 4);
}

export function personalBookingTasks(
  bookings: Booking[],
  match: MatchSession | undefined,
  userId: string | undefined,
  now: number,
) {
  const tasks = bookings
    .filter(
      (booking) =>
        booking.status === 'PENDING_PAYMENT' &&
        (!booking.holdExpiresAt || Date.parse(booking.holdExpiresAt) > now),
    )
    .map((booking) => ({
      key: `pay:${booking.bookingId}`,
      title: `Thanh toán cọc · ${booking.venueName || booking.bookingCode}`,
      route: `/player/bookings/${encodeURIComponent(booking.bookingId)}`,
    }));
  if (!match || !userId || !activeMatchStatuses.includes(match.status)) return tasks;
  const mine = match.participants.find(
    (side) =>
      side.participantId === userId ||
      side.members?.some((member) => member.userId === userId) ||
      side.managerIds?.includes(userId),
  );
  const booker = match.proposal?.designatedBookerId === userId;
  let title = '';
  if (
    ['PROPOSED', 'ACCEPTED_BY_ONE'].includes(match.status) &&
    mine &&
    !(match.acceptances ?? []).some(
      (acceptance) => acceptance.participantProfileId === mine.participantProfileId,
    )
  )
    title = 'Đối thủ đang chờ bạn phản hồi';
  else if (match.status === 'ACCEPTED' && booker) title = 'Chọn sân cho kèo';
  else if (['VENUE_SELECTED', 'BOOKING_PENDING'].includes(match.status) && booker)
    title = match.proposal?.offlineBooking
      ? 'Liên hệ sân để chốt kèo'
      : 'Đặt sân và thanh toán cọc';
  else if (canSubmitMatchResult(match, now)) {
    const sideUsers = new Set([
      mine?.participantId,
      ...(mine?.members ?? []).map((member) => member.userId),
      ...(mine?.managerIds ?? []),
    ]);
    const submitted = (match.resultClaims ?? []).some((claim) => sideUsers.has(claim.submittedBy));
    if (match.status === 'DISPUTED' || !submitted)
      title = match.status === 'DISPUTED' ? 'Tỷ số hai bên chưa khớp' : 'Nhập tỷ số trận vừa đấu';
  }
  if (title)
    tasks.unshift({
      key: `match:${match.sessionId}`,
      title,
      route: `/player/matchmaking?sessionId=${encodeURIComponent(match.sessionId)}`,
    });
  return tasks;
}
