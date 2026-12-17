/** Calendar dates are local days, never UTC timestamps. */
export function calendarDate(value: Date) {
  return `${String(value.getFullYear()).padStart(4, '0')}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

export function parseCalendarDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isFinite(date.getTime()) && calendarDate(date) === value ? date : null;
}

export function calendarDateLabel(value: string) {
  return parseCalendarDate(value)
    ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}`
    : '';
}

export function calendarDateAllowed(value: string, min?: string, max?: string) {
  return !!parseCalendarDate(value) && (!min || value >= min) && (!max || value <= max);
}

export function calendarPeriodAllowed(start: string, end: string, min?: string, max?: string) {
  return (!min || end >= min) && (!max || start <= max);
}

export function calendarMonth(value?: string, min?: string, max?: string, now = new Date()) {
  let date = parseCalendarDate(value) ?? now;
  if (min && calendarDate(date) < min) date = parseCalendarDate(min) ?? date;
  if (max && calendarDate(date) > max) date = parseCalendarDate(max) ?? date;
  return new Date(date.getFullYear(), date.getMonth(), 1, 12);
}

export function calendarDays(month: Date) {
  const offset = (month.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(month.getFullYear(), month.getMonth(), index - offset + 1, 12);
    return {
      value: calendarDate(day),
      day: day.getDate(),
      inMonth: day.getMonth() === month.getMonth(),
    };
  });
}
