import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import {
  isBackOfficeRole,
  isVenueOwner,
  type ChatMessage,
  type ChatPresence,
  type ChatRoom,
  type PlayerSummary,
} from '@/application';
import {
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
} from '../../components/ui';
import { Copy, useFeatureStyles, Title, useAction } from '../../components/feature-ui';
import { chatPresenceLabel } from '../../utils/chat-presence-view';
import {
  ChatComposer,
  ChatDateDivider,
  ChatIconButton,
  ChatMessageItem,
  ChatScaffold,
} from '../../components/chat-ui';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { ModalPanel } from '../../components/modal-panel';
import { ChatSubjectCard } from '../../components/chat-subject-card';
import { useApplication, useSession } from '../../providers/application-provider';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../../theme/theme';

export function LiveChatRoomScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { community, social } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<NonNullable<ChatMessage['attachments']>>([]);
  const [loading, setLoading] = useState(true);
  const [hasOlder, setHasOlder] = useState(false);
  const [hasNewer, setHasNewer] = useState(false);
  const [unread, setUnread] = useState<string | null>(null);
  const [typing, setTyping] = useState<string[]>([]);
  const [presence, setPresence] = useState<Record<string, ChatPresence>>({});
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<'clear' | 'block' | null>(null);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [showJump, setShowJump] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const nearBottom = useRef(true);
  const pendingScroll = useRef<'initial' | 'bottom' | null>('initial');
  const unreadOffset = useRef<number | null>(null);
  const composerLock = useRef(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestId = useRef<string | null>(null);
  const hasNewerRef = useRef(false);
  const roomRef = useRef<ChatRoom | null>(null);
  const [typingExpires] = useState(() => new Map<string, ReturnType<typeof setTimeout>>());
  const merge = useCallback(
    (messages: ChatMessage[]) =>
      setItems((v) => {
        const result = [...v];
        for (const m of messages) {
          const index = result.findIndex(
            (old) =>
              old.messageId === m.messageId ||
              (!!m.clientMessageId && old.clientMessageId === m.clientMessageId),
          );
          if (index < 0) result.push(m);
          else result[index] = m;
        }
        return result.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      }),
    [],
  );
  const markRead = useCallback(() => {
    if (user) void social.workspace.readRoom(user.userId, id).catch(() => undefined);
  }, [id, social, user]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    let initialized = false;
    hasNewerRef.current = false;
    setItems([]);
    setRoom(null);
    setLoading(true);
    setFailed(false);
    setMenuOpen(false);
    setConfirmation(null);
    nearBottom.current = true;
    pendingScroll.current = 'initial';
    unreadOffset.current = null;
    setShowJump(false);
    setTyping([]);
    setPresence({});
    setText('');
    setAttachments([]);
    requestId.current = null;
    const presenceRevisions = new Map<string, number>();
    let presenceRequest = 0;
    const loadPresence = async (details: ChatRoom) => {
      const request = ++presenceRequest;
      const ids = (details.participants ?? [])
        .filter((participant) => !participant.leftAt && participant.userId !== user.userId)
        .map((participant) => participant.userId);
      const revisions = new Map(presenceRevisions);
      try {
        const statuses = await community.getPresence(ids);
        if (active) setNow(Date.now());
        if (active && request === presenceRequest)
          setPresence((current) => {
            const next = { ...current };
            for (const status of statuses)
              if (presenceRevisions.get(status.userId) === revisions.get(status.userId))
                next[status.userId] = status;
            return next;
          });
      } catch {
        /* Presence outages must not prevent reading or sending messages. */
      }
    };
    const load = async () => {
      try {
        const [details, window] = await Promise.all([
          community.getRoom(user.userId, id),
          community.unreadWindow(id),
        ]);
        if (!active) return;
        setRoom(details);
        roomRef.current = details;
        void loadPresence(details);
        setItems(window.messages.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
        setHasOlder(window.hasOlder);
        setHasNewer(window.hasNewer);
        hasNewerRef.current = window.hasNewer;
        setUnread(window.firstUnreadMessageId);
        initialized = true;
        if (!window.hasNewer) markRead();
      } catch (error) {
        if (active) setFailed(true);
        throw error;
      } finally {
        if (active) setLoading(false);
      }
    };
    void run(load);
    const refresh = async () => {
      if (!initialized) return;
      if (roomRef.current) void loadPresence(roomRef.current);
      const messages = await community.getMessages(user.userId, id);
      if (active && !hasNewerRef.current) {
        merge(messages);
        markRead();
      }
    };
    const unsubscribe = social.chat.watch(user.userId, id, (event) => {
      if (!active) return;
      if (event.connected) void run(refresh);
      if (event.message && initialized && !hasNewerRef.current) {
        merge([event.message]);
        markRead();
      }
      if (
        event.presence &&
        event.presence.userId !== user.userId &&
        roomRef.current?.participants?.some((p) => !p.leftAt && p.userId === event.presence?.userId)
      ) {
        const status = event.presence;
        setNow(Date.now());
        presenceRevisions.set(status.userId, (presenceRevisions.get(status.userId) ?? 0) + 1);
        setPresence((current) => ({
          ...current,
          [status.userId]: {
            ...status,
            lastSeenAt:
              status.lastSeenAt || (!status.online ? new Date().toISOString() : undefined),
          },
        }));
      }
      if (event.typing && event.typing.userId !== user.userId) {
        const t = event.typing;
        const timer = typingExpires.get(t.userId);
        if (timer) clearTimeout(timer);
        setTyping((v) =>
          t.isTyping
            ? Array.from(new Set([...v, t.userId]))
            : v.filter((value) => value !== t.userId),
        );
        if (t.isTyping)
          typingExpires.set(
            t.userId,
            setTimeout(() => {
              setTyping((v) => v.filter((value) => value !== t.userId));
              typingExpires.delete(t.userId);
            }, 4500),
          );
        else typingExpires.delete(t.userId);
      }
    });
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void run(refresh);
    });
    return () => {
      active = false;
      foreground.remove();
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingExpires.forEach(clearTimeout);
      typingExpires.clear();
      social.chat.typing(id, user.userId, false);
      unsubscribe();
    };
  }, [community, id, markRead, merge, reload, run, social, typingExpires, user]);
  const change = (value: string) => {
    setText(value);
    requestId.current = null;
    if (!user) return;
    social.chat.typing(id, user.userId, !!value.trim());
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => social.chat.typing(id, user.userId, false), 2500);
  };
  const latest = async () => {
    if (!user) return;
    const messages = await community.getMessages(user.userId, id);
    setItems(messages.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    setHasOlder(messages.length === 50);
    setHasNewer(false);
    hasNewerRef.current = false;
    setUnread(null);
    nearBottom.current = true;
    pendingScroll.current = 'bottom';
    setShowJump(false);
    markRead();
  };
  const peer = room?.participants?.find((p) => p.userId !== user?.userId);
  const blocked = !!room?.blockState;
  const title = room?.name || (room?.type === 'SUPPORT' ? 'Hỗ trợ GOAT Sports' : 'Cuộc trò chuyện');
  const subtitle = typing.length
    ? 'Đang nhập...'
    : room?.type === 'DIRECT' && peer
      ? chatPresenceLabel(presence[peer.userId], now)
      : Object.values(presence).some((status) => status.online)
        ? 'Đang hoạt động'
        : room?.type === 'BUSINESS'
          ? isVenueOwner(user?.role?.name)
            ? 'Trao đổi với khách hàng'
            : 'Trao đổi với chủ sân'
          : room?.type === 'SUPPORT'
            ? 'Hỗ trợ GOAT Sports'
            : room?.type === 'GROUP' || room?.type === 'CLUB'
              ? `${room.participants?.filter((p) => !p.leftAt).length ?? 0} thành viên`
              : 'Tin nhắn';
  const closeMenu = () => {
    setMenuOpen(false);
    setConfirmation(null);
  };
  const attach = (camera: boolean) => {
    if (composerLock.current || busy || !room || blocked || attachments.length >= 10) return;
    composerLock.current = true;
    setUploading(true);
    void run(async () => {
      try {
        const image = await social.attachImage('chat-messages', camera);
        if (image) {
          requestId.current = null;
          setAttachments((previous) => [...previous, image]);
        }
      } finally {
        composerLock.current = false;
        setUploading(false);
      }
    });
  };
  const send = () => {
    if (
      composerLock.current ||
      busy ||
      !user ||
      !room ||
      blocked ||
      (!text.trim() && !attachments.length)
    )
      return;
    composerLock.current = true;
    setSending(true);
    void run(async () => {
      try {
        requestId.current ??= randomUUID();
        const message = await community.sendMessage(user.userId, id, text.trim(), {
          clientMessageId: requestId.current,
          attachments,
        });
        if (hasNewerRef.current) await latest();
        else {
          nearBottom.current = true;
          pendingScroll.current = 'bottom';
          merge([message]);
        }
        setText('');
        setAttachments([]);
        requestId.current = null;
        social.chat.typing(id, user.userId, false);
      } finally {
        composerLock.current = false;
        setSending(false);
      }
    });
  };
  const toggleBlock = async () => {
    if (!user || !peer) return;
    if (blocked) {
      const blocks = await social.workspace.getBlocks(user.userId);
      const block = blocks.find((b) => b.blockedUserId === peer.userId);
      if (block) await social.workspace.unblock(user.userId, block.blockId);
    } else await social.workspace.block(user.userId, peer.userId, '');
    setRoom(await community.getRoom(user.userId, id));
    closeMenu();
  };
  const menuAction = (label: string, icon: AppIconName, onPress: () => void, danger = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
    >
      <AppIcon name={icon} color={danger ? colors.danger : colors.textMuted} size={22} />
      <Text style={[styles.menuLabel, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
  return (
    <>
      <ChatScaffold
        title={title}
        subtitle={subtitle}
        onBack={() => router.back()}
        action={
          <ChatIconButton
            label="Tùy chọn cuộc trò chuyện"
            icon="more"
            disabled={!room || loading}
            onPress={() => setMenuOpen(true)}
          />
        }
        footer={
          blocked ? (
            <View style={styles.blocked}>
              <Copy>
                {room?.blockState === 'BLOCKED_BY_ME'
                  ? 'Bạn đã chặn người này. Bỏ chặn để tiếp tục trò chuyện.'
                  : 'Bạn không thể gửi tin nhắn trong cuộc trò chuyện này.'}
              </Copy>
              {room?.blockState === 'BLOCKED_BY_ME' && peer ? (
                <PrimaryButton
                  label="Bỏ chặn"
                  variant="secondary"
                  loading={busy}
                  onPress={() => void run(toggleBlock)}
                />
              ) : null}
            </View>
          ) : (
            <ChatComposer
              value={text}
              onChangeText={change}
              onBlur={() => {
                if (user) social.chat.typing(id, user.userId, false);
              }}
              attachments={attachments}
              onRemoveAttachment={(index) => {
                requestId.current = null;
                setAttachments((previous) => previous.filter((_, i) => i !== index));
              }}
              onPickImage={() => attach(false)}
              onCaptureImage={() => attach(true)}
              onSend={send}
              disabled={busy || loading || !room}
              sending={sending}
              uploading={uploading}
              maxLength={
                isVenueOwner(user?.role?.name) || isBackOfficeRole(user?.role?.name) ? 4000 : 2000
              }
            />
          )
        }
      >
        <ScrollView
          ref={scroll}
          style={styles.timeline}
          contentContainerStyle={[styles.messages, !hasNewer && styles.bottomAligned]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={process.env.EXPO_OS === 'ios' ? 'interactive' : 'on-drag'}
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          scrollEventThrottle={32}
          onScroll={({ nativeEvent }) => {
            const close =
              nativeEvent.contentSize.height -
                nativeEvent.layoutMeasurement.height -
                nativeEvent.contentOffset.y <
              100;
            nearBottom.current = close;
            setShowJump(!close);
          }}
          onContentSizeChange={() => {
            if (loading || !items.length) return;
            if (pendingScroll.current === 'initial') {
              if (unread && unreadOffset.current === null) return;
              if (unread && unreadOffset.current !== null)
                scroll.current?.scrollTo({
                  y: Math.max(0, unreadOffset.current - 12),
                  animated: false,
                });
              else if (!hasNewerRef.current) scroll.current?.scrollToEnd({ animated: false });
              pendingScroll.current = null;
            } else if (
              pendingScroll.current === 'bottom' ||
              (nearBottom.current && !hasNewerRef.current)
            ) {
              scroll.current?.scrollToEnd({ animated: pendingScroll.current === 'bottom' });
              pendingScroll.current = null;
            }
          }}
        >
          {hasOlder ? (
            <PrimaryButton
              label="Tin nhắn trước"
              variant="ghost"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  if (!items[0]) return;
                  const more = await community.messageCursor(id, { before: items[0].messageId });
                  nearBottom.current = false;
                  merge(more);
                  setHasOlder(more.length === 50);
                })
              }
            />
          ) : null}
          {loading ? (
            <LoadingState label="Đang tải tin nhắn..." />
          ) : failed ? (
            <View style={styles.state}>
              <EmptyState
                title="Chưa tải được cuộc trò chuyện"
                description="Vui lòng thử lại."
                icon="chat"
              />
              <PrimaryButton
                label="Thử lại"
                variant="secondary"
                onPress={() => setReload((v) => v + 1)}
              />
            </View>
          ) : items.length ? (
            items.map((message, index) => {
              const previous = items[index - 1];
              const newDay =
                !previous ||
                new Date(previous.createdAt).toDateString() !==
                  new Date(message.createdAt).toDateString();
              return (
                <View
                  key={message.messageId}
                  onLayout={
                    message.messageId === unread
                      ? (event) => {
                          unreadOffset.current = event.nativeEvent.layout.y;
                          if (pendingScroll.current === 'initial') {
                            scroll.current?.scrollTo({
                              y: Math.max(0, unreadOffset.current - 12),
                              animated: false,
                            });
                            pendingScroll.current = null;
                          }
                        }
                      : undefined
                  }
                >
                  {newDay ? <ChatDateDivider date={message.createdAt} /> : null}
                  {message.messageId === unread ? <ChatDateDivider unread /> : null}
                  <ChatMessageItem
                    message={message}
                    mine={message.senderId === user?.userId}
                    showSender={
                      room?.type === 'GROUP' &&
                      message.senderId !== user?.userId &&
                      (newDay || previous?.senderId !== message.senderId)
                    }
                  />
                </View>
              );
            })
          ) : (
            <View style={styles.state}>
              <EmptyState
                title="Bắt đầu trò chuyện"
                description="Gửi lời chào hoặc chia sẻ một bức ảnh."
                icon="chat"
              />
            </View>
          )}
          {hasNewer ? (
            <PrimaryButton
              label="Tin nhắn tiếp"
              variant="ghost"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  const last = items[items.length - 1];
                  if (!last) return;
                  const more = await community.messageCursor(id, { after: last.messageId });
                  merge(more);
                  const next = more.length === 50;
                  setHasNewer(next);
                  hasNewerRef.current = next;
                  if (!next) markRead();
                })
              }
            />
          ) : null}
          {typing.length ? <Text style={styles.typing}>Đang nhập...</Text> : null}
        </ScrollView>
        {(showJump || hasNewer) && !loading ? (
          <View style={styles.jump}>
            <PrimaryButton
              label="Đến tin mới nhất"
              icon="chat"
              variant="secondary"
              loading={busy}
              onPress={() => {
                if (hasNewer) void run(latest);
                else {
                  nearBottom.current = true;
                  scroll.current?.scrollToEnd({ animated: true });
                }
              }}
            />
          </View>
        ) : null}
      </ChatScaffold>
      <ModalPanel
        visible={menuOpen}
        title={
          confirmation === 'clear'
            ? 'Xóa đoạn chat?'
            : confirmation === 'block'
              ? 'Chặn người này?'
              : 'Thông tin cuộc trò chuyện'
        }
        onClose={closeMenu}
      >
        {confirmation ? (
          <>
            <Copy>
              {confirmation === 'clear'
                ? 'Đoạn chat được xóa ở phía bạn. Người khác vẫn giữ tin nhắn của họ.'
                : 'Hai bạn sẽ không thể nhắn tin cho nhau cho đến khi bạn bỏ chặn.'}
            </Copy>
            <PrimaryButton
              label={confirmation === 'clear' ? 'Xóa đoạn chat' : 'Chặn người này'}
              variant="danger"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  if (confirmation === 'block') await toggleBlock();
                  else {
                    await community.clearRoom(id);
                    closeMenu();
                    router.back();
                  }
                })
              }
            />
            <PrimaryButton
              label="Hủy"
              variant="ghost"
              disabled={busy}
              onPress={() => setConfirmation(null)}
            />
          </>
        ) : (
          <>
            <Title>{title}</Title>
            {room?.subjectType ? <ChatSubjectCard room={room} /> : null}
            {room
              ? menuAction(
                  room.muted ? 'Bật thông báo' : 'Tắt thông báo',
                  room.muted ? 'muted' : 'notifications',
                  () =>
                    void run(async () => {
                      await community.muteRoom(id, !room.muted);
                      setRoom((previous) =>
                        previous ? { ...previous, muted: !previous.muted } : previous,
                      );
                    }),
                )
              : null}
            {room?.type === 'DIRECT' && peer && room.blockState !== 'BLOCKED_BY_THEM'
              ? menuAction(
                  blocked ? 'Bỏ chặn người này' : 'Chặn người này',
                  'shield',
                  () => (blocked ? void run(toggleBlock) : setConfirmation('block')),
                  !blocked,
                )
              : null}
            {menuAction('Xóa đoạn chat ở phía bạn', 'delete', () => setConfirmation('clear'), true)}
          </>
        )}
      </ModalPanel>
    </>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    timeline: { flex: 1 },
    messages: { flexGrow: 1, paddingVertical: 12 },
    bottomAligned: { justifyContent: 'flex-end' },
    state: { padding: 20, gap: 12 },
    typing: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 12,
      paddingHorizontal: 24,
      paddingVertical: 8,
    },
    blocked: {
      padding: 16,
      gap: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    menuRow: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 12,
    },
    menuLabel: { flex: 1, color: colors.text, fontFamily: fonts.semibold, fontSize: 14 },
    pressed: { opacity: 0.6 },
    jump: { position: 'absolute', bottom: 12, alignSelf: 'center' },
  });
