import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { getErrorMessage } from '@/application';
import {
  latestModerationDecisionIds,
  moderationDecisionTitle,
  type ModerationDecision,
} from '@/application/content-moderation';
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
import { Copy, Title } from '../../components/feature-ui';
import { ModalPanel } from '../../components/modal-panel';
import { useApplication, useSession } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { formatDate } from '../../utils/formatters';

export function ContentModerationScreen() {
  const { social, notifications } = useApplication();
  const { user } = useSession();
  const { showToast } = useToast();
  const [items, setItems] = useState<ModerationDecision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [appealing, setAppealing] = useState<ModerationDecision | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [appealError, setAppealError] = useState('');
  const version = useRef(0),
    page = useRef(0),
    pending = useRef(false),
    sending = useRef(false);
  const userId = user?.userId;
  const load = useCallback(
    async (append = false) => {
      if (!userId || (append && pending.current)) return;
      const request = ++version.current;
      const nextPage = append ? page.current + 1 : 0;
      pending.current = true;
      setLoading(true);
      setError('');
      try {
        const result = await social.workspace.moderationDecisions(nextPage);
        if (request !== version.current) return;
        page.current = nextPage;
        setItems((old) => [
          ...new Map(
            (append ? [...old, ...result.items] : result.items).map((item) => [
              item.actionId,
              item,
            ]),
          ).values(),
        ]);
        setHasMore(nextPage + 1 < result.pages);
      } catch (e) {
        if (request === version.current) setError(getErrorMessage(e));
      } finally {
        if (request === version.current) {
          setLoading(false);
          pending.current = false;
        }
      }
    },
    [social, userId],
  );
  useFocusEffect(
    useCallback(() => {
      setItems([]);
      setAppealing(null);
      void load();
      const unsubscribe = notifications.subscribe((notification) => {
        if (notification.type === 'CONTENT_MODERATION') void load();
      });
      return () => {
        ++version.current;
        pending.current = false;
        unsubscribe();
      };
    }, [load, notifications]),
  );
  const latest = latestModerationDecisionIds(items);
  const validReason = reason.trim().length >= 10 && reason.trim().length <= 2000;
  const submit = async () => {
    if (!appealing?.appealable || appealing.appeal || !validReason || sending.current) return;
    sending.current = true;
    setSubmitting(true);
    setAppealError('');
    try {
      await social.appealDecision(appealing.actionId, reason);
      setAppealing(null);
      showToast('Đã gửi khiếu nại. Bạn sẽ nhận thông báo khi có kết quả.', 'success');
      await load();
    } catch (e) {
      setAppealError(getErrorMessage(e));
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  };
  return (
    <Screen contentStyle={{ gap: 12 }}>
      <PageHeader
        title="Kiểm duyệt nội dung"
        subtitle="Quyết định về nội dung và tài khoản của bạn"
        onBack={() => router.back()}
      />
      <PrimaryButton
        label="Tải lại quyết định"
        variant="secondary"
        disabled={loading}
        onPress={() => void load()}
      />
      {loading && !items.length ? <LoadingState /> : null}
      {error ? (
        <Card>
          <Copy>{error}</Copy>
          <PrimaryButton label="Thử lại" onPress={() => void load()} />
        </Card>
      ) : null}
      {!loading && !error && !items.length ? (
        <EmptyState
          title="Chưa có quyết định kiểm duyệt"
          description="Nội dung và tài khoản của bạn chưa có quyết định kiểm duyệt nào."
        />
      ) : null}
      {items.map((decision) => (
        <Card key={decision.actionId} style={{ gap: 10 }}>
          <Title>{moderationDecisionTitle(decision)}</Title>
          <Copy>
            {formatDate(decision.actionAt)} · {decision.reason}
          </Copy>
          {decision.contentSnippet ? <Copy>{decision.contentSnippet}</Copy> : null}
          {latest.has(decision.actionId) && decision.contentStatus ? (
            <Copy>
              Hiện tại:{' '}
              {(
                { PUBLISHED: 'đang hiển thị', HIDDEN: 'đang bị ẩn', REMOVED: 'đã bị gỡ' } as Record<
                  string,
                  string
                >
              )[decision.contentStatus] ?? decision.contentStatus}
            </Copy>
          ) : null}
          {decision.appeal ? (
            <>
              <StatusBadge
                label={
                  {
                    PENDING: 'Khiếu nại đang chờ xét',
                    APPROVED: 'Khiếu nại được chấp nhận',
                    REJECTED: 'Khiếu nại không được chấp nhận',
                  }[decision.appeal.status]
                }
              />
              <Copy>{decision.appeal.reason}</Copy>
              {decision.appeal.reviewedAt ? (
                <Copy>Xét ngày {formatDate(decision.appeal.reviewedAt)}</Copy>
              ) : null}
            </>
          ) : decision.appealable ? (
            <PrimaryButton
              label="Gửi khiếu nại"
              variant="secondary"
              onPress={() => {
                setAppealing(decision);
                setReason('');
                setAppealError('');
              }}
            />
          ) : decision.actionType !== 'RESTORE_CONTENT' ? (
            <Copy>Quyết định này đã được thay bằng quyết định mới hơn.</Copy>
          ) : null}
        </Card>
      ))}
      {hasMore ? (
        <PrimaryButton
          label={loading ? 'Đang tải…' : 'Xem thêm quyết định'}
          disabled={loading}
          onPress={() => void load(true)}
        />
      ) : null}
      <ModalPanel
        visible={!!appealing}
        title="Khiếu nại quyết định"
        onClose={() => setAppealing(null)}
        closeDisabled={submitting}
      >
        {appealing ? (
          <>
            <Copy>
              {moderationDecisionTitle(appealing)} · {appealing.reason}
            </Copy>
            <FormField
              label="Lý do khiếu nại"
              value={reason}
              onChangeText={setReason}
              multiline
              helper={`${reason.trim().length}/2.000 ký tự · tối thiểu 10 ký tự`}
            />
            {appealError ? <Copy>{appealError}</Copy> : null}
            <PrimaryButton
              label={submitting ? 'Đang gửi…' : 'Xác nhận gửi khiếu nại'}
              disabled={!validReason || submitting}
              onPress={() => void submit()}
            />
          </>
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
