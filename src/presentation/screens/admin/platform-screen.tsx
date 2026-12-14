import { useCallback, useEffect, useRef, useState } from 'react';
import { statusLabel } from '../../utils/labels';
import { Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ContentAppeal, ContentReport, ModerationAction } from '@/application';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import type { OwnerReview, OwnerReviewStatus } from '@/application/owner/owner-review';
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
import { Copy, Title, useFeatureStyles, useAction } from '../../components/feature-ui';
import { ModalPanel } from '../../components/modal-panel';
import { AiVerdict } from '../../components/ai-verdict';
import { ModerationTargetViewer } from '../../components/moderation-target';
import { useApplication, useSession } from '../../providers/application-provider';
import { hasPermission } from '@/application';
import { useRemote } from '../../components/remote-data';
import {
  ExternalVenueImportPanel,
  PotentialVenuesPanel,
  VenueSuggestionsPanel,
} from './external-venues-panel';

function Pagination({
  page,
  pages,
  busy,
  load,
}: {
  page: number;
  pages: number;
  busy: boolean;
  load: (page: number) => void;
}) {
  return (
    <>
      <Copy>
        Trang {page + 1}/{Math.max(1, pages)}
      </Copy>
      {page > 0 ? (
        <PrimaryButton
          label="Trang trước"
          variant="secondary"
          disabled={busy}
          onPress={() => load(page - 1)}
        />
      ) : null}
      {page + 1 < pages ? (
        <PrimaryButton
          label="Trang tiếp"
          variant="secondary"
          disabled={busy}
          onPress={() => load(page + 1)}
        />
      ) : null}
    </>
  );
}
export function PlatformVenuesScreen() {
  const { user } = useSession();
  const { externalVenues } = useApplication();
  const router = useRouter();
  const { tab: requested } = useLocalSearchParams<{ tab?: string }>();
  const canImport = hasPermission(user, 'SUSPEND_VENUE');
  const pending = useRemote(
    useCallback(
      () => (canImport ? externalVenues.workspace.suggestionCount() : Promise.resolve(0)),
      [canImport, externalVenues],
    ),
  );
  const tab =
    canImport && ['external', 'suggestions', 'potential'].includes(requested ?? '')
      ? requested!
      : 'partners';
  const navigation = canImport ? (
    <SegmentedControl
      value={tab}
      onChange={(value) => router.setParams({ tab: value })}
      options={[
        { value: 'partners', label: 'Đối tác' },
        { value: 'external', label: 'Sân ngoài hệ thống' },
        {
          value: 'suggestions',
          label: `Gợi ý sân${pending.data ? ` (${pending.data > 99 ? '99+' : pending.data})` : ''}`,
        },
        { value: 'potential', label: 'Sân tiềm năng' },
      ]}
    />
  ) : null;
  if (tab === 'partners') return <PartnerVenuesScreen navigation={navigation} />;
  return (
    <Screen>
      <PageHeader title="Cơ sở trên nền tảng" onBack={() => router.back()} />
      {navigation}
      {tab === 'external' ? (
        <ExternalVenueImportPanel />
      ) : tab === 'suggestions' ? (
        <VenueSuggestionsPanel
          onChange={() => {
            void pending.reload();
          }}
        />
      ) : (
        <PotentialVenuesPanel />
      )}
    </Screen>
  );
}
function PartnerVenuesScreen({ navigation }: { navigation: React.ReactNode }) {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { ownerId, ownerName } = useLocalSearchParams<{ ownerId?: string; ownerName?: string }>();
  const { platform } = useApplication();
  const { run, busy } = useAction();
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<OwnerVenueOverview[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<OwnerVenueOverview | null>(null);
  const [reason, setReason] = useState('');
  const requestVersion = useRef(0);
  const load = useCallback(
    async (target = 0) => {
      const version = ++requestVersion.current;
      setLoading(true);
      try {
        const result = await platform.workspace.venues({
          ownerId,
          status: status || undefined,
          query: keyword || undefined,
          page: target,
          size: 20,
        });
        if (version !== requestVersion.current) return;
        setItems(result.items);
        setTotal(result.total);
        setPage(target);
      } finally {
        if (version === requestVersion.current) setLoading(false);
      }
    },
    [keyword, platform, status, ownerId],
  );
  useEffect(() => {
    void run(() => load());
  }, [load, run]);
  return (
    <Screen>
      <PageHeader
        title="Cơ sở trên nền tảng"
        subtitle={`${total} cơ sở`}
        onBack={() => router.back()}
      />
      {navigation}
      <SegmentedControl
        value={status}
        onChange={setStatus}
        options={[
          { value: '', label: 'Tất cả' },
          { value: 'ACTIVE', label: 'Đang mở' },
          { value: 'INACTIVE', label: 'Tạm tắt' },
          { value: 'SUSPENDED', label: 'Đình chỉ' },
        ]}
      />
      {ownerId ? (
        <Card>
          <Copy>Cơ sở của {ownerName || 'chủ sân'}</Copy>
          <PrimaryButton
            label="Bỏ lọc chủ sân"
            variant="ghost"
            onPress={() => router.setParams({ ownerId: '', ownerName: '' })}
          />
        </Card>
      ) : null}
      <FormField label="Tên / email / điện thoại / địa chỉ" value={query} onChangeText={setQuery} />
      <PrimaryButton
        label="Tìm kiếm"
        loading={busy}
        onPress={() => {
          if (keyword === query.trim()) void run(() => load());
          else setKeyword(query.trim());
        }}
      />
      {loading ? (
        <LoadingState />
      ) : items.length ? (
        items.map((v) => (
          <Card key={v.venueId} style={featureStyles.card}>
            <Title>{v.name}</Title>
            <Copy>{v.address}</Copy>
            <StatusBadge
              label={v.suspendedAt ? 'Bị đình chỉ' : v.active ? 'Đang mở' : 'Tạm tắt'}
              tone={v.suspendedAt ? 'danger' : v.active ? 'success' : 'neutral'}
            />
            {v.suspensionReason ? <Copy>{v.suspensionReason}</Copy> : null}
            <PrimaryButton
              label="Xem đánh giá"
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/platform-reviews', params: { venueId: v.venueId } })
              }
            />
            <PrimaryButton
              label={v.suspendedAt ? 'Gỡ đình chỉ' : 'Đình chỉ'}
              variant={v.suspendedAt ? 'secondary' : 'danger'}
              disabled={busy}
              onPress={() => {
                if (!v.suspendedAt) {
                  setSelected(v);
                  setReason('');
                  return;
                }
                Alert.alert('Gỡ đình chỉ?', `${v.name} sẽ nhận đơn đặt sân trở lại.`, [
                  { text: 'Quay lại', style: 'cancel' },
                  {
                    text: 'Gỡ đình chỉ',
                    onPress: () =>
                      void run(async () => {
                        await platform.workspace.reinstate(v.venueId);
                        await load(page);
                      }),
                  },
                ]);
              }}
            />
          </Card>
        ))
      ) : (
        <EmptyState title="Không có cơ sở phù hợp" />
      )}
      <Pagination
        page={page}
        pages={Math.ceil(total / 20)}
        busy={busy}
        load={(p) => void run(() => load(p))}
      />
      <ModalPanel
        visible={!!selected}
        title={`Đình chỉ ${selected?.name ?? ''}`}
        onClose={() => {
          if (!busy) setSelected(null);
        }}
      >
        <Copy>Cơ sở bị ẩn khỏi tìm kiếm và không nhận đơn mới. Chủ sân không thể tự mở lại.</Copy>
        <FormField
          label="Lý do (10–500 ký tự)"
          value={reason}
          onChangeText={setReason}
          multiline
          maxLength={500}
        />
        <PrimaryButton
          label="Xác nhận đình chỉ"
          variant="danger"
          loading={busy}
          disabled={reason.trim().length < 10}
          onPress={() =>
            void run(async () => {
              if (!selected) return;
              await platform.suspend(selected.venueId, reason);
              setSelected(null);
              await load(page);
            })
          }
        />
      </ModalPanel>
    </Screen>
  );
}
export function PlatformReviewsScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { venueId } = useLocalSearchParams<{ venueId?: string }>();
  const { platform } = useApplication();
  const { run, busy } = useAction();
  const [status, setStatus] = useState('');
  const [rating, setRating] = useState('');
  const [aiFlagged, setAiFlagged] = useState(false);
  const [items, setItems] = useState<OwnerReview[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const requestVersion = useRef(0);
  const load = useCallback(
    async (target = 0) => {
      const version = ++requestVersion.current;
      setLoading(true);
      try {
        const r = await platform.workspace.reviews({
          status: (status || undefined) as OwnerReviewStatus | undefined,
          rating: Number(rating) || undefined,
          aiFlagged: aiFlagged || undefined,
          venueId,
          page: target,
          size: 20,
        });
        if (version !== requestVersion.current) return;
        setItems(r.result ?? []);
        setPage(r.meta.page);
        setPages(r.meta.pages);
      } finally {
        if (version === requestVersion.current) setLoading(false);
      }
    },
    [platform, rating, status, venueId, aiFlagged],
  );
  useEffect(() => {
    void run(() => load());
  }, [load, run]);
  const moderate = (item: OwnerReview, target: OwnerReviewStatus) => {
    const apply = () =>
      void run(async () => {
        await platform.workspace.moderateReview(item.reviewId, target);
        await load(page);
      });
    if (target === 'REMOVED')
      Alert.alert('Gỡ vĩnh viễn đánh giá?', 'Đánh giá bị gỡ không thể khôi phục.', [
        { text: 'Quay lại', style: 'cancel' },
        { text: 'Gỡ đánh giá', style: 'destructive', onPress: apply },
      ]);
    else apply();
  };
  return (
    <Screen>
      <PageHeader title="Kiểm duyệt đánh giá" onBack={() => router.back()} />
      <PrimaryButton
        label={aiFlagged ? 'Đang lọc AI gắn cờ · Bỏ lọc' : 'Chỉ xem đánh giá AI gắn cờ'}
        variant="secondary"
        onPress={() => setAiFlagged(!aiFlagged)}
      />
      <SegmentedControl
        value={status}
        onChange={setStatus}
        options={[
          { value: '', label: 'Tất cả' },
          { value: 'PUBLISHED', label: 'Hiển thị' },
          { value: 'HIDDEN', label: 'Đã ẩn' },
          { value: 'REMOVED', label: 'Đã gỡ' },
        ]}
      />
      <SegmentedControl
        value={rating}
        onChange={setRating}
        options={[
          { value: '', label: 'Mọi số sao' },
          ...['1', '2', '3', '4', '5'].map((value) => ({ value, label: `${value} ★` })),
        ]}
      />
      {loading ? (
        <LoadingState />
      ) : items.length ? (
        items.map((item) => (
          <Card key={item.reviewId} style={featureStyles.card}>
            <Title>
              {item.venueName} · {item.rating} ★
            </Title>
            <Copy>{item.content}</Copy>
            <AiVerdict value={item.ai} />
            <Copy>
              {item.bookingCode} · {item.status}
            </Copy>
            {item.status !== 'REMOVED' ? (
              <>
                <PrimaryButton
                  label={item.status === 'HIDDEN' ? 'Hiện lại' : 'Ẩn đánh giá'}
                  variant="secondary"
                  disabled={busy}
                  onPress={() => moderate(item, item.status === 'HIDDEN' ? 'PUBLISHED' : 'HIDDEN')}
                />
                <PrimaryButton
                  label="Gỡ vĩnh viễn"
                  variant="danger"
                  disabled={busy}
                  onPress={() => moderate(item, 'REMOVED')}
                />
              </>
            ) : null}
          </Card>
        ))
      ) : (
        <EmptyState title="Không có đánh giá phù hợp" />
      )}
      <Pagination page={page} pages={pages} busy={busy} load={(p) => void run(() => load(p))} />
    </Screen>
  );
}
const actions: { value: ModerationAction; label: string }[] = [
  { value: 'HIDE_CONTENT', label: 'Ẩn nội dung' },
  { value: 'REMOVE_CONTENT', label: 'Gỡ nội dung' },
  { value: 'RESTORE_CONTENT', label: 'Khôi phục' },
  { value: 'WARNING', label: 'Cảnh cáo' },
  { value: 'DISMISS_REPORT', label: 'Bỏ qua báo cáo' },
];
export function ModerationScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { platform } = useApplication();
  const { run, busy } = useAction();
  const [tab, setTab] = useState('reports');
  const [status, setStatus] = useState('PENDING');
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [appeals, setAppeals] = useState<ContentAppeal[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ContentReport | null>(null);
  const [action, setAction] = useState<ModerationAction>('WARNING');
  const [reason, setReason] = useState('');
  const requestVersion = useRef(0);
  const load = useCallback(
    async (target = 0) => {
      const version = ++requestVersion.current;
      setLoading(true);
      try {
        if (tab === 'reports') {
          const r = await platform.workspace.reports(target, status || undefined);
          if (version !== requestVersion.current) return;
          setReports(r.items);
          setPages(r.pages);
        } else {
          const r = await platform.workspace.appeals(target, status || undefined);
          if (version !== requestVersion.current) return;
          setAppeals(r.items);
          setPages(r.pages);
        }
        setPage(target);
      } finally {
        if (version === requestVersion.current) setLoading(false);
      }
    },
    [platform, status, tab],
  );
  useEffect(() => {
    void run(() => load());
  }, [load, run]);
  return (
    <Screen>
      <PageHeader title="Báo cáo & khiếu nại" onBack={() => router.back()} />
      <SegmentedControl
        value={tab}
        onChange={(value) => {
          setTab(value);
          setStatus('PENDING');
        }}
        options={[
          { value: 'reports', label: 'Báo cáo' },
          { value: 'appeals', label: 'Khiếu nại' },
        ]}
      />
      <SegmentedControl
        value={status}
        onChange={setStatus}
        options={[
          { value: '', label: 'Tất cả' },
          ...(tab === 'reports'
            ? ['PENDING', 'REVIEWING', 'RESOLVED', 'REJECTED']
            : ['PENDING', 'APPROVED', 'REJECTED']
          ).map((value) => ({ value, label: statusLabel(value) })),
        ]}
      />
      {loading ? (
        <LoadingState />
      ) : tab === 'reports' ? (
        reports.length ? (
          reports.map((item) => (
            <Card key={item.reportId} style={featureStyles.card}>
              <Title>
                {item.targetType} · {item.status}
              </Title>
              <Copy>{item.targetId}</Copy>
              <Copy>{item.reason}</Copy>
              <AiVerdict value={item.ai} />
              <ModerationTargetViewer type={item.targetType} id={item.targetId} />
              {item.actions?.map((a) => (
                <Copy key={a.actionId}>
                  {a.actionType}: {a.reason}
                </Copy>
              ))}
              {['PENDING', 'REVIEWING'].includes(item.status) ? (
                <PrimaryButton
                  label="Xử lý báo cáo"
                  disabled={busy}
                  onPress={() => {
                    setSelected(item);
                    setAction('WARNING');
                    setReason('');
                  }}
                />
              ) : null}
            </Card>
          ))
        ) : (
          <EmptyState title="Không có báo cáo" />
        )
      ) : appeals.length ? (
        appeals.map((item) => (
          <Card key={item.appealId} style={featureStyles.card}>
            <Title>
              {item.actionType} · {item.status}
            </Title>
            <Copy>{item.reason}</Copy>
            <Copy>
              {item.targetType} · {item.targetId}
            </Copy>
            {item.status === 'PENDING' ? (
              <>
                <PrimaryButton
                  label="Chấp thuận"
                  loading={busy}
                  onPress={() =>
                    void run(async () => {
                      await platform.workspace.reviewAppeal(item.appealId, 'APPROVED');
                      await load(page);
                    })
                  }
                />
                <PrimaryButton
                  label="Từ chối"
                  variant="danger"
                  loading={busy}
                  onPress={() =>
                    void run(async () => {
                      await platform.workspace.reviewAppeal(item.appealId, 'REJECTED');
                      await load(page);
                    })
                  }
                />
              </>
            ) : null}
          </Card>
        ))
      ) : (
        <EmptyState title="Không có khiếu nại" />
      )}
      <Pagination page={page} pages={pages} busy={busy} load={(p) => void run(() => load(p))} />
      <ModalPanel
        visible={!!selected}
        title="Xử lý báo cáo"
        onClose={() => {
          if (!busy) setSelected(null);
        }}
      >
        <Copy>{selected?.reason}</Copy>
        <SegmentedControl value={action} onChange={setAction} options={actions} />
        <FormField label="Lý do xử lý" value={reason} onChangeText={setReason} multiline />
        <PrimaryButton
          label="Xác nhận xử lý"
          variant="danger"
          loading={busy}
          disabled={!reason.trim()}
          onPress={() =>
            void run(async () => {
              if (!selected) return;
              await platform.act(selected.reportId, action, reason);
              setSelected(null);
              await load(page);
            })
          }
        />
      </ModalPanel>
    </Screen>
  );
}
