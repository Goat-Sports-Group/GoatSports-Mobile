import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { getErrorMessage, type AccountAppeal, type AccountAppealStatus } from '@/application';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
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
import { Copy, Title, useAction } from '../../components/feature-ui';
import { ConfirmAction, Pager, RemoteState, useRemote } from '../../components/remote-data';
import { ModalPanel } from '../../components/modal-panel';
import { useUserNames } from '../../components/user-directory';
import { formatDate } from '../../utils/formatters';

const statusLabel: Record<AccountAppealStatus, string> = {
  NEW: 'Chưa đọc',
  READ: 'Đã đọc',
  RESOLVED: 'Đã xử lý',
};

export function AccountAppealsScreen() {
  const router = useRouter();
  const { platform, users } = useApplication();
  const { showToast } = useToast();
  const { busy, run } = useAction();
  const [tab, setTab] = useState<'NEW' | 'ALL' | 'RESOLVED'>('NEW');
  const [page, setPage] = useState(0);
  const [unread, setUnread] = useState<number | null>(null);
  const [selected, setSelected] = useState<AccountAppeal | null>(null);
  const [opening, setOpening] = useState(false);
  const [openError, setOpenError] = useState('');
  const [reply, setReply] = useState('');
  const [resolve, setResolve] = useState('yes');
  const version = useRef(0);
  const name = useUserNames([selected?.repliedBy]);
  const refreshUnread = useCallback(async () => {
    setUnread(await platform.workspace.unreadAccountAppeals().catch(() => null));
  }, [platform]);
  const remote = useRemote(
    useCallback(
      () => platform.workspace.accountAppeals(tab === 'ALL' ? null : tab, page),
      [platform, tab, page],
    ),
  );
  const { reload } = remote;
  useEffect(() => {
    if (remote.data && page > 0 && page >= remote.data.meta.pages)
      setPage(Math.max(0, remote.data.meta.pages - 1));
  }, [remote.data, page]);
  useFocusEffect(
    useCallback(() => {
      void refreshUnread();
      void reload();
    }, [refreshUnread, reload]),
  );
  const open = async (item: AccountAppeal) => {
    const request = ++version.current;
    setSelected(item);
    setReply('');
    setResolve('yes');
    setOpening(true);
    setOpenError('');
    try {
      const opened = await platform.workspace.openAccountAppeal(item.appealId);
      if (request !== version.current) return;
      setSelected(opened);
      await Promise.all([refreshUnread(), reload()]);
    } catch (e) {
      if (request === version.current) setOpenError(getErrorMessage(e));
    } finally {
      if (request === version.current) setOpening(false);
    }
  };
  const updated = async (item: AccountAppeal) => {
    setSelected((previous) =>
      previous ? { ...item, accountStatus: previous.accountStatus } : null,
    );
    await Promise.all([refreshUnread(), reload()]);
  };
  return (
    <Screen>
      <PageHeader
        title="Hộp thư khiếu nại"
        subtitle="Tài khoản bị khóa · phản hồi qua email"
        onBack={() => router.back()}
      />
      <SegmentedControl
        value={tab}
        onChange={(value) => {
          setTab(value);
          setPage(0);
        }}
        options={[
          { value: 'NEW', label: `Chưa đọc${unread ? ` (${unread > 99 ? '99+' : unread})` : ''}` },
          { value: 'ALL', label: 'Tất cả' },
          { value: 'RESOLVED', label: 'Đã xử lý' },
        ]}
      />
      <PrimaryButton
        label="Tải lại hộp thư"
        variant="secondary"
        disabled={remote.loading}
        onPress={() => {
          void reload();
          void refreshUnread();
        }}
      />
      <RemoteState remote={remote}>
        {!remote.data?.result.length ? (
          <EmptyState title="Không có thư trong mục này" />
        ) : (
          remote.data.result.map((item) => (
            <Card key={item.appealId}>
              <StatusBadge
                label={statusLabel[item.status]}
                tone={
                  item.status === 'NEW'
                    ? 'info'
                    : item.status === 'RESOLVED'
                      ? 'success'
                      : 'neutral'
                }
              />
              <Title>{item.subject}</Title>
              <Copy>
                {item.fullName || item.email} · {formatDate(item.createdAt)}
              </Copy>
              <Copy>
                {item.message.length > 120 ? `${item.message.slice(0, 120)}…` : item.message}
              </Copy>
              <PrimaryButton label="Đọc thư" variant="secondary" onPress={() => void open(item)} />
            </Card>
          ))
        )}
        <Pager
          page={page}
          total={remote.data?.meta.total ?? 0}
          onChange={setPage}
          loading={remote.loading}
        />
      </RemoteState>
      <ModalPanel
        visible={!!selected}
        title={selected?.subject || 'Đọc thư'}
        subtitle={selected?.email}
        onClose={() => {
          if (!busy) {
            version.current++;
            setSelected(null);
          }
        }}
      >
        {selected ? (
          opening ? (
            <LoadingState label="Đang mở thư..." />
          ) : openError ? (
            <>
              <Copy>{openError}</Copy>
              <PrimaryButton label="Thử mở lại" onPress={() => void open(selected)} />
            </>
          ) : (
            <>
              <Copy>
                {selected.fullName || selected.email} · {formatDate(selected.createdAt)}
              </Copy>
              <StatusBadge label={statusLabel[selected.status]} />
              <Copy>{selected.message}</Copy>
              <Copy>
                {selected.accountStatus === 'BLOCKED'
                  ? 'Tài khoản đang bị khóa'
                  : selected.accountStatus === 'ACTIVE'
                    ? 'Tài khoản đang hoạt động'
                    : 'Chưa có trạng thái tài khoản'}
              </Copy>
              {selected.reply ? (
                <Card>
                  <Title>Phản hồi đã gửi</Title>
                  <Copy>{selected.reply}</Copy>
                  <Copy>
                    {formatDate(selected.repliedAt ?? undefined)}
                    {selected.repliedBy ? ` · ${name(selected.repliedBy)}` : ''}
                  </Copy>
                </Card>
              ) : null}
              {selected.accountStatus === 'BLOCKED' ? (
                <ConfirmAction
                  label="Mở khóa tài khoản"
                  description={`${selected.fullName || selected.email} có thể đăng nhập lại ngay. Gửi phản hồi để họ biết kết quả.`}
                  disabled={busy}
                  action={async () => {
                    await users.changeStatus(selected.userId, 'ACTIVE');
                    setSelected({ ...selected, accountStatus: 'ACTIVE' });
                    setReply((text) =>
                      text.trim()
                        ? text
                        : 'Chào bạn, tài khoản của bạn đã được mở khóa. Bạn có thể đăng nhập lại ngay.',
                    );
                    showToast(
                      'Đã mở khóa tài khoản. Gửi phản hồi để báo cho người dùng.',
                      'success',
                    );
                  }}
                />
              ) : null}
              {selected.status !== 'RESOLVED' ? (
                <PrimaryButton
                  label="Đánh dấu đã xử lý"
                  variant="secondary"
                  disabled={busy}
                  onPress={() =>
                    void run(async () =>
                      updated(
                        await platform.workspace.changeAccountAppealStatus(
                          selected.appealId,
                          'RESOLVED',
                        ),
                      ),
                    )
                  }
                />
              ) : null}
              <FormField
                label={`Trả lời ${selected.email}`}
                value={reply}
                onChangeText={setReply}
                multiline
                maxLength={4000}
                editable={!busy}
              />
              <Copy>{reply.trim().length}/4000 ký tự</Copy>
              <SegmentedControl
                value={resolve}
                onChange={setResolve}
                options={[
                  { value: 'yes', label: 'Gửi và xử lý' },
                  { value: 'no', label: 'Chỉ gửi phản hồi' },
                ]}
              />
              <PrimaryButton
                label="Gửi phản hồi"
                loading={busy}
                disabled={!reply.trim()}
                onPress={() =>
                  void run(async () => {
                    await updated(
                      await platform.replyAccountAppeal(
                        selected.appealId,
                        reply,
                        resolve === 'yes',
                      ),
                    );
                    setReply('');
                  }, `Đã gửi phản hồi tới ${selected.email}.`)
                }
              />
            </>
          )
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
