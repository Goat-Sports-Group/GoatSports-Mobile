import { useCallback, useEffect, useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import type {
  AdminClub,
  AdminTournamentStatus,
  BroadcastAudience,
  ClubState,
  KnowledgeGap,
  KnowledgeGapStatus,
} from '@/application/operations';
import type { SportType } from '@/application';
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
import { Copy, Rows, Title, sportOptions, useAction } from '../../components/feature-ui';
import { ConfirmAction, Pager, RemoteState, useRemote } from '../../components/remote-data';
import { ModalPanel } from '../../components/modal-panel';
import { useApplication } from '../../providers/application-provider';
import { formatCurrency } from '../../utils/formatters';
import { useUserNames } from '../../components/user-directory';

export function PlatformCommunityScreen() {
  const router = useRouter();
  const { operations } = useApplication();
  const api = operations.workspace;
  const [tab, setTab] = useState('clubs');
  const [sport, setSport] = useState('');
  const [keyword, setKeyword] = useState('');
  const [state, setState] = useState('');
  const [page, setPage] = useState(0);
  const [club, setClub] = useState<AdminClub | null>(null);
  const [memberPage, setMemberPage] = useState(0);
  const list = useRemote(
    useCallback(async () => {
      const filter = {
        page,
        size: 20,
        keyword,
        sportType: (sport || undefined) as SportType | undefined,
      };
      return tab === 'clubs'
        ? {
            type: 'clubs' as const,
            ...(await api.getClubs({
              ...filter,
              state: (state || undefined) as ClubState | undefined,
            })),
          }
        : {
            type: 'tournaments' as const,
            ...(await api.getTournaments({
              ...filter,
              state: (state || undefined) as AdminTournamentStatus | undefined,
            })),
          };
    }, [api, keyword, page, sport, state, tab]),
  );
  const members = useRemote(
    useCallback(
      () =>
        club
          ? api.getClubMembers(club.clubId, memberPage, 20)
          : Promise.resolve({ items: [], total: 0 }),
      [api, club, memberPage],
    ),
  );
  const name = useUserNames([
    ...(list.data?.items.map((item) => ('ownerId' in item ? item.ownerId : item.organizerId)) ??
      []),
    ...(members.data?.items.map((member) => member.userId) ?? []),
  ]);
  return (
    <Screen>
      <PageHeader title="CLB và giải đấu toàn sàn" onBack={() => router.back()} />
      <SegmentedControl
        value={tab}
        onChange={(v) => {
          setTab(v);
          setPage(0);
          setState('');
        }}
        options={[
          { value: 'clubs', label: 'Câu lạc bộ' },
          { value: 'tournaments', label: 'Giải đấu' },
        ]}
      />
      <FormField
        label="Tìm theo tên"
        value={keyword}
        onChangeText={(v) => {
          setKeyword(v);
          setPage(0);
        }}
      />
      <SegmentedControl
        value={sport}
        onChange={(v) => {
          setSport(v);
          setPage(0);
        }}
        options={[{ value: '', label: 'Mọi môn' }, ...sportOptions]}
      />
      <SegmentedControl
        value={state}
        onChange={(v) => {
          setState(v);
          setPage(0);
        }}
        options={
          tab === 'clubs'
            ? [
                { value: '', label: 'Tất cả' },
                { value: 'ACTIVE', label: 'Hoạt động' },
                { value: 'DISBANDED', label: 'Đã giải tán' },
              ]
            : [
                { value: '', label: 'Tất cả' },
                { value: 'PUBLISHED', label: 'Đã công bố' },
                { value: 'REGISTRATION_OPEN', label: 'Mở đăng ký' },
                { value: 'REGISTRATION_CLOSED', label: 'Đóng đăng ký' },
                { value: 'IN_PROGRESS', label: 'Đang thi đấu' },
                { value: 'COMPLETED', label: 'Hoàn tất' },
                { value: 'CANCELLED', label: 'Đã hủy' },
              ]
        }
      />
      <RemoteState remote={list}>
        {!list.data?.items.length ? <EmptyState title="Không có kết quả" /> : null}
        {list.data?.type === 'clubs'
          ? list.data.items.map((c) => (
              <Card key={c.clubId}>
                <Title>{c.name}</Title>
                <Copy>
                  {c.sportType} · {c.city} · {c.memberCount} thành viên
                </Copy>
                <Copy>
                  {c.disbanded ? 'Đã giải tán' : 'Hoạt động'} ·{' '}
                  {c.privacy === 'PUBLIC' ? 'Công khai' : 'Riêng tư'}
                </Copy>
                <Copy>
                  Chủ CLB: {name(c.ownerId)} · ELO: {c.eloRating ?? '—'}
                </Copy>
                <PrimaryButton
                  label="Thành viên"
                  variant="secondary"
                  onPress={() => {
                    setClub(c);
                    setMemberPage(0);
                  }}
                />
              </Card>
            ))
          : null}
        {list.data?.type === 'tournaments'
          ? list.data.items.map((t) => (
              <Card key={t.tournamentId}>
                <Title>{t.name}</Title>
                <Copy>
                  {t.sportType} · {t.status} · {t.format}
                </Copy>
                <Copy>
                  {t.currentParticipants}/{t.maxParticipants ?? '—'} đăng ký · Phí{' '}
                  {formatCurrency(t.entryFee ?? 0)}
                </Copy>
                <Copy>
                  {t.startDate} — {t.endDate}
                </Copy>
                <Copy>
                  Đơn vị tổ chức: {name(t.organizerId)} · Giải thưởng:{' '}
                  {formatCurrency(t.prizePool ?? 0)}
                </Copy>
              </Card>
            ))
          : null}
        <Pager
          page={page}
          total={list.data?.total ?? 0}
          onChange={setPage}
          loading={list.loading}
        />
      </RemoteState>
      <ModalPanel
        title={`Thành viên ${club?.name || ''}`}
        visible={!!club}
        onClose={() => setClub(null)}
      >
        <RemoteState remote={members}>
          {members.data?.items.map((m) => (
            <Card key={m.membershipId}>
              <Copy>
                {name(m.userId)} · {m.role}
              </Copy>
              <Copy>Tham gia {m.joinedAt || '—'}</Copy>
            </Card>
          ))}
          {!members.data?.items.length ? <EmptyState title="Chưa có thành viên" /> : null}
          <Pager
            page={memberPage}
            total={members.data?.total ?? 0}
            onChange={setMemberPage}
            loading={members.loading}
          />
        </RemoteState>
      </ModalPanel>
    </Screen>
  );
}

export function BroadcastsScreen() {
  const router = useRouter();
  const { operations } = useApplication();
  const { run, busy } = useAction();
  const api = operations.workspace;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<BroadcastAudience>('ALL');
  const [page, setPage] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const key = useRef(randomUUID());
  const audienceCount = useRemote(useCallback(() => api.countAudience(audience), [api, audience]));
  const list = useRemote(useCallback(() => api.broadcasts(page, 20), [api, page]));
  const { data, reload } = list;
  useEffect(() => {
    if (!data?.items.some((b) => b.status === 'SENDING')) return;
    const timer = setInterval(() => void reload(), 4000);
    return () => clearInterval(timer);
  }, [data, reload]);
  const valid =
    title.trim().length > 0 &&
    title.trim().length <= 150 &&
    content.trim().length > 0 &&
    content.trim().length <= 2000;
  return (
    <Screen>
      <PageHeader title="Gửi thông báo hệ thống" onBack={() => router.back()} />
      <Card>
        <Title>Soạn thông báo</Title>
        <SegmentedControl
          value={audience}
          onChange={(v) => setAudience(v as BroadcastAudience)}
          options={[
            { value: 'ALL', label: 'Tất cả' },
            { value: 'PLAYER', label: 'Người chơi' },
            { value: 'VENUE_OWNER', label: 'Chủ sân' },
          ]}
        />
        <RemoteState remote={audienceCount}>
          <Copy>{audienceCount.data ?? 0} tài khoản đang hoạt động sẽ nhận</Copy>
        </RemoteState>
        <FormField label="Tiêu đề" value={title} onChangeText={setTitle} maxLength={150} />
        <FormField
          label="Nội dung"
          value={content}
          onChangeText={setContent}
          multiline
          maxLength={2000}
        />
        <PrimaryButton
          label="Xem trước và gửi"
          disabled={!valid || busy || audienceCount.loading || !!audienceCount.error}
          onPress={() => setConfirming(true)}
        />
      </Card>
      <ModalPanel
        title="Xác nhận gửi thông báo"
        visible={confirming}
        onClose={() => {
          if (!busy) setConfirming(false);
        }}
      >
        <Title>{title}</Title>
        <Copy>{content}</Copy>
        <Copy>
          Gửi tới {audienceCount.data ?? 0} tài khoản (
          {audience === 'ALL' ? 'tất cả' : audience === 'PLAYER' ? 'người chơi' : 'chủ sân'}).
        </Copy>
        <PrimaryButton
          label="Gửi thông báo"
          loading={busy}
          onPress={() =>
            void run(async () => {
              await operations.sendBroadcast({ title, content, audience }, key.current);
              key.current = randomUUID();
              setTitle('');
              setContent('');
              setConfirming(false);
              setPage(0);
              await list.reload();
            }, 'Đã nhận yêu cầu gửi thông báo.')
          }
        />
      </ModalPanel>
      <Title>Lịch sử gửi</Title>
      <PrimaryButton label="Cập nhật" variant="ghost" onPress={() => void list.reload()} />
      <RemoteState remote={list}>
        {!data?.items.length ? (
          <EmptyState title="Chưa gửi thông báo" />
        ) : (
          data.items.map((b) => (
            <Card key={b.broadcastId}>
              <Title>{b.title}</Title>
              <Copy>{b.content}</Copy>
              <Copy>
                {b.status} · Đã phát {b.deliveredCount} ·{' '}
                {new Date(b.createdAt).toLocaleString('vi-VN')}
              </Copy>
              {b.failureReason ? <Copy>{b.failureReason}</Copy> : null}
            </Card>
          ))
        )}
        <Pager page={page} total={data?.total ?? 0} loading={list.loading} onChange={setPage} />
      </RemoteState>
    </Screen>
  );
}

export function AssistantKnowledgeScreen() {
  const router = useRouter();
  const { operations } = useApplication();
  const api = operations.workspace;
  const { run, busy } = useAction();
  const [tab, setTab] = useState('OPEN');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<KnowledgeGap | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [notice, setNotice] = useState('');
  const list = useRemote(
    useCallback(
      async () =>
        tab === 'FAQ'
          ? { type: 'FAQ' as const, items: await api.getFaqs(), total: 0 }
          : { type: 'GAPS' as const, ...(await api.getGaps(tab as KnowledgeGapStatus, page, 20)) },
      [api, page, tab],
    ),
  );
  return (
    <Screen>
      <PageHeader
        title="Tri thức GOAT AI"
        subtitle="Bổ sung câu trả lời trợ lý còn thiếu"
        onBack={() => router.back()}
      />
      <SegmentedControl
        value={tab}
        onChange={(v) => {
          setTab(v);
          setPage(0);
        }}
        options={[
          { value: 'OPEN', label: 'Chờ trả lời' },
          { value: 'FAQ', label: 'Đã trả lời' },
          { value: 'DISMISSED', label: 'Bỏ qua' },
        ]}
      />
      {notice ? (
        <Card>
          <Copy>{notice}</Copy>
        </Card>
      ) : null}
      <RemoteState remote={list}>
        {!list.data?.items.length ? <EmptyState title="Không có câu hỏi" /> : null}
        {list.data?.type === 'GAPS'
          ? list.data.items.map((g) => (
              <Card key={g.gapId}>
                <Title>{g.question}</Title>
                <Copy>
                  {g.count} lượt hỏi · {g.lastAskedAt}
                </Copy>
                {g.samples
                  .filter((s) => s !== g.question)
                  .map((s, i) => (
                    <Copy key={i}>{s}</Copy>
                  ))}
                {g.badAnswers?.map((a, i) => (
                  <Copy key={i}>Phản hồi chưa hữu ích: {a}</Copy>
                ))}
                {g.draftBasis ? (
                  <StatusBadge
                    label={
                      g.draftBasis === 'MODEL'
                        ? 'Nháp từ hiểu biết AI, chưa có nguồn'
                        : g.draftBasis === 'EXTERNAL'
                          ? 'Nháp từ Wikipedia, cần duyệt'
                          : g.draftBasis === 'SYSTEM'
                            ? 'Tài liệu GOAT Sports'
                            : 'Chưa thể soạn'
                    }
                    tone={g.draftBasis === 'MODEL' ? 'warning' : 'neutral'}
                  />
                ) : null}
                {g.draftNote ? <Copy>{g.draftNote}</Copy> : null}
                {g.draftAnswer ? <Copy>{g.draftAnswer}</Copy> : null}
                {g.draftSources?.map((s, i) => (
                  <Copy key={i}>Nguồn: {s}</Copy>
                ))}
                <Rows>
                  <PrimaryButton
                    label="Trả lời / duyệt nháp"
                    disabled={busy}
                    onPress={() => {
                      setSelected(g);
                      setQuestion(g.question);
                      setAnswer(g.draftAnswer ?? '');
                    }}
                  />
                  <PrimaryButton
                    label="Soạn lại nháp"
                    variant="secondary"
                    disabled={busy}
                    onPress={() =>
                      void run(async () => {
                        const drafted = await api.draftGap(g.gapId);
                        setNotice(
                          drafted.autoLearned
                            ? 'Trợ lý đã tự học từ tài liệu hệ thống.'
                            : 'Đã cập nhật nháp; kiểm tra trước khi duyệt.',
                        );
                        await list.reload();
                      })
                    }
                  />
                </Rows>
                {g.status === 'OPEN' ? (
                  <ConfirmAction
                    label="Bỏ qua câu hỏi"
                    description="Bỏ câu hỏi khỏi hàng chờ; có thể trả lời lại ở tab Bỏ qua."
                    action={async () => {
                      await api.dismissGap(g.gapId);
                      await list.reload();
                    }}
                  />
                ) : null}
              </Card>
            ))
          : null}
        {list.data?.type === 'FAQ'
          ? list.data.items.map((f) => (
              <Card key={f.documentId}>
                <Title>{f.question}</Title>
                {f.autoLearned ? <StatusBadge label="Trợ lý tự học" tone="info" /> : null}
                <Copy>{f.answer}</Copy>
                <Copy>
                  {f.askedCount} lượt hỏi · {f.updatedAt}
                </Copy>
                <ConfirmAction
                  label="Gỡ câu trả lời"
                  danger
                  description="Trợ lý ngừng dùng câu trả lời này; câu hỏi trở lại hàng chờ để bổ sung."
                  action={async () => {
                    await api.deleteFaq(f.documentId);
                    await list.reload();
                  }}
                />
              </Card>
            ))
          : null}
        {list.data?.type === 'GAPS' ? (
          <Pager page={page} total={list.data.total} onChange={setPage} loading={list.loading} />
        ) : null}
      </RemoteState>
      <ModalPanel
        title="Bổ sung kiến thức"
        visible={!!selected}
        onClose={() => {
          if (!busy) setSelected(null);
        }}
      >
        <FormField
          label="Câu hỏi"
          value={question}
          onChangeText={setQuestion}
          multiline
          maxLength={500}
        />
        <FormField
          label="Câu trả lời"
          value={answer}
          onChangeText={setAnswer}
          multiline
          maxLength={4000}
        />
        <PrimaryButton
          label="Lưu câu trả lời"
          disabled={question.trim().length < 3 || answer.trim().length < 10}
          loading={busy}
          onPress={() =>
            void run(async () => {
              if (!selected) return;
              const r = await operations.answerGap(selected.gapId, question, answer);
              setNotice(
                r.answerable
                  ? 'Đã bổ sung và kiểm tra: trợ lý tìm được câu trả lời.'
                  : 'Đã lưu nhưng trợ lý chưa tìm lại được; hãy diễn đạt câu hỏi gần cách người dùng hỏi.',
              );
              setSelected(null);
              await list.reload();
            })
          }
        />
      </ModalPanel>
    </Screen>
  );
}
