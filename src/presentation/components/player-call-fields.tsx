import type { PostDraft } from '@/application';
import { FormField, PrimaryButton, SegmentedControl } from './ui';
import { DateField } from './date-field';
import { TimeField } from './time-field';
import { Copy, sportOptions, today } from './feature-ui';
import { sportFormats } from '@/application/sport-formats';
import { useCallback, useState } from 'react';
import { PlayerCallVenuePicker } from './player-call-venue-picker';
import { useApplication } from '../providers/application-provider';
import { RemoteState, useRemote } from './remote-data';
export function PlayerCallFields({
  value,
  onChange,
}: {
  value: PostDraft['playerCall'];
  onChange: (value: PostDraft['playerCall']) => void;
}) {
  const { social } = useApplication();
  const enabled = !!value;
  const [pickingVenue, setPickingVenue] = useState(false);
  const clubs = useRemote(
    useCallback(
      () => (enabled ? social.workspace.myClubs() : Promise.resolve([])),
      [enabled, social],
    ),
  );
  const managed =
    clubs.data?.filter(
      (m) =>
        m.status === 'ACTIVE' &&
        ['OWNER', 'ADMIN'].includes(m.role) &&
        m.club.sportType === value?.sport &&
        m.club.active !== false &&
        !m.club.disbandedAt,
    ) ?? [];
  return (
    <>
      <PrimaryButton
        label={value ? 'Bỏ bài tuyển người' : 'Thêm thông tin tìm người chơi'}
        variant="secondary"
        onPress={() =>
          onChange(
            value
              ? null
              : {
                  sport: 'BADMINTON',
                  playFormat: null,
                  playDate: today(),
                  startTime: '18:00',
                  endTime: '20:00',
                  location: '',
                  slots: 1,
                  skillNote: null,
                  clubId: null,
                  venue: null,
                },
          )
        }
      />
      {value ? (
        <>
          <SegmentedControl
            value={value.sport}
            onChange={(sport) => onChange({ ...value, sport, playFormat: null, clubId: null })}
            options={sportOptions}
          />
          <SegmentedControl
            value={value.playFormat ?? ''}
            onChange={(playFormat) => onChange({ ...value, playFormat: playFormat || null })}
            options={[{ value: '', label: 'Mọi thể thức' }, ...sportFormats[value.sport]]}
          />
          <RemoteState remote={clubs}>
            <SegmentedControl
              value={value.clubId ?? ''}
              onChange={(clubId) => onChange({ ...value, clubId: clubId || null })}
              options={[
                { value: '', label: 'Tuyển cho cá nhân' },
                ...managed.map((m) => ({ value: m.club.clubId, label: m.club.name })),
              ]}
            />
          </RemoteState>
          <DateField
            label="Ngày chơi"
            value={value.playDate}
            clearable={false}
            onChange={(playDate) => onChange({ ...value, playDate })}
          />
          <TimeField
            label="Giờ bắt đầu"
            value={value.startTime}
            onChange={(startTime) => onChange({ ...value, startTime })}
          />
          <TimeField
            label="Giờ kết thúc"
            value={value.endTime}
            onChange={(endTime) => onChange({ ...value, endTime })}
          />
          <FormField
            label="Địa điểm"
            value={value.location}
            onChangeText={(location) => onChange({ ...value, location })}
          />
          {value.venue ? (
            <>
              <Copy>
                Sân đã chọn: {value.venue.name} ·{' '}
                {value.venue.kind === 'PARTNER' ? 'Đặt online' : 'Sân ngoài hệ thống'}
              </Copy>
              <PrimaryButton
                label="Bỏ sân đã chọn"
                variant="ghost"
                onPress={() => onChange({ ...value, venue: null })}
              />
            </>
          ) : null}
          <PrimaryButton
            label="Chọn sân trên bản đồ"
            variant="secondary"
            onPress={() => setPickingVenue(true)}
          />
          {pickingVenue ? (
            <PlayerCallVenuePicker
              sport={value.sport}
              onClose={() => setPickingVenue(false)}
              onSelect={(venue) =>
                onChange({ ...value, venue, location: value.location.trim() || venue.name })
              }
            />
          ) : null}
          <FormField
            label="Số người cần tìm"
            value={Number.isFinite(value.slots) ? String(value.slots) : ''}
            keyboardType="numeric"
            onChangeText={(slots) => onChange({ ...value, slots: Number(slots) })}
          />
          <FormField
            label="Yêu cầu trình độ (tùy chọn)"
            value={value.skillNote ?? ''}
            onChangeText={(skillNote) => onChange({ ...value, skillNote: skillNote || null })}
          />
        </>
      ) : null}
    </>
  );
}
