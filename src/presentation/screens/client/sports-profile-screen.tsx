import { useCallback, useEffect, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { winRatePercent } from '../../utils/formatters';
import type {
  SkillLevel,
  SportHistory,
  SportProfile,
  SportAvailability,
  SportType,
} from '@/application';
import {
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { ModalPanel } from '../../components/modal-panel';
import {
  Copy,
  dayOptions,
  useFeatureStyles,
  skillOptions,
  sportOptions,
  Title,
  useAction,
} from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';

export function SportsProfileScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { clientFeatures } = useApplication();
  const { run, busy } = useAction();
  const [profiles, setProfiles] = useState<SportProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [sport, setSport] = useState<SportType>('FOOTBALL');
  const [skill, setSkill] = useState<SkillLevel>('INTERMEDIATE');
  const [city, setCity] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [radius, setRadius] = useState('10');
  const [positions, setPositions] = useState('');
  const [style, setStyle] = useState('');
  const [discoverable, setDiscoverable] = useState(true);
  const [days, setDays] = useState<string[]>([]);
  const [availability, setAvailability] = useState<Record<string, SportAvailability>>({});
  const [history, setHistory] = useState<SportHistory[] | null>(null);
  const load = useCallback(async () => {
    try {
      setProfiles(await clientFeatures.getSportProfiles());
    } finally {
      setLoading(false);
    }
  }, [clientFeatures]);
  useEffect(() => {
    void run(load);
  }, [load, run]);
  const edit = (p?: SportProfile) => {
    setEditing(p?.profileId);
    setSport(p?.sportType ?? 'FOOTBALL');
    setSkill(p?.skillLevel ?? 'INTERMEDIATE');
    setCity(p?.city ?? '');
    setLat(p?.latitude?.toString() ?? '');
    setLng(p?.longitude?.toString() ?? '');
    setRadius(String(p?.playRadiusKm ?? 10));
    setPositions(p?.preferredPositions.join(', ') ?? '');
    setStyle(p?.playStyle ?? '');
    setDiscoverable(p?.discoverable ?? true);
    setDays(p?.availabilities.filter((a) => a.active).map((a) => a.dayOfWeek) ?? []);
    setAvailability(
      Object.fromEntries(
        (p?.availabilities ?? []).map((a) => [
          a.dayOfWeek,
          {
            ...a,
            startTime: a.startTime.slice(0, 5),
            endTime: a.endTime.slice(0, 5),
          },
        ]),
      ),
    );
    setVisible(true);
  };
  return (
    <Screen>
      <PageHeader title="Hồ sơ thể thao" onBack={() => router.back()} />
      <PrimaryButton label="Thêm môn thể thao" onPress={() => edit()} />
      {loading ? (
        <LoadingState />
      ) : profiles.length ? (
        profiles.map((p) => (
          <Card key={p.profileId} style={featureStyles.card}>
            <Title>{sportOptions.find((s) => s.value === p.sportType)?.label}</Title>
            <Copy>
              {p.skillLevel} · ELO {p.eloRating} · {p.matchCount} trận · {winRatePercent(p.winRate)}
              % thắng
            </Copy>
            <Copy>
              {p.city} · Bán kính {p.playRadiusKm} km
            </Copy>
            <PrimaryButton label="Sửa hồ sơ" variant="secondary" onPress={() => edit(p)} />
            <PrimaryButton
              label="Lịch sử ELO"
              variant="secondary"
              loading={busy}
              onPress={() =>
                void run(async () => setHistory(await clientFeatures.sportHistory(p.sportType)))
              }
            />
            <PrimaryButton
              label="Xóa hồ sơ"
              variant="danger"
              onPress={() =>
                Alert.alert('Xóa hồ sơ thể thao', 'Xác nhận xóa hồ sơ của môn này?', [
                  { text: 'Quay lại', style: 'cancel' },
                  {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: () =>
                      void run(async () => {
                        await clientFeatures.deleteSportProfile(p.profileId);
                        await load();
                      }),
                  },
                ])
              }
            />
          </Card>
        ))
      ) : (
        <EmptyState title="Thêm môn bạn chơi để ghép trận phù hợp" />
      )}
      <ModalPanel
        visible={visible}
        title={editing ? 'Sửa hồ sơ' : 'Thêm hồ sơ thể thao'}
        onClose={() => setVisible(false)}
      >
        <SegmentedControl value={sport} onChange={setSport} options={sportOptions} />
        <SegmentedControl value={skill} onChange={setSkill} options={skillOptions} />
        <FormField label="Thành phố" value={city} onChangeText={setCity} />
        <FormField
          label="Vĩ độ"
          value={lat}
          onChangeText={setLat}
          keyboardType="numbers-and-punctuation"
        />
        <FormField
          label="Kinh độ"
          value={lng}
          onChangeText={setLng}
          keyboardType="numbers-and-punctuation"
        />
        <FormField
          label="Bán kính chơi (km)"
          value={radius}
          onChangeText={setRadius}
          keyboardType="numeric"
        />
        <FormField
          label="Vị trí ưu tiên, cách nhau bằng dấu phẩy"
          value={positions}
          onChangeText={setPositions}
        />
        <FormField label="Phong cách chơi" value={style} onChangeText={setStyle} />
        <View>
          <Copy>Cho câu lạc bộ tìm thấy hồ sơ</Copy>
          <Switch value={discoverable} onValueChange={setDiscoverable} />
        </View>
        <Title>Ngày có thể chơi</Title>
        {dayOptions.map((d) => (
          <View key={d.value}>
            <View style={featureStyles.row}>
              <Copy>{d.label}</Copy>
              <Switch
                value={days.includes(d.value)}
                onValueChange={(active) =>
                  setDays((v) => (active ? [...v, d.value] : v.filter((day) => day !== d.value)))
                }
              />
            </View>
            {days.includes(d.value) ? (
              <>
                <FormField
                  label="Từ giờ HH:mm"
                  value={availability[d.value]?.startTime ?? '18:00'}
                  onChangeText={(startTime) =>
                    setAvailability((v) => ({
                      ...v,
                      [d.value]: {
                        ...v[d.value],
                        dayOfWeek: d.value,
                        startTime,
                        endTime: v[d.value]?.endTime ?? '20:00',
                        timezone: v[d.value]?.timezone ?? 'Asia/Ho_Chi_Minh',
                        active: true,
                      },
                    }))
                  }
                />
                <FormField
                  label="Đến giờ HH:mm"
                  value={availability[d.value]?.endTime ?? '20:00'}
                  onChangeText={(endTime) =>
                    setAvailability((v) => ({
                      ...v,
                      [d.value]: {
                        ...v[d.value],
                        dayOfWeek: d.value,
                        endTime,
                        startTime: v[d.value]?.startTime ?? '18:00',
                        timezone: v[d.value]?.timezone ?? 'Asia/Ho_Chi_Minh',
                        active: true,
                      },
                    }))
                  }
                />
              </>
            ) : null}
          </View>
        ))}
        <PrimaryButton
          label="Lưu hồ sơ"
          loading={busy}
          onPress={() =>
            void run(async () => {
              await clientFeatures.saveSportProfile(
                {
                  sportType: sport,
                  skillLevel: skill,
                  preferredPositions: positions
                    .split(',')
                    .map((p) => p.trim())
                    .filter(Boolean),
                  playStyle: style,
                  city,
                  latitude: lat.trim() ? Number(lat) : NaN,
                  longitude: lng.trim() ? Number(lng) : NaN,
                  playRadiusKm: Number(radius),
                  discoverable,
                  availabilities: days.map((day) => {
                    const old = availability[day];
                    return {
                      availabilityId: old?.availabilityId,
                      dayOfWeek: day,
                      startTime: old?.startTime ?? '18:00',
                      endTime: old?.endTime ?? '20:00',
                      timezone: old?.timezone ?? 'Asia/Ho_Chi_Minh',
                      active: true,
                    };
                  }),
                },
                editing,
              );
              setVisible(false);
              await load();
            }, 'Đã lưu hồ sơ thể thao.')
          }
        />
      </ModalPanel>
      <ModalPanel visible={history !== null} title="Lịch sử ELO" onClose={() => setHistory(null)}>
        {history?.length ? (
          history.map((h) => (
            <Card key={h.resultId}>
              <Copy>
                {h.title || h.opponentName || 'Trận đấu'} · {h.outcome}
              </Copy>
              <Copy>
                {h.oldElo} → {h.newElo} ({h.delta > 0 ? '+' : ''}
                {h.delta})
              </Copy>
            </Card>
          ))
        ) : (
          <EmptyState title="Chưa có trận được tính ELO" />
        )}
      </ModalPanel>
    </Screen>
  );
}
