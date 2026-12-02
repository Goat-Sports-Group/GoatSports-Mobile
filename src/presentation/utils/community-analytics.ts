export const weekdays = [
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
  'Chủ nhật',
];
export function changeOf(current: number, previous: number): string | null {
  if (previous === 0) return current === 0 ? 'Như kỳ trước' : null;
  const change = ((current - previous) / previous) * 100;
  if (Math.abs(change) < 0.05) return 'Như kỳ trước';
  return `${change > 0 ? '+' : '−'}${Math.abs(change).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}% so với kỳ trước`;
}
export function heatLevel(count: number, max: number) {
  return count <= 0 || max <= 0 ? 0 : Math.min(5, Math.max(1, Math.ceil((count / max) * 5)));
}
export function analyticsRange(days: number, now = new Date()) {
  const from = new Date(now);
  from.setDate(from.getDate() - days + 1);
  const iso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return { fromDate: iso(from), toDate: iso(now) };
}
