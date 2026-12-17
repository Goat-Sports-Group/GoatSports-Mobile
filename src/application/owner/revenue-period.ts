import { validVenueDate, venueLocalDate } from '../venue-detail';

export type RevenuePreset = 'today' | 'week' | 'month' | 'quarter' | 'year';
export function revenuePeriod(preset: RevenuePreset, now = new Date()) {
  const year = now.getFullYear(),
    month = now.getMonth(),
    day = now.getDate();
  let start = new Date(year, month, day),
    end = new Date(start);
  if (preset === 'week') {
    start = new Date(year, month, day - ((now.getDay() + 6) % 7));
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  } else if (preset === 'month') {
    start = new Date(year, month, 1);
    end = new Date(year, month + 1, 0);
  } else if (preset === 'quarter') {
    const firstMonth = Math.floor(month / 3) * 3;
    start = new Date(year, firstMonth, 1);
    end = new Date(year, firstMonth + 3, 0);
  } else if (preset === 'year') {
    start = new Date(year, 0, 1);
    end = new Date(year, 11, 31);
  }
  return { fromDate: venueLocalDate(start), toDate: venueLocalDate(end) };
}
export function validRevenuePeriod(from: string, to: string) {
  return (
    validVenueDate(from) &&
    validVenueDate(to) &&
    from <= to &&
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000 < 366
  );
}
