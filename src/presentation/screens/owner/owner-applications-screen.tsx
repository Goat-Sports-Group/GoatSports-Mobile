import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { randomUUID } from 'expo-crypto';
import type { ExternalVenue, MediaAsset, OwnerApplication } from '@/application';
import type {
  DocumentSlot,
  PreparedDocuments,
  IdentityVerification,
  OwnerApplicationDraft,
} from '@/application/owner/owner-repository';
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
import { Copy, useFeatureStyles, Title, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { AddressSuggestions } from '../../components/address-suggestions';
const documentOptions: { slot: DocumentSlot; label: string }[] = [
  { slot: 'IDENTITY_FRONT', label: 'Mặt trước CCCD' },
  { slot: 'IDENTITY_BACK', label: 'Mặt sau CCCD' },
  { slot: 'BUSINESS_LICENSE', label: 'Giấy phép kinh doanh' },
  { slot: 'VENUE_PHOTO', label: 'Ảnh cơ sở' },
];
export function OwnerApplicationsScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { owner, externalVenues } = useApplication();
  const { claim } = useLocalSearchParams<{ claim?: string }>();
  const [claimedVenue, setClaimedVenue] = useState<ExternalVenue | null>(null);
  const [claimError, setClaimError] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);
  const { user } = useSession();
  const { run, busy } = useAction();
  const [items, setItems] = useState<OwnerApplication[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [create, setCreate] = useState(false);
  const [assets, setAssets] = useState<Partial<Record<DocumentSlot, MediaAsset>>>({});
  const [prepared, setPrepared] = useState<PreparedDocuments | null>(null);
  const preparedRef = useRef<PreparedDocuments | null>(null);
  const [verification, setVerification] = useState<IdentityVerification | null>(null);
  const [camera, setCamera] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState('');
  const active = useRef(true);
  const [draft, setDraft] = useState<OwnerApplicationDraft>({
    fullName: '',
    phone: user?.phone ?? '',
    email: user?.email ?? '',
    businessName: '',
    businessType: 'INDIVIDUAL',
    taxCode: '',
    identityNumber: '',
    address: '',
    ward: '',
    district: '',
    city: '',
    province: '',
    latitude: NaN,
    longitude: NaN,
  });
  useEffect(() => {
    let active = true;
    setClaimedVenue(null);
    setClaimError('');
    if (!claim) {
      setClaimLoading(false);
      return;
    }
    setClaimLoading(true);
    setCreate(true);
    void externalVenues.workspace
      .get(claim)
      .then((venue) => {
        if (!active) return;
        if (venue.claimedVenueId) {
          setClaimError('Sân đã có chủ quản lý. Bạn vẫn có thể đăng ký một cơ sở khác.');
          return;
        }
        setClaimedVenue(venue);
        setDraft((current) => ({
          ...current,
          businessName: venue.name,
          phone: current.phone || venue.phone || '',
          address: venue.address || '',
          latitude: venue.latitude,
          longitude: venue.longitude,
        }));
      })
      .catch(() => {
        if (active) setClaimError('Không tải được sân được mời. Thử lại hoặc đăng ký cơ sở mới.');
      })
      .finally(() => {
        if (active) setClaimLoading(false);
      });
    return () => {
      active = false;
    };
  }, [claim, externalVenues]);
  const load = useCallback(
    async (target = 0) => {
      setListLoading(true);
      setListError('');
      try {
        const a = await owner.workspace.getApplications(target);
        setItems(a.result ?? []);
        setPages(a.meta?.pages ?? 0);
        setPage(target);
      } catch {
        setListError('Dịch vụ hồ sơ đang gián đoạn. Vui lòng bấm Tải lại hồ sơ để thử lại.');
      } finally {
        setListLoading(false);
      }
    },
    [owner],
  );
  useEffect(() => {
    active.current = true;
    void run(() => load());
    return () => {
      active.current = false;
      const p = preparedRef.current;
      if (p) void owner.workspace.cleanupDocuments(p).catch(() => undefined);
    };
  }, [load, owner, run]);
  const pick = (slot: DocumentSlot) =>
    run(async () => {
      const asset = await owner.pickImage();
      if (!asset) return;
      if (preparedRef.current) {
        await owner.workspace.cleanupDocuments(preparedRef.current);
        preparedRef.current = null;
        setPrepared(null);
        setVerification(null);
      }
      setAssets((v) => ({ ...v, [slot]: asset }));
    });
  const verify = () =>
    run(async () => {
      if (!ready || !cameraRef.current) throw new Error('Đợi camera sẵn sàng.');
      const frames: string[] = [];
      for (let i = 0; i < 5; i++) {
        if (!active.current) return;
        setProgress(`Đang kiểm tra khuôn mặt ${i + 1}/5`);
        const photo = await cameraRef.current.takePictureAsync({
          base64: true,
          quality: 0.5,
        });
        if (!photo?.base64) throw new Error('Không đọc được ảnh camera.');
        const frame = `data:image/jpeg;base64,${photo.base64}`;
        const check = await owner.workspace.faceReadiness(frame);
        if (!check.ready)
          throw new Error(
            check.message || 'Đưa khuôn mặt vào giữa khung, đủ ánh sáng, bỏ kính và khẩu trang.',
          );
        frames.push(frame);
        if (i < 4) await new Promise((resolve) => setTimeout(resolve, 700));
      }
      setCamera(false);
      setProgress('Đang tải tài liệu và xác minh danh tính...');
      let p = preparedRef.current;
      if (!p) {
        p = await owner.uploadDocuments(
          documentOptions.map(({ slot }) => {
            const asset = assets[slot];
            if (!asset) throw new Error('Tải đủ bốn tài liệu.');
            return { slot, asset, fileSize: asset.fileSize ?? 0 };
          }),
          `owner-application:${randomUUID()}`,
        );
        setPrepared(p);
        preparedRef.current = p;
      }
      const front = p.documents.find((d) => d.slot === 'IDENTITY_FRONT')!.objectKey;
      const back = p.documents.find((d) => d.slot === 'IDENTITY_BACK')!.objectKey;
      let result = await owner.workspace.verifyIdentity(p.ownerApplicationId, front, back, frames);
      const deadline = Date.now() + 120000;
      while (result.status === 'PROCESSING' && Date.now() < deadline) {
        if (!active.current) return;
        setVerification(result);
        await new Promise((resolve) => setTimeout(resolve, 1500));
        result = await owner.workspace.getIdentity(result.verificationId);
      }
      setVerification(result);
      setProgress(result.message ?? result.status);
      if (
        result.status !== 'VERIFIED' ||
        !result.document?.fullName ||
        !result.document.identityNumber
      )
        throw new Error(result.message || 'Danh tính chưa được xác minh.');
      setDraft((v) => ({
        ...v,
        fullName: result.document!.fullName!,
        identityNumber: result.document!.identityNumber!,
      }));
    }, 'Đã xác minh danh tính.');
  return (
    <Screen>
      <PageHeader title="Hồ sơ đăng ký chủ sân" onBack={() => router.back()} />
      {claimError ? <Copy>{claimError}</Copy> : null}
      {claimedVenue ? (
        <Card>
          <Title>Nhận quản lý: {claimedVenue.name}</Title>
          <Copy>{claimedVenue.address}</Copy>
          <Copy>Hồ sơ được gửi kèm sân có sẵn để quản trị viên đối chiếu.</Copy>
          <PrimaryButton
            label="Bỏ nhận sân, đăng ký cơ sở mới"
            variant="secondary"
            disabled={busy}
            onPress={() => {
              setClaimedVenue(null);
              router.setParams({ claim: '' });
            }}
          />
        </Card>
      ) : null}
      <PrimaryButton
        label={create ? 'Xem hồ sơ đã gửi' : 'Tạo hồ sơ mới'}
        onPress={() => setCreate((v) => !v)}
      />
      {create ? (
        <>
          <Title>Tài liệu đăng ký</Title>
          {documentOptions.map(({ slot, label }) => (
            <Card key={slot} style={featureStyles.card}>
              <Copy>{label}</Copy>
              {assets[slot] ? (
                <Image
                  source={{ uri: assets[slot]!.uri }}
                  style={{ height: 170, borderRadius: 12 }}
                />
              ) : null}
              <PrimaryButton
                label={assets[slot] ? 'Chọn lại ảnh' : 'Chọn ảnh'}
                variant="secondary"
                loading={busy}
                onPress={() => void pick(slot)}
              />
            </Card>
          ))}
          <PrimaryButton
            label="Mở camera xác minh khuôn mặt"
            disabled={busy || documentOptions.some((d) => !assets[d.slot])}
            onPress={() =>
              void run(async () => {
                if (!permission?.granted && !(await requestPermission()).granted)
                  throw new Error('Cần quyền camera để xác minh danh tính.');
                setReady(false);
                setCamera(true);
              })
            }
          />
          {camera && permission?.granted ? (
            <>
              <Copy>Nhìn thẳng, giữ khuôn mặt ổn định và đủ ánh sáng. Bỏ kính, khẩu trang.</Copy>
              <View style={{ height: 340, overflow: 'hidden', borderRadius: 18 }}>
                <CameraView
                  ref={cameraRef}
                  style={{ flex: 1 }}
                  facing="front"
                  onCameraReady={() => setReady(true)}
                />
              </View>
              <PrimaryButton
                label="Bắt đầu xác minh"
                loading={busy}
                disabled={!ready}
                onPress={() => void verify()}
              />
              <PrimaryButton
                label="Đóng camera"
                variant="ghost"
                disabled={busy}
                onPress={() => setCamera(false)}
              />
            </>
          ) : null}
          {progress ? <Copy>{progress}</Copy> : null}
          {verification ? (
            <StatusBadge
              label={verification.status}
              tone={verification.status === 'VERIFIED' ? 'success' : 'warning'}
            />
          ) : null}
          <Card style={featureStyles.card}>
            <Copy>Họ tên xác minh: {draft.fullName || 'Chưa xác minh'}</Copy>
            <Copy>Số giấy tờ: {draft.identityNumber || 'Chưa xác minh'}</Copy>
            <AddressSuggestions
              onSelect={(address) =>
                setDraft((v) => ({
                  ...v,
                  address: address.address || address.formattedAddress,
                  ward: address.ward,
                  district: address.district,
                  city: address.city,
                  province: address.city,
                  latitude: address.latitude ?? NaN,
                  longitude: address.longitude ?? NaN,
                }))
              }
            />
            <SegmentedControl
              value={draft.businessType}
              onChange={(businessType) => setDraft((v) => ({ ...v, businessType }))}
              options={[
                { value: 'INDIVIDUAL', label: 'Cá nhân' },
                { value: 'COMPANY', label: 'Doanh nghiệp' },
              ]}
            />
            {(
              [
                ['businessName', 'Tên cơ sở'],
                ['phone', 'Điện thoại'],
                ['email', 'Email'],
                ['taxCode', 'Mã số thuế'],
                ['address', 'Địa chỉ'],
                ['ward', 'Phường / xã'],
                ['district', 'Quận / huyện'],
                ['city', 'Thành phố'],
              ] as const
            ).map(([key, label]) => (
              <FormField
                key={key}
                label={label}
                value={draft[key]}
                onChangeText={(text) => setDraft((v) => ({ ...v, [key]: text }))}
              />
            ))}
            <FormField
              label="Vĩ độ"
              keyboardType="numbers-and-punctuation"
              value={Number.isNaN(draft.latitude) ? '' : String(draft.latitude)}
              onChangeText={(text) =>
                setDraft((v) => ({ ...v, latitude: text ? Number(text) : NaN }))
              }
            />
            <FormField
              label="Kinh độ"
              keyboardType="numbers-and-punctuation"
              value={Number.isNaN(draft.longitude) ? '' : String(draft.longitude)}
              onChangeText={(text) =>
                setDraft((v) => ({
                  ...v,
                  longitude: text ? Number(text) : NaN,
                }))
              }
            />
            <PrimaryButton
              label="Gửi hồ sơ"
              loading={busy}
              disabled={claimLoading || !prepared || verification?.status !== 'VERIFIED'}
              onPress={() =>
                void run(async () => {
                  if (!prepared || !verification) return;
                  if (
                    !Number.isFinite(draft.latitude) ||
                    !Number.isFinite(draft.longitude) ||
                    !/^\d{10}(\d{3})?$/.test(draft.taxCode)
                  )
                    throw new Error('Nhập tọa độ và mã số thuế 10 hoặc 13 chữ số.');
                  await owner.submitApplication(
                    { ...draft, claimedExternalVenueId: claimedVenue?.externalVenueId ?? null },
                    prepared,
                    verification.verificationId,
                  );
                  setClaimedVenue(null);
                  router.setParams({ claim: '' });
                  preparedRef.current = null;
                  setPrepared(null);
                  setVerification(null);
                  setAssets({});
                  setCreate(false);
                  await load();
                }, 'Đã gửi hồ sơ đăng ký.')
              }
            />
          </Card>
        </>
      ) : (
        <>
          <PrimaryButton
            label="Tải lại hồ sơ"
            variant="secondary"
            loading={busy}
            onPress={() => void run(() => load())}
          />
          {listLoading ? (
            <LoadingState label="Đang tải hồ sơ..." />
          ) : listError ? (
            <EmptyState title="Chưa tải được hồ sơ" description={listError} />
          ) : items.length ? (
            items.map((a) => (
              <Card key={a.ownerApplicationId} style={featureStyles.card}>
                <Title>{a.businessName}</Title>
                <StatusBadge
                  label={a.status}
                  tone={
                    a.status === 'APPROVED'
                      ? 'success'
                      : a.status === 'REJECTED'
                        ? 'danger'
                        : 'warning'
                  }
                />
                <Copy>
                  {a.fullName} · {a.createdAt}
                </Copy>
                <Copy>{a.address?.address}</Copy>
                {a.rejectReason ? <Copy>Lý do từ chối: {a.rejectReason}</Copy> : null}
              </Card>
            ))
          ) : (
            <EmptyState title="Chưa có hồ sơ" />
          )}
          {pages > 1 ? (
            <>
              <Copy>
                Trang {page + 1}/{pages}
              </Copy>
              <PrimaryButton
                label="Trang trước"
                variant="secondary"
                disabled={page === 0 || busy}
                onPress={() => void run(() => load(page - 1))}
              />
              <PrimaryButton
                label="Trang sau"
                variant="secondary"
                disabled={page + 1 >= pages || busy}
                onPress={() => void run(() => load(page + 1))}
              />
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
