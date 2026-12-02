import {
  canSubmitMatchResult,
  getErrorMessage,
  matchProgress,
  matchStatusLabel,
  type MatchCandidate,
  type MatchmakingRequest,
  type MatchSession,
  type MatchStatus,
} from '@/application';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import {
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  StatusBadge,
} from '../../components/ui';
import { Copy, Rows, Title, sportOptions, useAction } from '../../components/feature-ui';
import { MatchmakingSetup, MatchCriteriaCard } from '../../components/matchmaking-setup';
import { ModalPanel } from '../../components/modal-panel';
import { RemoteState, useRemote } from '../../components/remote-data';
import { useApplication, useSession } from '../../providers/application-provider';
import { formatDate, formatTime } from '../../utils/formatters';
import { fonts, useTheme } from '../../theme/theme';

const terminal = ['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'];
const uniqueMatches = (items: MatchSession[]) => [
  ...new Map(items.map((m) => [m.sessionId, m])).values(),
];
const sportLabel = (sport: string) => sportOptions.find((s) => s.value === sport)?.label ?? sport;
export function MatchmakingScreen({
  onBack,
  onChat,
}: {
  onBack: () => void;
  onChat: (id: string) => void;
}) {
  const { community, clientFeatures, social } = useApplication();
  const { user } = useSession();
  const { colors } = useTheme();
  const { busy, run } = useAction();
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const model = useRemote(useCallback(() => social.workspace.matchModel(), [social]));
  const profiles = useRemote(
    useCallback(() => clientFeatures.getSportProfiles(), [clientFeatures]),
  );
  const [status, setStatus] = useState('NOT_IN_QUEUE');
  const [session, setSession] = useState<MatchSession | null>(null);
  const [showSetup, setShowSetup] = useState(!params.sessionId);
  const [history, setHistory] = useState<MatchSession[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [moreHistory, setMoreHistory] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<MatchSession | null>(null);
  const [historyDetailError, setHistoryDetailError] = useState('');
  const [mode, setMode] = useState<'AI' | 'MANUAL'>('AI');
  const [search, setSearch] = useState<MatchStatus['search']>();
  const [queueSize, setQueueSize] = useState<number | undefined>();
  const [queuedAt, setQueuedAt] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [restoring, setRestoring] = useState(true);
  const [statusReady, setStatusReady] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [actionError, setActionError] = useState('');
  const statusVersion = useRef(0),
    historyVersion = useRef(0);
  const queueOperation = useRef(false);
  const historyOffset = useRef(0),
    retryMoreHistory = useRef(false),
    wasQueued = useRef(false);
  const candidates = useRemote(
    useCallback(
      () =>
        status === 'QUEUED' && mode === 'MANUAL'
          ? community.getMatchCandidates()
          : Promise.resolve([] as MatchCandidate[]),
      [community, status, mode],
    ),
  );
  const reloadCandidates = candidates.reload;
  const updateMatch = (next: MatchSession) => {
    setSession((current) => (current?.sessionId === next.sessionId ? next : current));
    setSelectedHistory((current) => (current?.sessionId === next.sessionId ? next : current));
    setHistory((current) => [next, ...current.filter((m) => m.sessionId !== next.sessionId)]);
  };
  const refresh = useCallback(async () => {
    if (queueOperation.current) return;
    const version = ++statusVersion.current;
    try {
      const result: MatchStatus = params.sessionId
        ? await social.workspace
            .getMatchSession(params.sessionId)
            .then((session) => ({ status: session.status, session }))
        : await community.getMatchStatus();
      if (version !== statusVersion.current) return;
      if (params.sessionId || (wasQueued.current && result.session)) setShowSetup(false);
      if (wasQueued.current && result.session)
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      wasQueued.current = result.status === 'QUEUED';
      setStatus(result.status);
      setSession(result.session ?? null);
      setSearch(result.search);
      setQueueSize(result.queueSize);
      if (result.search?.queuedAt) setQueuedAt(result.search.queuedAt);
      if (result.session) {
        const match = result.session;
        setHistory((v) => [match, ...v.filter((m) => m.sessionId !== match.sessionId)]);
        setSelectedHistory((v) => (v?.sessionId === match.sessionId ? match : v));
      }
      setStatusReady(true);
      setStatusError('');
    } catch (e) {
      if (version === statusVersion.current) setStatusError(getErrorMessage(e));
    } finally {
      if (version === statusVersion.current) setRestoring(false);
    }
  }, [community, social, params.sessionId]);
  const loadHistory = useCallback(
    async (append = false) => {
      const version = ++historyVersion.current;
      const offset = append ? historyOffset.current : 0;
      retryMoreHistory.current = append;
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const next = await community.getMatchHistory(offset);
        if (version !== historyVersion.current) return;
        setHistory((v) => uniqueMatches(append ? [...v, ...next] : next));
        historyOffset.current = offset + next.length;
        setMoreHistory(next.length === 10);
      } catch (e) {
        if (version === historyVersion.current) setHistoryError(getErrorMessage(e));
      } finally {
        if (version === historyVersion.current) setHistoryLoading(false);
      }
    },
    [community],
  );
  useEffect(() => {
    setRestoring(true);
    void refresh();
    const tracker = statusVersion;
    return () => {
      tracker.current++;
    };
  }, [refresh]);
  useEffect(() => {
    void loadHistory();
    const tracker = historyVersion;
    return () => {
      tracker.current++;
    };
  }, [loadHistory]);
  const polling = status === 'QUEUED' || (!!session && !terminal.includes(session.status));
  useEffect(() => {
    if (!polling) return;
    let active = true;
    const timer = setInterval(() => {
      if (active && AppState.currentState === 'active') {
        void refresh();
        if (status === 'QUEUED' && mode === 'MANUAL') void reloadCandidates();
      }
    }, 5000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      active = false;
      clearInterval(timer);
      listener.remove();
    };
  }, [polling, refresh, status, mode, reloadCandidates]);
  useEffect(() => {
    if (status !== 'QUEUED') return;
    const tick = () => {
      const value = queuedAt && !/(Z|[+-]\d\d:\d\d)$/.test(queuedAt) ? `${queuedAt}Z` : queuedAt;
      const started = Date.parse(value);
      setElapsed(
        Number.isFinite(started) ? Math.max(0, Math.floor((Date.now() - started) / 1000)) : 0,
      );
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [status, queuedAt]);
  const join = async (payload: MatchmakingRequest) => {
    setActionError('');
    queueOperation.current = true;
    statusVersion.current++;
    try {
      const result = await community.joinMatchmaking(payload);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      setMode(payload.selectionMode);
      setStatus(result.status);
      setSession(result.session ?? null);
      setSearch(result.search);
      setQueuedAt(result.search?.queuedAt || new Date().toISOString());
      wasQueued.current = result.status === 'QUEUED';
      if (result.session) {
        setShowSetup(false);
        setHistory((v) => [
          result.session!,
          ...v.filter((m) => m.sessionId !== result.session!.sessionId),
        ]);
      }
    } catch (e) {
      setActionError(getErrorMessage(e));
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      throw e;
    } finally {
      queueOperation.current = false;
    }
  };
  const historyItems = uniqueMatches([...(session ? [session] : []), ...history]);
  const searchSummary = search
    ? `${sportLabel(search.sportType)} · ${formatDate(search.playDate)} · ${formatTime(search.startTime)}–${formatTime(search.endTime)}`
    : 'Đang so khớp trình độ, lịch rảnh và khoảng cách.';
  const textStyle = {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 21,
  };
  return (
    <Screen scrollRef={scrollRef}>
      <PageHeader
        title="AI ghép trận"
        onBack={onBack}
        subtitle="Chọn môn, khung giờ rảnh và nơi chơi. GOAT AI tìm đối thủ cùng trình, rồi gợi ý sân còn trống cho hai bên."
      />
      {actionError ? (
        <Text style={[textStyle, { color: colors.danger }]} accessibilityRole="alert">
          {actionError}
        </Text>
      ) : null}
      {restoring ? (
        <Card>
          <LoadingState label="Đang khôi phục phiên ghép kèo…" />
        </Card>
      ) : !statusReady ? (
        <Card style={{ gap: 12 }}>
          <EmptyState title="Không tải được trạng thái ghép trận" description={statusError} />
          <PrimaryButton
            label="Thử lại trạng thái ghép trận"
            onPress={() => {
              setRestoring(true);
              void refresh();
            }}
          />
        </Card>
      ) : status === 'QUEUED' ? (
        <Card style={{ gap: 14 }}>
          <StatusBadge label="Đang tìm kiếm" tone="success" />
          <Title>
            {mode === 'MANUAL' ? 'Chọn đối thủ phù hợp' : 'GOAT AI đang quét đối thủ phù hợp'}
          </Title>
          <Copy>{searchSummary}</Copy>
          <View
            style={{
              backgroundColor: colors.primarySoft,
              padding: 20,
              borderRadius: 16,
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Text style={{ fontFamily: fonts.extrabold, fontSize: 28, color: colors.primary }}>
              {String(Math.floor(elapsed / 60)).padStart(2, '0')}:
              {String(elapsed % 60).padStart(2, '0')}
            </Text>
            <Text style={textStyle}>
              {
                [
                  'Đang so ELO theo môn',
                  'Đang tìm phần rảnh chung của hai bên',
                  'Đang đo khoảng cách tới các đối thủ',
                  'Đang xét trình độ và phong cách chơi',
                ][Math.floor(elapsed / 2) % 4]
              }
            </Text>
          </View>
          {queueSize != null ? <Copy>{queueSize} lượt tìm trong hàng chờ</Copy> : null}
          {search && search.members.length > 1 ? (
            <>
              <Title>
                {search.queuedBy && search.queuedBy !== user?.userId
                  ? `${search.leaderName || 'Đồng đội'} đã đưa bạn vào đội này`
                  : `Đội của bạn · ${search.members.length} người`}
              </Title>
              {search.members.map((m) => (
                <Copy key={m.userId}>
                  {m.name}
                  {m.userId === search.queuedBy ? ' · Người dẫn đội' : ''}
                </Copy>
              ))}
            </>
          ) : null}
          {mode === 'MANUAL' ? (
            <>
              <RemoteState remote={candidates}>
                {candidates.data?.map((c) => (
                  <Card key={c.participant.participantId} style={{ gap: 10 }}>
                    <Title>{c.participant.name}</Title>
                    <Copy>
                      ELO {c.participant.eloRating} · {c.distanceKm.toFixed(1)} km · Chênh ELO{' '}
                      {c.eloDifference}
                    </Copy>
                    <Copy>
                      {formatTime(c.startTime)}–{formatTime(c.endTime)}
                    </Copy>
                    <PrimaryButton
                      label={`Chọn ${c.participant.name}`}
                      loading={busy}
                      onPress={() =>
                        void run(async () => {
                          queueOperation.current = true;
                          statusVersion.current++;
                          try {
                            const next = await community.selectMatchCandidate(
                              c.participant.participantId,
                            );
                            setSession(next);
                            setStatus(next.status);
                            setShowSetup(false);
                            scrollRef.current?.scrollTo({ y: 0, animated: false });
                            wasQueued.current = false;
                          } finally {
                            queueOperation.current = false;
                          }
                        })
                      }
                    />
                  </Card>
                ))}
                {!candidates.data?.length ? (
                  <Copy>Chưa có đối thủ phù hợp. Bạn có thể tải lại hoặc rời hàng chờ.</Copy>
                ) : null}
              </RemoteState>
              <PrimaryButton
                label="Tải danh sách đối thủ"
                variant="secondary"
                loading={candidates.loading}
                onPress={() => void candidates.reload()}
              />
            </>
          ) : null}
          {statusError ? (
            <Text style={[textStyle, { color: colors.danger }]}>
              Đang chờ kết nối lại: {statusError}
            </Text>
          ) : null}
          <PrimaryButton
            label="Dừng tìm đối thủ"
            variant="secondary"
            loading={busy}
            onPress={() =>
              void run(async () => {
                queueOperation.current = true;
                statusVersion.current++;
                try {
                  await community.leaveMatchmaking();
                  wasQueued.current = false;
                  setSearch(undefined);
                  setQueuedAt('');
                  setStatus('NOT_IN_QUEUE');
                  setShowSetup(true);
                  scrollRef.current?.scrollTo({ y: 0, animated: false });
                } finally {
                  queueOperation.current = false;
                }
                await refresh();
              })
            }
          />
        </Card>
      ) : session && !showSetup ? (
        <>
          <MatchPanel match={session} onChange={updateMatch} onChat={onChat} />
          <PrimaryButton
            label="Quay lại thiết lập kèo"
            variant="secondary"
            onPress={() => {
              setShowSetup(true);
              scrollRef.current?.scrollTo({ y: 0, animated: false });
              router.setParams({ sessionId: '' });
            }}
          />
        </>
      ) : (
        <RemoteState remote={profiles}>
          <MatchmakingSetup
            profiles={profiles.data ?? []}
            matches={historyItems}
            busy={busy}
            onSubmit={(payload) => run(() => join(payload))}
            onStepChange={() => scrollRef.current?.scrollTo({ y: 0, animated: false })}
          />
        </RemoteState>
      )}
      <MatchCriteriaCard model={model.data} />
      {model.error ? (
        <PrimaryButton
          label="Tải lại thông tin mô hình"
          variant="ghost"
          onPress={() => void model.reload()}
        />
      ) : null}
      <Title>Ghép kèo gần đây</Title>
      <Copy>Kèo đang chạy vẫn được theo dõi khi bạn quay lại thiết lập.</Copy>
      {historyItems.map((m) => (
        <Pressable
          key={m.sessionId}
          accessibilityRole="button"
          accessibilityLabel={`Xem kèo ${sportLabel(m.sportType)} ngày ${formatDate(m.playDate)}`}
          onPress={() => {
            setSelectedHistory(m);
            setHistoryDetailError('');
            void social.workspace
              .getMatchSession(m.sessionId)
              .then(updateMatch)
              .catch((e) => setHistoryDetailError(getErrorMessage(e)));
          }}
        >
          <Card style={{ gap: 10 }}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold }}>
              {sportLabel(m.sportType)} · {formatDate(m.playDate)}
            </Text>
            <Copy>
              {formatTime(m.startTime)}–{formatTime(m.endTime)} ·{' '}
              {m.participants.map((p) => p.name).join(' – ')}
            </Copy>
            <StatusBadge label={matchStatusLabel(m.status)} />
          </Card>
        </Pressable>
      ))}
      {historyLoading ? (
        <LoadingState label="Đang tải kèo gần đây…" />
      ) : historyError ? (
        <Card style={{ gap: 12 }}>
          <EmptyState title="Không tải được kèo gần đây" description={historyError} />
          <PrimaryButton
            label="Thử lại lịch sử ghép trận"
            onPress={() => void loadHistory(retryMoreHistory.current)}
          />
        </Card>
      ) : !historyItems.length ? (
        <EmptyState
          title="Chưa có kèo gần đây"
          description="Tạo lượt tìm đầu tiên để gặp đối thủ cùng trình."
        />
      ) : null}
      {moreHistory && !historyLoading && !historyError ? (
        <PrimaryButton
          label="Xem thêm lịch sử trận"
          variant="secondary"
          onPress={() => void loadHistory(true)}
        />
      ) : null}
      <ModalPanel
        visible={!!selectedHistory}
        title="Chi tiết kèo"
        onClose={() => setSelectedHistory(null)}
      >
        {historyDetailError ? <Copy>{historyDetailError}</Copy> : null}
        {selectedHistory ? (
          <MatchPanel
            key={selectedHistory.sessionId}
            match={selectedHistory}
            onChange={updateMatch}
            onChat={onChat}
          />
        ) : null}
      </ModalPanel>
    </Screen>
  );
}

function MatchPanel({
  match: m,
  onChange,
  onChat,
}: {
  match: MatchSession;
  onChange: (m: MatchSession) => void;
  onChat: (id: string) => void;
}) {
  const { community, social, bookings } = useApplication();
  const { user } = useSession();
  const { busy, run } = useAction();
  const [myScore, setMyScore] = useState('');
  const [theirScore, setTheirScore] = useState('');
  const [rating, setRating] = useState('5');
  const [fair, setFair] = useState('5');
  const [comment, setComment] = useState('');
  const [caption, setCaption] = useState('');
  const designated = m.proposal?.designatedBookerId === user?.userId;
  const offline = !!m.proposal?.offlineBooking;
  const offlineVenue = offline
    ? m.proposal?.venueOptions?.find((venue) => venue.venueId === m.proposal?.venueId)
    : null;
  const progress = matchProgress(m);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const act = (fn: () => Promise<MatchSession>) => run(async () => onChange(await fn()));
  return (
    <Card style={{ gap: 14 }}>
      <Title>
        {sportLabel(m.sportType)} · {formatDate(m.playDate)}
      </Title>
      <StatusBadge label={matchStatusLabel(m.status)} />
      <Copy>
        {progress.steps
          .map(
            (step, index) =>
              `${index < progress.current || m.status === 'COMPLETED' ? '✓ ' : index === progress.current ? '● ' : ''}${step}`,
          )
          .join(' → ')}
      </Copy>
      {offline ? (
        <Copy>
          Sân ngoài hệ thống: không thu cọc, không có vé QR hay check-in. Chỉ tính ELO khi hai bên
          nhập cùng tỷ số sau giờ chơi.
        </Copy>
      ) : null}
      {offlineVenue ? (
        <Card>
          <Title>{offlineVenue.venueName}</Title>
          <Copy>{offlineVenue.address}</Copy>
          {offlineVenue.phone ? (
            <PrimaryButton
              label="Gọi sân để chốt giờ"
              variant="secondary"
              onPress={() =>
                void Linking.openURL(`tel:${offlineVenue.phone!.replace(/[^+\d]/g, '')}`)
              }
            />
          ) : null}
          {offlineVenue.latitude != null && offlineVenue.longitude != null ? (
            <PrimaryButton
              label="Chỉ đường"
              variant="secondary"
              onPress={() =>
                void Linking.openURL(
                  `https://www.google.com/maps/dir/?api=1&destination=${offlineVenue.latitude},${offlineVenue.longitude}`,
                )
              }
            />
          ) : null}
        </Card>
      ) : null}
      {m.proposal?.cancelReason === 'RESULT_NOT_CONFIRMED' ? (
        <Copy>Hai bên chưa nhập cùng tỷ số trong thời hạn nên trận không được tính ELO.</Copy>
      ) : null}
      {m.resultDeadlineAt ? (
        <Copy>Hạn nhập kết quả: {new Date(m.resultDeadlineAt).toLocaleString('vi-VN')}</Copy>
      ) : null}
      <Copy>
        {formatTime(m.startTime)}–{formatTime(m.endTime)} · Tương thích{' '}
        {Math.round(m.compatibilityScore || 0)}%
      </Copy>
      {m.participants.map((p) => (
        <Copy key={p.participantId}>
          {p.name} · ELO {p.eloRating}
        </Copy>
      ))}
      {['PROPOSED', 'ACCEPTED_BY_ONE'].includes(m.status) ? (
        <Rows>
          <PrimaryButton
            label="Đồng ý"
            loading={busy}
            onPress={() => void act(() => community.decideMatch(m.sessionId, true))}
          />
          <PrimaryButton
            label="Từ chối"
            variant="danger"
            loading={busy}
            onPress={() => void act(() => community.decideMatch(m.sessionId, false))}
          />
        </Rows>
      ) : null}
      {m.proposal?.conversationId ? (
        <PrimaryButton
          label="Trò chuyện với đối thủ"
          onPress={() => onChat(m.proposal!.conversationId!)}
        />
      ) : null}
      {m.status === 'ACCEPTED' ? (
        <>
          <Copy>
            {designated
              ? 'Bạn được phân công chọn và đặt sân.'
              : 'Đang chờ người được phân công đặt sân.'}
          </Copy>
          <Copy>
            Tìm sân:{' '}
            {(
              {
                PENDING: 'Đang tìm sân',
                READY: 'Đã có sân phù hợp',
                NO_AVAILABILITY: 'Chưa có sân trống trong khung giờ chung',
                SERVICE_UNAVAILABLE: 'Dịch vụ sân tạm gián đoạn',
              } as Record<string, string>
            )[m.proposal?.venueSearchStatus || 'PENDING'] ?? 'Đang cập nhật'}
          </Copy>
          <PrimaryButton
            label="Kiểm tra lại lịch sân"
            variant="secondary"
            loading={busy}
            onPress={() => void act(() => social.workspace.refreshVenues(m.sessionId))}
          />
          {m.proposal?.venueOptions?.map((v) => (
            <Card key={`${v.venueId}:${v.venueCourtId}`}>
              <Title>{v.venueName}</Title>
              {v.external ? (
                <Copy>Sân ngoài hệ thống · Gọi sân để chốt giờ, không đặt cọc online</Copy>
              ) : null}
              <Copy>
                {v.address} · {v.distanceKm?.toFixed(1)} km · ★ {v.rating}
              </Copy>
              <Copy>
                {v.matchReason} · {v.slotStart}–{v.slotEnd}
              </Copy>
              {v.external && v.phone ? (
                <PrimaryButton
                  label="Gọi sân"
                  variant="secondary"
                  onPress={() => void Linking.openURL(`tel:${v.phone!.replace(/[^+\d]/g, '')}`)}
                />
              ) : null}
              {designated && (v.venueCourtId || v.external) ? (
                <PrimaryButton
                  label={v.external ? 'Chốt sân ngoài hệ thống' : 'Chọn sân'}
                  loading={busy}
                  onPress={() =>
                    void act(() =>
                      social.workspace.selectVenue(m.sessionId, v.venueId, v.venueCourtId),
                    )
                  }
                />
              ) : null}
            </Card>
          ))}
        </>
      ) : null}
      {m.status === 'VENUE_SELECTED' && designated && !offline ? (
        <PrimaryButton
          label="Đặt sân cho trận"
          loading={busy}
          onPress={() =>
            void run(async () => {
              const v = m.proposal?.venueOptions?.find(
                (v) => v.venueCourtId === m.proposal?.venueCourtId,
              );
              if (!m.proposal?.venueCourtId) throw new Error('Chưa chọn sân.');
              const b = await bookings.create({
                venueCourtId: m.proposal.venueCourtId,
                playDate: m.playDate,
                startTime: v?.slotStart || m.startTime,
                endTime: v?.slotEnd || m.endTime,
                matchmakingSessionId: m.sessionId,
              });
              router.push({
                pathname: '/player/bookings/[id]',
                params: { id: b.bookingId, matchmakingSessionId: m.sessionId },
              });
            })
          }
        />
      ) : null}
      {m.proposal?.bookingId && !offline ? (
        <PrimaryButton
          label="Xem đơn đặt sân"
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/player/bookings/[id]',
              params: { id: m.proposal!.bookingId!, matchmakingSessionId: m.sessionId },
            })
          }
        />
      ) : null}
      {canSubmitMatchResult(m, now) ? (
        <>
          <FormField
            label="Điểm bên bạn"
            value={myScore}
            onChangeText={setMyScore}
            keyboardType="number-pad"
          />
          <FormField
            label="Điểm đối thủ"
            value={theirScore}
            onChangeText={setTheirScore}
            keyboardType="number-pad"
          />
          <PrimaryButton
            label="Gửi / xác nhận kết quả"
            loading={busy}
            onPress={() =>
              void act(async () => {
                if (!/^\d+$/.test(myScore) || !/^\d+$/.test(theirScore))
                  throw new Error('Điểm phải là số nguyên không âm.');
                return social.workspace.matchResult(
                  m.sessionId,
                  Number(myScore),
                  Number(theirScore),
                );
              })
            }
          />
        </>
      ) : null}
      {m.result ? (
        <>
          <Title>
            Kết quả {m.result.participantOneScore}–{m.result.participantTwoScore}
          </Title>
          {Object.entries(m.result.eloUpdates ?? {}).map(([id, elo]) => (
            <Copy key={id}>
              {m.participants.find((p) => p.participantId === id)?.name || id}: {elo}
            </Copy>
          ))}
        </>
      ) : null}
      {m.status === 'COMPLETED' ? (
        <>
          <FormField
            label="Đánh giá đối thủ 1–5"
            value={rating}
            onChangeText={setRating}
            keyboardType="number-pad"
          />
          <FormField
            label="Fair play 1–5"
            value={fair}
            onChangeText={setFair}
            keyboardType="number-pad"
          />
          <FormField label="Nhận xét" value={comment} onChangeText={setComment} />
          <PrimaryButton
            label="Gửi đánh giá"
            loading={busy}
            onPress={() =>
              void act(async () => {
                if (![rating, fair].every((v) => /^[1-5]$/.test(v)))
                  throw new Error('Chọn điểm đánh giá từ 1 đến 5.');
                return social.workspace.matchFeedback(
                  m.sessionId,
                  Number(rating),
                  Number(fair),
                  comment,
                );
              })
            }
          />
        </>
      ) : null}
      {[
        'ACCEPTED',
        'VENUE_SELECTED',
        'BOOKING_PENDING',
        'CONFIRMED',
        'CHECKED_IN',
        'RESULT_PENDING',
        'COMPLETED',
      ].includes(m.status) ? (
        <>
          <FormField label="Nội dung chia sẻ" value={caption} onChangeText={setCaption} />
          <PrimaryButton
            label="Chia sẻ lên bảng tin"
            variant="secondary"
            loading={busy}
            onPress={() =>
              void run(
                () => social.workspace.shareMatch(m.sessionId, `Trận ${m.sportType}`, caption),
                'Đã chia sẻ.',
              )
            }
          />
        </>
      ) : null}
      {['ACCEPTED', 'VENUE_SELECTED'].includes(m.status) ? (
        <PrimaryButton
          label="Hủy kèo"
          variant="danger"
          loading={busy}
          onPress={() =>
            Alert.alert('Hủy kèo?', 'Đối thủ sẽ được thông báo.', [
              { text: 'Giữ lại', style: 'cancel' },
              {
                text: 'Hủy kèo',
                style: 'destructive',
                onPress: () => void act(() => social.workspace.cancelMatch(m.sessionId)),
              },
            ])
          }
        />
      ) : null}
    </Card>
  );
}
