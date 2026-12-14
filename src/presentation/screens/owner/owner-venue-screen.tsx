import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Switch } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type {
  OwnerVenueCourt,
  OwnerVenueOverview,
  OwnerVenueUpdate,
  SportType,
} from '@/application/owner/venue-owner-dashboard';
import {
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { ModalPanel } from '../../components/modal-panel';
import {
  Copy,
  useFeatureStyles,
  sportOptions,
  Title,
  useAction,
} from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { AddressSuggestions } from '../../components/address-suggestions';
import { sportLabel, statusLabel } from '../../utils/labels';
export function OwnerVenueScreen() {
  const featureStyles = useFeatureStyles();

  const { id, tab: requestedTab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const router = useRouter();
  const { owner, ownerApplications } = useApplication();
  const { run, busy } = useAction();
  const [venue, setVenue] = useState<OwnerVenueOverview | null>(null);
  const [draft, setDraft] = useState<OwnerVenueUpdate | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [tab, setTab] = useState(requestedTab === 'courts' ? 'courts' : 'overview');
  const [editing, setEditing] = useState<OwnerVenueCourt | null>(null);
  const [visible, setVisible] = useState(false);
  const [name, setName] = useState('');
  const [sport, setSport] = useState<SportType>('FOOTBALL');
  const [capacity, setCapacity] = useState('2');
  const [surface, setSurface] = useState('');
  const [active, setActive] = useState(true);
  const [policy, setPolicy] = useState({
    fullRefundHoursBefore: 24,
    partialRefundHoursBefore: 6,
    partialRefundPercentage: 50,
    noRefundHoursBefore: 3,
  });
  const load = useCallback(async () => {
    const v = await owner.workspace.getVenue(id);
    setVenue(v);
    setDraft({
      active: v.active,
      description: v.description,
      ward: v.ward,
      district: v.district,
      latitude: v.latitude,
      longitude: v.longitude,
      name: v.name,
      openTime: v.openTime ?? '06:00',
      closeTime: v.closeTime ?? '22:00',
      minPrice: v.minPrice ?? 0,
      maxPrice: v.maxPrice ?? 0,
      phone: v.phone ?? '',
      email: v.email ?? '',
      address: v.address ?? '',
      city: v.city ?? '',
      imageUrls: v.imageUrls ?? [],
      amenities: v.amenities ?? [],
    });
    setPolicy(
      v.cancellationPolicy ?? {
        fullRefundHoursBefore: 24,
        partialRefundHoursBefore: 6,
        partialRefundPercentage: 50,
        noRefundHoursBefore: 3,
      },
    );
    setImages(
      await Promise.all(
        (v.imageUrls ?? []).map((key) => ownerApplications.resolveFileUrl(key).catch(() => '')),
      ),
    );
  }, [id, owner, ownerApplications]);
  useEffect(() => {
    void run(load);
  }, [load, run]);
  const edit = (court?: OwnerVenueCourt) => {
    setEditing(court ?? null);
    setName(court?.name ?? '');
    setSport((court?.sportType ?? 'FOOTBALL') as SportType);
    setCapacity(String(court?.capacity ?? 2));
    setSurface(court?.surfaceType ?? '');
    setActive(court?.active ?? true);
    setVisible(true);
  };
  const field = (key: keyof OwnerVenueUpdate, label: string, numeric = false) => (
    <FormField
      key={key}
      label={label}
      value={String(draft?.[key] ?? '')}
      onChangeText={(text) =>
        setDraft((v) => (v ? { ...v, [key]: numeric ? Number(text) : text } : v))
      }
      keyboardType={numeric ? 'numbers-and-punctuation' : 'default'}
    />
  );
  return (
    <Screen>
      <PageHeader title={venue?.name ?? 'Cơ sở'} onBack={() => router.back()} />
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Thông tin' },
          { value: 'courts', label: 'Sân con' },
          { value: 'policy', label: 'Chính sách' },
        ]}
      />
      {!venue || !draft ? (
        <>
          <LoadingState />
          <PrimaryButton label="Thử tải lại" loading={busy} onPress={() => void run(load)} />
        </>
      ) : (
        <>
          {tab === 'overview' ? (
            <Card style={featureStyles.card}>
              {venue.suspendedAt ? (
                <>
                  <StatusBadge label="Bị đình chỉ" tone="danger" />
                  <Copy>{venue.suspensionReason}</Copy>
                </>
              ) : null}
              {field('name', 'Tên cơ sở')}
              {field('description', 'Mô tả')}
              {field('openTime', 'Giờ mở cửa (HH:mm)')}
              {field('closeTime', 'Giờ đóng cửa (HH:mm)')}
              {field('minPrice', 'Giá tối thiểu', true)}
              {field('maxPrice', 'Giá tối đa', true)}
              {field('phone', 'Số điện thoại')}
              {field('email', 'Email')}
              {field('address', 'Địa chỉ')}
              <AddressSuggestions
                onSelect={(address) =>
                  setDraft((v) =>
                    v
                      ? {
                          ...v,
                          address: address.address || address.formattedAddress,
                          ward: address.ward,
                          district: address.district,
                          city: address.city,
                          latitude: address.latitude ?? undefined,
                          longitude: address.longitude ?? undefined,
                        }
                      : v,
                  )
                }
              />
              {field('ward', 'Phường / xã')}
              {field('district', 'Quận / huyện')}
              {field('city', 'Thành phố')}
              {field('latitude', 'Vĩ độ', true)}
              {field('longitude', 'Kinh độ', true)}
              <FormField
                label="Tiện ích (phân cách dấu phẩy)"
                value={draft.amenities.join(', ')}
                onChangeText={(text) =>
                  setDraft((v) =>
                    v
                      ? {
                          ...v,
                          amenities: text.split(',').map((s) => s.trim()),
                        }
                      : v,
                  )
                }
              />
              <Copy>Hoạt động</Copy>
              <Switch
                value={draft.active}
                disabled={!!venue.suspendedAt}
                onValueChange={(value) => setDraft((v) => (v ? { ...v, active: value } : v))}
              />
              <Title>Ảnh cơ sở</Title>
              {draft.imageUrls.map((key, index) => (
                <Card key={`${key}-${index}`} style={featureStyles.card}>
                  {images[index] ? (
                    <Image
                      source={{ uri: images[index] }}
                      style={{ height: 160, borderRadius: 12 }}
                    />
                  ) : null}
                  <PrimaryButton
                    label="Gỡ ảnh"
                    variant="ghost"
                    onPress={() => {
                      setDraft((v) =>
                        v
                          ? {
                              ...v,
                              imageUrls: v.imageUrls.filter((_, i) => i !== index),
                            }
                          : v,
                      );
                      setImages((v) => v.filter((_, i) => i !== index));
                    }}
                  />
                </Card>
              ))}
              <PrimaryButton
                label="Thêm ảnh"
                loading={busy}
                variant="secondary"
                onPress={() =>
                  void run(async () => {
                    const asset = await owner.pickImage();
                    if (!asset) return;
                    const key = await owner.uploadImage(asset);
                    setDraft((v) => (v ? { ...v, imageUrls: [...v.imageUrls, key] } : v));
                    setImages((v) => [...v, asset.uri]);
                  })
                }
              />
              <PrimaryButton
                label="Lưu cơ sở"
                loading={busy}
                onPress={() =>
                  void run(async () => {
                    if (
                      !draft.name.trim() ||
                      draft.minPrice < 0 ||
                      draft.maxPrice < draft.minPrice ||
                      draft.openTime >= draft.closeTime
                    )
                      throw new Error('Kiểm tra tên, khoảng giá và giờ hoạt động.');
                    await owner.workspace.updateVenue(id, draft);
                    await load();
                  }, 'Đã cập nhật cơ sở.')
                }
              />
              <PrimaryButton
                label="Sơ đồ mặt bằng"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/owner/venues/layout',
                    params: { id },
                  })
                }
              />
            </Card>
          ) : tab === 'courts' ? (
            <>
              <PrimaryButton label="Thêm sân con" onPress={() => edit()} />
              {venue.courts?.length ? (
                venue.courts.map((c) => (
                  <Card key={c.venueCourtId} style={featureStyles.card}>
                    <Title>{c.name}</Title>
                    <Copy>
                      {sportLabel(c.sportType)} · {c.capacity} người ·{' '}
                      {statusLabel(c.availabilityStatus || (c.active ? 'ACTIVE' : 'INACTIVE'))}
                    </Copy>
                    <Switch
                      value={c.active}
                      onValueChange={(value) =>
                        void run(async () => {
                          await owner.workspace.activateCourt(c.venueCourtId, value);
                          await load();
                        })
                      }
                    />
                    <PrimaryButton label="Sửa sân" variant="secondary" onPress={() => edit(c)} />
                    <PrimaryButton
                      label="Lịch & quy tắc giá"
                      variant="secondary"
                      onPress={() =>
                        router.push({
                          pathname: '/owner/schedule',
                          params: { courtId: c.venueCourtId, name: c.name },
                        })
                      }
                    />
                    <PrimaryButton
                      label="Xóa sân"
                      variant="danger"
                      onPress={() =>
                        Alert.alert('Xóa sân con', `Xác nhận xóa ${c.name}?`, [
                          { text: 'Quay lại', style: 'cancel' },
                          {
                            text: 'Xóa',
                            style: 'destructive',
                            onPress: () =>
                              void run(async () => {
                                await owner.workspace.deleteCourt(c.venueCourtId);
                                await load();
                              }),
                          },
                        ])
                      }
                    />
                  </Card>
                ))
              ) : (
                <EmptyState title="Chưa có sân con" />
              )}
            </>
          ) : (
            <Card style={featureStyles.card}>
              {(
                [
                  ['fullRefundHoursBefore', 'Hoàn 100% trước (giờ)'],
                  ['partialRefundHoursBefore', 'Hoàn một phần trước (giờ)'],
                  ['partialRefundPercentage', 'Tỷ lệ hoàn một phần (%)'],
                  ['noRefundHoursBefore', 'Không hoàn trong (giờ)'],
                ] as const
              ).map(([key, label]) => (
                <FormField
                  key={key}
                  label={label}
                  value={String(policy[key])}
                  keyboardType="numeric"
                  onChangeText={(text) => setPolicy((v) => ({ ...v, [key]: Number(text) }))}
                />
              ))}
              <PrimaryButton
                label="Lưu chính sách hủy"
                loading={busy}
                onPress={() =>
                  void run(async () => {
                    if (
                      Object.values(policy).some((v) => !Number.isFinite(v) || v < 0) ||
                      policy.partialRefundPercentage > 100 ||
                      policy.fullRefundHoursBefore < policy.partialRefundHoursBefore ||
                      policy.partialRefundHoursBefore < policy.noRefundHoursBefore
                    )
                      throw new Error('Các mốc hoàn tiền phải giảm dần, tỷ lệ từ 0 đến 100%.');
                    await owner.workspace.savePolicy(id, policy);
                    await load();
                  }, 'Đã cập nhật chính sách.')
                }
              />
            </Card>
          )}
        </>
      )}
      <ModalPanel
        visible={visible}
        title={editing ? 'Sửa sân con' : 'Thêm sân con'}
        onClose={() => setVisible(false)}
      >
        <FormField label="Tên sân" value={name} onChangeText={setName} />
        <SegmentedControl value={sport} onChange={setSport} options={sportOptions} />
        <FormField
          label="Sức chứa"
          value={capacity}
          onChangeText={setCapacity}
          keyboardType="numeric"
        />
        <FormField label="Loại mặt sân" value={surface} onChangeText={setSurface} />
        <Copy>Hoạt động</Copy>
        <Switch value={active} onValueChange={setActive} />
        <PrimaryButton
          label="Lưu sân"
          loading={busy}
          onPress={() =>
            void run(async () => {
              if (!name.trim() || !Number.isInteger(Number(capacity)) || Number(capacity) <= 0)
                throw new Error('Nhập tên và sức chứa hợp lệ.');
              await owner.workspace.saveCourt(
                id,
                {
                  name: name.trim(),
                  sportType: sport,
                  capacity: Number(capacity),
                  surfaceType: surface,
                  active,
                },
                editing?.venueCourtId,
              );
              setVisible(false);
              await load();
            }, 'Đã lưu sân con.')
          }
        />
      </ModalPanel>
    </Screen>
  );
}
