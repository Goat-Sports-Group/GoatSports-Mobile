import { TimeSlotStatus, type TimeSlot, type Venue, type VenueFacilityLayoutItem } from '@/domain';
import { ApplicationError } from './errors';
import type { CreateBookingRequest } from './dto';

export function venueLocalDate(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function validVenueDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return Number.isFinite(date.getTime()) && venueLocalDate(date) === value;
}
export function addVenueDays(value: string, days: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return venueLocalDate(date);
}
export function venueBookingDate(value: string | undefined, now = new Date()) {
  const today = venueLocalDate(now);
  return value && validVenueDate(value) && value >= today && value <= addVenueDays(today, 30)
    ? value
    : today;
}
export function venueBookingDates(selected: string, now = new Date()) {
  const today = venueLocalDate(now),
    max = addVenueDays(today, 30);
  const start = [today, addVenueDays(selected, -2)].sort().at(-1)!;
  const base = start > addVenueDays(max, -4) ? addVenueDays(max, -4) : start;
  return Array.from({ length: 5 }, (_, i) => addVenueDays(base, i));
}
function minutes(value: string, end = false) {
  if (!/^\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)) return NaN;
  const [h, m] = value.split(':').map(Number);
  return h >= 0 && (h < 24 || (end && h === 24 && m === 0)) && m >= 0 && m < 60 ? h * 60 + m : NaN;
}
export function venueSlotPast(slot: TimeSlot, date: string, now = new Date()) {
  const day = slot.date || date;
  return (
    day < venueLocalDate(now) ||
    (day === venueLocalDate(now) &&
      minutes(slot.startTime) <= now.getHours() * 60 + now.getMinutes())
  );
}
export function venueSlotAvailable(slot: TimeSlot, date: string, now = new Date()) {
  const start = minutes(slot.startTime),
    end = minutes(slot.endTime, true);
  return (
    slot.status === TimeSlotStatus.AVAILABLE &&
    !slot.tournamentId &&
    (!slot.date || slot.date === date) &&
    Number.isFinite(start) &&
    Number.isFinite(end) &&
    end > start &&
    !venueSlotPast(slot, date, now)
  );
}
export function venueSlotLabel(slot: TimeSlot, date: string, now = new Date()) {
  if (venueSlotPast(slot, date, now)) return 'Đã qua';
  if (slot.tournamentId) return 'Giải đấu';
  return (
    (
      {
        AVAILABLE: 'Còn trống',
        LOCKED: 'Đang giữ chỗ',
        BOOKED: 'Đã đặt',
        MAINTENANCE: 'Bảo trì',
        TOURNAMENT: 'Giải đấu',
      } as Record<string, string>
    )[slot.status] ?? 'Không khả dụng'
  );
}
export function venueSlotEstimate(slot: TimeSlot) {
  const hours = (minutes(slot.endTime, true) - minutes(slot.startTime)) / 60;
  return {
    hours,
    total:
      Number.isFinite(hours) &&
      hours > 0 &&
      slot.pricePerHour != null &&
      Number.isFinite(slot.pricePerHour) &&
      slot.pricePerHour >= 0
        ? Math.round(hours * slot.pricePerHour)
        : null,
  };
}
export function venueBookingRequest(
  venue: Venue,
  courtId: string,
  date: string,
  slot: TimeSlot,
  matchmakingSessionId?: string,
  now = new Date(),
): CreateBookingRequest {
  if (!venue.active) throw new ApplicationError('Cơ sở đang tạm ngưng nhận đặt sân.');
  const court = venue.courts?.find((c) => c.venueCourtId === courtId);
  if (!court?.active)
    throw new ApplicationError('Sân thi đấu đang tạm ngưng. Vui lòng chọn sân khác.');
  if (
    !validVenueDate(date) ||
    date < venueLocalDate(now) ||
    date > addVenueDays(venueLocalDate(now), 30)
  )
    throw new ApplicationError('Chọn ngày chơi trong 30 ngày tới.');
  if (slot.venueCourtId !== courtId || !venueSlotAvailable(slot, date, now))
    throw new ApplicationError('Khung giờ không còn khả dụng. Vui lòng chọn lại.');
  if (venueSlotEstimate(slot).total == null)
    throw new ApplicationError('Chưa có giá hợp lệ cho khung giờ này. Vui lòng liên hệ sân.');
  return {
    venueCourtId: courtId,
    playDate: date,
    startTime: slot.startTime,
    endTime: slot.endTime,
    matchmakingSessionId: matchmakingSessionId || undefined,
  };
}
export function venueBasicFacilities(items: VenueFacilityLayoutItem[] | null | undefined) {
  let wc = false;
  return (items ?? []).flatMap((item) => {
    if (item.type === 'WC') {
      if (wc) return [];
      wc = true;
      return [{ ...item, label: 'WC' }];
    }
    return ['LOCKER', 'PARKING', 'CAFE'].includes(item.type) ||
      /phòng tắm|phòng thay đồ/i.test(item.label)
      ? [item]
      : [];
  });
}
export function venueFullAddress(venue: Venue) {
  return venue.address || [venue.ward, venue.district, venue.city].filter(Boolean).join(', ');
}
export function venueDetailReturnPath(
  venueId: string,
  date: string,
  courtId?: string,
  timeSlotId?: string,
  matchmakingSessionId?: string,
) {
  const query = new URLSearchParams({ date });
  if (courtId) query.set('courtId', courtId);
  if (timeSlotId) query.set('timeSlotId', timeSlotId);
  if (matchmakingSessionId) query.set('matchmakingSessionId', matchmakingSessionId);
  return `/player/venues/${encodeURIComponent(venueId)}?${query}`;
}
