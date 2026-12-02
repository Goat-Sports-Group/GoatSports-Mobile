import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type {
  VenueFacilityLayout,
  VenueFacilityLayoutItem,
  VenueFacilityLayoutZone,
} from '@/application';
import type { OwnerVenueCourt } from '@/application/owner/venue-owner-dashboard';
import { VenueFacilityLayout as LayoutPreview } from '../../components/facility-layout';
import {
  Card,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { ModalPanel } from '../../components/modal-panel';
import { Copy, useFeatureStyles, Title, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
const types: VenueFacilityLayoutItem['type'][] = [
  'COURT',
  'RECEPTION',
  'ENTRANCE',
  'PARKING',
  'LOCKER',
  'WC',
  'WAITING',
  'CAFE',
  'STORAGE',
  'CUSTOM',
];
const labels = [
  'Sân',
  'Lễ tân',
  'Lối vào',
  'Bãi xe',
  'Tủ đồ',
  'WC',
  'Khu chờ',
  'Café',
  'Kho',
  'Khác',
];
export function OwnerLayoutScreen() {
  const featureStyles = useFeatureStyles();

  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [layout, setLayout] = useState<VenueFacilityLayout>({
    version: 1,
    venueId: id,
    items: [],
    zones: [],
  });
  const [courts, setCourts] = useState<OwnerVenueCourt[]>([]);
  const [item, setItem] = useState<VenueFacilityLayoutItem | null>(null);
  const [zone, setZone] = useState<VenueFacilityLayoutZone | null>(null);
  useEffect(() => {
    void run(async () => {
      const [l, v] = await Promise.all([
        owner.workspace.getLayout(id),
        owner.workspace.getVenue(id),
      ]);
      setLayout(l ?? { version: 1, venueId: id, items: [], zones: [] });
      setCourts(v.courts ?? []);
    });
  }, [id, owner, run]);
  const addItem = () =>
    setItem({
      id: `item-${Date.now()}`,
      type: 'CUSTOM',
      label: 'Tiện ích',
      x: 10,
      y: 10,
      width: 150,
      height: 100,
      rotation: 0,
    });
  const addZone = () =>
    setZone({
      id: `zone-${Date.now()}`,
      name: 'Khu mới',
      x: 0,
      y: 0,
      width: 500,
      height: 350,
    });
  const validate = (value: { x: number; y: number; width: number; height: number }) => {
    if (
      !Object.values(value).every((v) => Number.isFinite(v)) ||
      value.x < 0 ||
      value.y < 0 ||
      value.width <= 0 ||
      value.height <= 0 ||
      value.x + value.width > 1000 ||
      value.y + value.height > 700
    )
      throw new Error('Đối tượng cần nằm trong mặt bằng 1000 × 700.');
  };
  return (
    <Screen>
      <PageHeader
        title="Sơ đồ mặt bằng"
        subtitle="Đơn vị tọa độ: 1000 × 700"
        onBack={() => router.back()}
      />
      <LayoutPreview layout={layout} courts={courts} />
      <PrimaryButton label="Thêm tiện ích / sân" onPress={addItem} />
      <PrimaryButton label="Thêm khu vực" variant="secondary" onPress={addZone} />
      <Title>Tiện ích</Title>
      {layout.items.map((i) => (
        <Card key={i.id} style={featureStyles.card}>
          <Copy>
            {i.label} · {i.type}
          </Copy>
          <PrimaryButton label="Chỉnh sửa" variant="secondary" onPress={() => setItem({ ...i })} />
          <PrimaryButton
            label="Gỡ khỏi sơ đồ"
            variant="ghost"
            onPress={() =>
              setLayout((l) => ({
                ...l,
                items: l.items.filter((v) => v.id !== i.id),
              }))
            }
          />
        </Card>
      ))}
      <Title>Khu vực</Title>
      {layout.zones.map((z) => (
        <Card key={z.id} style={featureStyles.card}>
          <Copy>{z.name}</Copy>
          <PrimaryButton label="Chỉnh sửa" variant="secondary" onPress={() => setZone({ ...z })} />
          <PrimaryButton
            label="Gỡ khu vực"
            variant="ghost"
            onPress={() =>
              setLayout((l) => ({
                ...l,
                zones: l.zones.filter((v) => v.id !== z.id),
                items: l.items.map((i) => (i.zoneId === z.id ? { ...i, zoneId: undefined } : i)),
              }))
            }
          />
        </Card>
      ))}
      <PrimaryButton
        label="Lưu mặt bằng"
        loading={busy}
        onPress={() =>
          void run(async () => {
            setLayout(await owner.workspace.saveLayout(id, layout));
          }, 'Đã cập nhật mặt bằng.')
        }
      />
      <ModalPanel visible={!!item} title="Bố trí đối tượng" onClose={() => setItem(null)}>
        {item ? (
          <>
            <FormField
              label="Tên hiển thị"
              value={item.label}
              onChangeText={(label) => setItem((v) => (v ? { ...v, label } : v))}
            />
            <SegmentedControl
              value={item.type}
              options={types.map((value, index) => ({
                value,
                label: labels[index],
              }))}
              onChange={(type) => setItem((v) => (v ? { ...v, type } : v))}
            />
            {item.type === 'COURT' ? (
              <SegmentedControl
                value={item.courtId ?? ''}
                options={courts.map((c) => ({
                  value: c.venueCourtId,
                  label: c.name,
                }))}
                onChange={(courtId) => setItem((v) => (v ? { ...v, courtId } : v))}
              />
            ) : null}
            <SegmentedControl
              value={item.zoneId ?? ''}
              options={[
                { value: '', label: 'Không thuộc khu' },
                ...layout.zones.map((z) => ({ value: z.id, label: z.name })),
              ]}
              onChange={(zoneId) => setItem((v) => (v ? { ...v, zoneId: zoneId || undefined } : v))}
            />
            {(['x', 'y', 'width', 'height', 'rotation'] as const).map((key) => (
              <FormField
                key={key}
                label={
                  {
                    x: 'Vị trí X',
                    y: 'Vị trí Y',
                    width: 'Chiều rộng',
                    height: 'Chiều cao',
                    rotation: 'Góc xoay',
                  }[key]
                }
                value={String(item[key])}
                keyboardType="numeric"
                onChangeText={(text) => setItem((v) => (v ? { ...v, [key]: Number(text) } : v))}
              />
            ))}
            <PrimaryButton
              label="Áp dụng"
              onPress={() =>
                void run(async () => {
                  validate({
                    x: item.x,
                    y: item.y,
                    width: item.width,
                    height: item.height,
                  });
                  if (item.type === 'COURT' && !item.courtId)
                    throw new Error('Chọn sân con để gắn vào sơ đồ.');
                  setLayout((l) => ({
                    ...l,
                    items: [...l.items.filter((i) => i.id !== item.id), item],
                  }));
                  setItem(null);
                })
              }
            />
          </>
        ) : null}
      </ModalPanel>
      <ModalPanel visible={!!zone} title="Bố trí khu vực" onClose={() => setZone(null)}>
        {zone ? (
          <>
            <FormField
              label="Tên khu vực"
              value={zone.name}
              onChangeText={(name) => setZone((v) => (v ? { ...v, name } : v))}
            />
            {(['x', 'y', 'width', 'height'] as const).map((key) => (
              <FormField
                key={key}
                label={key}
                value={String(zone[key])}
                keyboardType="numeric"
                onChangeText={(text) => setZone((v) => (v ? { ...v, [key]: Number(text) } : v))}
              />
            ))}
            <PrimaryButton
              label="Áp dụng"
              onPress={() =>
                void run(async () => {
                  validate({
                    x: zone.x,
                    y: zone.y,
                    width: zone.width,
                    height: zone.height,
                  });
                  setLayout((l) => ({
                    ...l,
                    zones: [...l.zones.filter((z) => z.id !== zone.id), zone],
                  }));
                  setZone(null);
                })
              }
            />
          </>
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
