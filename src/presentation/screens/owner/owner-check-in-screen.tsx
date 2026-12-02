import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import type { OwnerTimeSlot } from '@/application/owner/owner-schedule';
import type { OwnerCheckInResult, PaymentCollectionMode } from '@/application/owner/owner-check-in';
import {
  Card,
  EmptyState,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import { Copy, useFeatureStyles, Title, today, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
import { formatCurrency } from '../../utils/formatters';
export function OwnerCheckInScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const params = useLocalSearchParams<{ bookingCode?: string }>();
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [permission, requestPermission] = useCameraPermissions();
  const [scan, setScan] = useState(false);
  const scanned = useRef(false);
  const [tab, setTab] = useState('lookup');
  const [code, setCode] = useState(params.bookingCode ?? '');
  const [qr, setQr] = useState('');
  const [result, setResult] = useState<OwnerCheckInResult | null>(null);
  const [mode, setMode] = useState<PaymentCollectionMode>('NONE');
  const [venues, setVenues] = useState<OwnerVenueOverview[]>([]);
  const [venueId, setVenueId] = useState('');
  const [courtId, setCourtId] = useState('');
  const [date, setDate] = useState(today());
  const [slots, setSlots] = useState<OwnerTimeSlot[]>([]);
  const [slotId, setSlotId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [history, setHistory] = useState<OwnerCheckInResult[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  useEffect(() => {
    void run(async () => setVenues(await owner.workspace.getVenues()));
  }, [owner, run]);
  const lookup = (payload: { qrCode?: string; bookingCode?: string }) =>
    run(async () => {
      setResult(null);
      const r = await owner.workspace.lookupCheckIn(payload);
      setResult(r);
      setMode(r.outstandingAmount > 0 ? 'CASH' : 'NONE');
    });
  const loadSlots = () =>
    run(async () => {
      setSlotId('');
      setSlots(await owner.workspace.getSlots(courtId, date, date));
    });
  const loadHistory = useCallback(
    async (target = 0) => {
      const h = await owner.workspace.checkInHistory({
        page: target,
        size: 20,
        venueId: venueId || undefined,
        date,
      });
      setHistory(h.result ?? []);
      setPage(target);
      setPages(h.meta?.pages ?? 0);
    },
    [date, owner, venueId],
  );
  const selectedVenue = venues.find((v) => v.venueId === venueId);
  return (
    <Screen>
      <PageHeader title="Check-in sân" onBack={() => router.back()} />
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'lookup', label: 'QR / mã đơn' },
          { value: 'walkin', label: 'Khách vãng lai' },
          { value: 'history', label: 'Lịch sử' },
        ]}
      />
      {tab === 'lookup' ? (
        <>
          <FormField
            label="Mã đặt sân"
            value={code}
            onChangeText={(text) => {
              setCode(text);
              setQr('');
              setResult(null);
            }}
            autoCapitalize="characters"
          />
          <PrimaryButton
            label="Tra cứu mã"
            loading={busy}
            disabled={!code.trim()}
            onPress={() => void lookup({ bookingCode: code.trim() })}
          />
          <PrimaryButton
            label={scan ? 'Đóng máy quét' : 'Quét mã QR'}
            variant="secondary"
            onPress={() =>
              void run(async () => {
                if (scan) {
                  setScan(false);
                  return;
                }
                if (!permission?.granted && !(await requestPermission()).granted)
                  throw new Error('Cần quyền camera để quét mã.');
                scanned.current = false;
                setScan(true);
              })
            }
          />
          {scan && permission?.granted ? (
            <View style={{ height: 320, overflow: 'hidden', borderRadius: 16 }}>
              <CameraView
                style={{ flex: 1 }}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={({ data }) => {
                  if (scanned.current) return;
                  scanned.current = true;
                  setScan(false);
                  setQr(data);
                  setCode('');
                  void lookup({ qrCode: data });
                }}
              />
            </View>
          ) : null}
          {result ? (
            <Card style={featureStyles.card}>
              <Title>
                #{result.booking.bookingCode} · {result.booking.courtName}
              </Title>
              <StatusBadge label={result.booking.status} />
              <Copy>
                {result.booking.playDate} · {result.booking.startTime}–{result.booking.endTime}
              </Copy>
              <Copy>Chưa thu: {formatCurrency(result.outstandingAmount)}</Copy>
              {result.checkInMessage ? <Copy>{result.checkInMessage}</Copy> : null}
              <SegmentedControl
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'NONE', label: 'Không thu' },
                  { value: 'CASH', label: 'Tiền mặt' },
                  { value: 'ONLINE', label: 'Online' },
                ]}
              />
              <PrimaryButton
                label="Xác nhận check-in"
                disabled={busy || result.checkInEligible === false || !!result.checkIn}
                onPress={() =>
                  Alert.alert(
                    'Xác nhận check-in',
                    mode === 'CASH'
                      ? `Xác nhận đã nhận ${formatCurrency(result.outstandingAmount)} tiền mặt?`
                      : 'Xác nhận cho khách nhận sân?',
                    [
                      { text: 'Quay lại', style: 'cancel' },
                      {
                        text: 'Xác nhận',
                        onPress: () =>
                          void run(
                            async () =>
                              setResult(
                                await owner.workspace.confirmCheckIn({
                                  bookingId: result.booking.bookingId,
                                  method: qr ? 'QR_CODE' : 'BOOKING_CODE',
                                  paymentMode: mode,
                                  ...(qr ? { qrCode: qr } : { bookingCode: code.trim() }),
                                }),
                              ),
                            'Đã check-in.',
                          ),
                      },
                    ],
                  )
                }
              />
            </Card>
          ) : null}
        </>
      ) : (
        <>
          <SegmentedControl
            value={venueId}
            onChange={(value) => {
              setVenueId(value);
              setCourtId('');
              setSlots([]);
            }}
            options={[
              { value: '', label: 'Chọn cơ sở' },
              ...venues.map((v) => ({ value: v.venueId, label: v.name })),
            ]}
          />
          <FormField label="Ngày (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          {tab === 'walkin' ? (
            <>
              <SegmentedControl
                value={courtId}
                onChange={(value) => {
                  setCourtId(value);
                  setSlots([]);
                  setSlotId('');
                }}
                options={(selectedVenue?.courts ?? [])
                  .filter((c) => c.active)
                  .map((c) => ({ value: c.venueCourtId, label: c.name }))}
              />
              <PrimaryButton
                label="Xem khung giờ trống"
                disabled={!courtId}
                loading={busy}
                onPress={() => void loadSlots()}
              />
              <SegmentedControl
                value={slotId}
                onChange={setSlotId}
                options={slots
                  .filter((s) => s.status === 'AVAILABLE' && !s.tournamentId)
                  .map((s) => ({
                    value: s.timeSlotId,
                    label: `${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)}`,
                  }))}
              />
              <FormField label="Tên khách" value={name} onChangeText={setName} />
              <FormField
                label="Điện thoại khách"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
              <PrimaryButton
                label="Tạo đơn khách vãng lai"
                loading={busy}
                disabled={!slotId}
                onPress={() =>
                  void run(async () => {
                    if (!name.trim() || !phone.trim())
                      throw new Error('Nhập tên và số điện thoại khách.');
                    const r = await owner.workspace.walkIn({
                      venueCourtId: courtId,
                      timeSlotId: slotId,
                      customerName: name.trim(),
                      customerPhone: phone.trim(),
                    });
                    setResult(r);
                    setCode(r.booking.bookingCode);
                    setQr('');
                    setMode(r.outstandingAmount > 0 ? 'CASH' : 'NONE');
                    setTab('lookup');
                  }, 'Đã tạo đơn khách vãng lai.')
                }
              />
            </>
          ) : (
            <>
              <PrimaryButton
                label="Tra cứu lịch sử"
                loading={busy}
                onPress={() => void run(() => loadHistory())}
              />
              {history.length ? (
                history.map((h) => (
                  <Card key={h.checkIn?.checkInId ?? h.booking.bookingId}>
                    <Copy>
                      {h.booking.bookingCode} · {h.booking.courtName}
                    </Copy>
                    <Copy>
                      {h.checkIn?.method} · {h.checkIn?.checkedInAt}
                    </Copy>
                    <Copy>Đã thu {formatCurrency(h.checkIn?.remainingAmountCollected ?? 0)}</Copy>
                  </Card>
                ))
              ) : (
                <EmptyState title="Chưa có kết quả check-in" />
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
                    onPress={() => void run(() => loadHistory(page - 1))}
                  />
                  <PrimaryButton
                    label="Trang sau"
                    variant="secondary"
                    disabled={page + 1 >= pages || busy}
                    onPress={() => void run(() => loadHistory(page + 1))}
                  />
                </>
              ) : null}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
