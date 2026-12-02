import type { MatchSession } from './community';

export function matchProgress(match: MatchSession) {
  const offline = !!match.proposal?.offlineBooking;
  const steps = offline
    ? ['Ghép đối thủ', 'Xác nhận', 'Chọn sân', 'Chốt sân', 'Kết quả']
    : ['Ghép đối thủ', 'Xác nhận', 'Chọn sân', 'Đặt cọc', 'Check-in', 'Kết quả'];
  const statusStep: Record<string, number> = {
    PROPOSED: 0,
    ACCEPTED_BY_ONE: 0,
    ACCEPTED: 1,
    VENUE_SELECTED: 2,
    BOOKING_PENDING: 3,
    CONFIRMED: 3,
    CHECKED_IN: 4,
    RESULT_PENDING: 4,
    DISPUTED: 4,
    COMPLETED: 5,
  };
  const raw = statusStep[match.status] ?? 0;
  const step = offline && raw >= 4 ? raw - 1 : raw;
  const next =
    match.status === 'CONFIRMED' ||
    (offline && ['RESULT_PENDING', 'DISPUTED'].includes(match.status));
  return { steps, step, current: Math.min(steps.length - 1, step + (next ? 1 : 0)) };
}

export function canSubmitMatchResult(match: MatchSession, now = Date.now()) {
  const phase =
    ['CHECKED_IN', 'RESULT_PENDING', 'DISPUTED'].includes(match.status) ||
    (match.status === 'CONFIRMED' && !!match.proposal?.offlineBooking);
  const end = Date.parse(`${match.playDate}T${match.endTime}`);
  const deadline = match.resultDeadlineAt ? Date.parse(match.resultDeadlineAt) : Infinity;
  return phase && Number.isFinite(end) && now >= end && now <= deadline;
}