export function CreateGroupChatScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { community, social } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [name, setName] = useState('');
  const [q, setQ] = useState('');
  const [players, setPlayers] = useState<PlayerSummary[]>([]);
  const [selected, setSelected] = useState<PlayerSummary[]>([]);
  return (
    <Screen>
      <PageHeader title="Tạo nhóm chat" onBack={() => router.back()} />
      <FormField label="Tên nhóm" value={name} onChangeText={setName} />
      <FormField label="Tìm thành viên" value={q} onChangeText={setQ} />
      <PrimaryButton
        label="Tìm người chơi"
        loading={busy}
        disabled={q.trim().length < 2}
        onPress={() =>
          void run(async () => {
            if (user) setPlayers(await community.searchPlayers(q, user.userId));
          })
        }
      />
      {players.map((p) => (
        <Card key={p.userId} style={featureStyles.card}>
          <Copy>{p.fullName || p.username}</Copy>
          <PrimaryButton
            label={selected.some((s) => s.userId === p.userId) ? 'Bỏ chọn' : 'Thêm vào nhóm'}
            variant="secondary"
            onPress={() =>
              setSelected((v) =>
                v.some((s) => s.userId === p.userId)
                  ? v.filter((s) => s.userId !== p.userId)
                  : [...v, p],
              )
            }
          />
        </Card>
      ))}
      <Title>Đã chọn {selected.length} người</Title>
      {selected.map((p) => (
        <Copy key={p.userId}>{p.fullName || p.username}</Copy>
      ))}
      <PrimaryButton
        label="Tạo nhóm"
        disabled={!name.trim() || selected.length < 2}
        loading={busy}
        onPress={() =>
          void run(async () => {
            if (!user) return;
            const room = await social.workspace.group(user.userId, name.trim(), selected);
            router.replace({
              pathname: '/player/chat/[id]',
              params: { id: room.roomId },
            });
          })
        }
      />
    </Screen>
  );
}
