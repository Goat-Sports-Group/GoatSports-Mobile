import { View } from 'react-native';
import { DateField } from './date-field';
import { TimeField } from './time-field';
import { calendarDate } from '../utils/calendar-date';

export function DateTimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  let date = value.slice(0, 10),
    time = value.slice(11, 16) || '18:00';
  if (/(Z|[+-]\d{2}:\d{2})$/.test(value)) {
    const parsed = new Date(value);
    if (Number.isFinite(parsed.getTime())) {
      date = calendarDate(parsed);
      time = `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`;
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <DateField
        label={`${label} · Ngày`}
        value={date}
        clearable={false}
        onChange={(day) => onChange(`${day}T${time}`)}
      />
      <TimeField
        label={`${label} · Giờ`}
        value={time}
        onChange={(clock) => onChange(`${date || calendarDate(new Date())}T${clock}`)}
      />
    </View>
  );
}
