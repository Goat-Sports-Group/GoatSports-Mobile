import { router, useFocusEffect } from 'expo-router';
import { getErrorMessage, type ChatRoom } from '@/application';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Avatar,
  EmptyState,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { AppIcon } from '../../components/app-icon';
import { ChatIconButton } from '../../components/chat-ui';
import { useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../../theme/theme';
import {
  CommunityAction,
  CommunityActions,
  CommunityNavigation,
  CommunityTabs,
} from '../../components/community-navigation';
import { ModalPanel } from '../../components/modal-panel';

function roomTime(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

export function ChatListScreen({
  onBack,
  onRoom,
  mode = 'player',
}: {
  onBack: () => void;
  onRoom: (id: string) => void;
  mode?: 'player' | 'owner' | 'admin';
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { community } = useApplication();
  const { user } = useSession();
  const { showToast } = useToast();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [moreFilters, setMoreFilters] = useState(false);
  const { run, busy } = useAction();
  const roomName = (room: ChatRoom) =>
    room.name ||
    room.participants?.find((p) => p.userId !== user?.userId)?.userName ||
    'Cuộc trò chuyện';
  const load = useCallback(
    async (target = 0, append = false, active: () => boolean = () => true) => {
      if (!user) return;
      try {
        const result = await community.getRooms(user.userId, {
          page: target,
          types: mode === 'owner' ? ['BUSINESS', 'SUPPORT'] : undefined,
          supportInbox: mode === 'admin',
          oneIndexed: mode !== 'player',
        });
        if (!active()) return;
        setRooms((previous) =>
          append
            ? [
                ...previous,
                ...result.filter((r) => !previous.some((old) => old.roomId === r.roomId)),
              ]
            : result,
        );
        setPage(target);
        setMore(result.length === 30);
        setFailed(false);
      } catch (error) {
        if (active()) {
          setFailed(true);
          showToast(getErrorMessage(error), 'error');
        }
      } finally {
        if (active()) setLoading(false);
      }
    },
    [community, mode, showToast, user],
  );
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void load(0, false, () => active);
      return () => {
        active = false;
      };
    }, [load]),
  );
  const refresh = () => {
    if (refreshing || busy) return;
    setRefreshing(true);
    void load().finally(() => setRefreshing(false));
  };
  const visible = rooms.filter(
    (room) =>
      (!query.trim() ||
        `${roomName(room)} ${room.lastMessage ?? ''}`
          .toLocaleLowerCase('vi-VN')
          .includes(query.trim().toLocaleLowerCase('vi-VN'))) &&
      (filter === 'ALL' ||
        (filter === 'UNREAD'
          ? room.unreadCount > 0
          : filter === 'AWAITING'
            ? room.awaitingReply
            : filter === 'GROUP'
              ? room.type === 'GROUP' || room.type === 'CLUB'
              : room.type === filter)),
  );
  const open = (room: ChatRoom) =>
    void run(async () => {
      if (mode === 'admin' && user) {
        const ownerId = room.participants?.find((p) => p.role === 'OWNER')?.userId;
        if (ownerId) {
          onRoom((await community.supportRoom(user.userId, ownerId)).roomId);
          return;
        }
      }
      onRoom(room.roomId);
    });
  return (
    <Screen scroll={false} contentStyle={styles.screen}>
      <View style={styles.tools}>
        <PageHeader
          title={mode === 'admin' ? 'Hộp thư hỗ trợ' : 'Tin nhắn'}
          onBack={onBack}
          action={
            mode === 'player' ? (
              <ChatIconButton
                label="Tạo nhóm chat"
                icon="edit"
                onPress={() => router.push('/player/chat/create-group')}
              />
            ) : (
              <ChatIconButton
                label="Tải lại"
                icon="refresh"
                loading={refreshing}
                disabled={busy}
                onPress={refresh}
              />
            )
          }
        />
        {mode === 'player' ? <CommunityNavigation active="chat" /> : null}
        <View style={styles.search}>
          <AppIcon name="search" color={colors.textMuted} size={21} />
          <TextInput
            accessibilityLabel="Tìm cuộc trò chuyện"
            placeholder="Tìm cuộc trò chuyện..."
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query ? (
            <ChatIconButton label="Xóa tìm kiếm" icon="close" onPress={() => setQuery('')} />
          ) : null}
        </View>
        {mode === 'player' ? (
          <>
            <CommunityTabs
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'ALL', label: 'Tất cả' },
                {
                  value: 'UNREAD',
                  label: 'Chưa đọc',
                  count: rooms.filter((r) => r.unreadCount > 0).length,
                },
                { value: 'GROUP', label: 'Nhóm & CLB' },
              ]}
            />
            <CommunityActions>
              <CommunityAction
                label="Nhắn bạn bè"
                icon="chat"
                primary
                onPress={() => router.navigate('/player/friends')}
              />
              <CommunityAction
                label="Bộ lọc khác"
                icon="filter"
                onPress={() => setMoreFilters(true)}
              />
            </CommunityActions>
            {['DIRECT', 'BUSINESS', 'SUPPORT'].includes(filter) ? (
              <Text style={styles.meta}>
                Đang xem:{' '}
                {filter === 'DIRECT'
                  ? 'Tin nhắn cá nhân'
                  : filter === 'BUSINESS'
                    ? 'Sân & dịch vụ'
                    : 'Hỗ trợ'}
              </Text>
            ) : null}
          </>
        ) : (
          <SegmentedControl
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'ALL', label: 'Tất cả' },
              { value: 'UNREAD', label: 'Chưa đọc' },
              ...(mode === 'admin'
                ? [{ value: 'AWAITING', label: 'Chờ trả lời' }]
                : [
                    { value: 'BUSINESS', label: 'Khách hàng' },
                    { value: 'SUPPORT', label: 'Hỗ trợ' },
                  ]),
            ]}
          />
        )}
      </View>
      <FlatList
        data={loading ? [] : visible}
        keyExtractor={(room) => room.roomId}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Math.max(insets.bottom, mode === 'player' ? 104 : 16) },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          mode === 'owner' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nhắn hỗ trợ GOAT Sports"
              disabled={busy}
              onPress={() =>
                void run(async () => {
                  if (user) onRoom((await community.supportRoom(user.userId)).roomId);
                })
              }
              style={styles.support}
            >
              <View style={styles.supportIcon}>
                <AppIcon name="chat" color={colors.primary} size={22} />
              </View>
              <View style={styles.copy}>
                <Text style={styles.name}>Hỗ trợ GOAT Sports</Text>
                <Text style={styles.meta}>Trao đổi với đội ngũ hỗ trợ</Text>
              </View>
              <AppIcon name="chevronRight" color={colors.textMuted} size={20} />
            </Pressable>
          ) : null
        }
        renderItem={({ item: room }) => {
          const unread = room.unreadCount > 0;
          const label =
            room.type === 'SUPPORT'
              ? 'Hỗ trợ'
              : room.type === 'BUSINESS'
                ? room.subjectType === 'TOURNAMENT'
                  ? 'Giải đấu'
                  : room.subjectType === 'BOOKING'
                    ? 'Vé đặt sân'
                    : 'Sân'
                : room.type === 'CLUB'
                  ? 'Câu lạc bộ'
                  : room.type === 'GROUP'
                    ? 'Nhóm'
                    : '';
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${roomName(room)}${unread ? `, ${room.unreadCount} tin chưa đọc` : ''}`}
              disabled={busy}
              onPress={() => open(room)}
              style={({ pressed }) => [
                styles.room,
                unread && styles.unreadRoom,
                pressed && styles.pressed,
              ]}
            >
              <Avatar name={roomName(room)} size={50} />
              <View style={styles.copy}>
                <View style={styles.roomTop}>
                  <Text style={[styles.name, unread && styles.unreadName]} numberOfLines={1}>
                    {roomName(room)}
                  </Text>
                  <Text style={[styles.time, unread && styles.unreadTime]}>
                    {roomTime(room.lastMessageAt)}
                  </Text>
                </View>
                {label || (mode === 'admin' && room.awaitingReply) ? (
                  <Text style={styles.context} numberOfLines={1}>
                    {[label, mode === 'admin' && room.awaitingReply ? 'Chờ trả lời' : '']
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                ) : null}
                <View style={styles.roomBottom}>
                  <Text style={[styles.preview, unread && styles.unreadPreview]} numberOfLines={1}>
                    {room.lastMessage || 'Bắt đầu trò chuyện'}
                  </Text>
                  {room.muted ? <AppIcon name="muted" size={16} color={colors.textMuted} /> : null}
                  {unread ? (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadCount}>
                        {room.unreadCount > 99 ? '99+' : room.unreadCount}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <LoadingState label="Đang tải cuộc trò chuyện..." />
          ) : (
            <View style={styles.empty}>
              <EmptyState
                icon="chat"
                title={
                  failed && !rooms.length
                    ? 'Chưa tải được tin nhắn'
                    : query || filter !== 'ALL'
                      ? 'Không tìm thấy cuộc trò chuyện'
                      : 'Chưa có cuộc trò chuyện'
                }
                description={
                  failed && !rooms.length
                    ? 'Kiểm tra kết nối và thử lại.'
                    : query || filter !== 'ALL'
                      ? 'Thử từ khóa hoặc bộ lọc khác.'
                      : 'Các cuộc trò chuyện của bạn sẽ xuất hiện ở đây.'
                }
              />
              {failed ? (
                <PrimaryButton
                  label="Thử lại"
                  variant="secondary"
                  onPress={refresh}
                  loading={refreshing}
                />
              ) : null}
            </View>
          )
        }
        ListFooterComponent={
          more ? (
            <View style={styles.empty}>
              <PrimaryButton
                label="Xem thêm"
                variant="ghost"
                loading={busy}
                onPress={() => void run(() => load(page + 1, true))}
              />
            </View>
          ) : null
        }
      />
      <ModalPanel
        visible={moreFilters}
        title="Lọc cuộc trò chuyện"
        onClose={() => setMoreFilters(false)}
      >
        {[
          { value: 'DIRECT', label: 'Tin nhắn cá nhân' },
          { value: 'BUSINESS', label: 'Sân & dịch vụ' },
          { value: 'SUPPORT', label: 'Hỗ trợ' },
        ].map((item) => (
          <PrimaryButton
            key={item.value}
            label={item.label}
            variant="secondary"
            onPress={() => {
              setFilter(item.value);
              setMoreFilters(false);
            }}
          />
        ))}
      </ModalPanel>
    </Screen>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { padding: 0, paddingBottom: 0, gap: 0 },
    tools: {
      paddingHorizontal: 16,
      paddingBottom: 14,
      gap: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    search: {
      minHeight: 48,
      borderRadius: 24,
      paddingLeft: 14,
      paddingRight: 4,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.surfaceMuted,
    },
    searchInput: {
      flex: 1,
      minWidth: 0,
      minHeight: 48,
      color: colors.text,
      fontFamily: fonts.regular,
      fontSize: 13,
    },
    list: { flexGrow: 1, backgroundColor: colors.surface },
    room: {
      minHeight: 88,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 18,
      paddingVertical: 14,
      gap: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    unreadRoom: { backgroundColor: colors.primarySoft },
    copy: { flex: 1, minWidth: 0, gap: 5 },
    roomTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { flex: 1, color: colors.text, fontFamily: fonts.semibold, fontSize: 14 },
    unreadName: { fontFamily: fonts.bold },
    time: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 10 },
    unreadTime: { color: colors.primary, fontFamily: fonts.semibold },
    context: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 10 },
    roomBottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    preview: { flex: 1, color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12 },
    unreadPreview: { color: colors.text, fontFamily: fonts.semibold },
    unreadBadge: {
      minWidth: 22,
      height: 22,
      borderRadius: 11,
      paddingHorizontal: 6,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    unreadCount: { color: colors.onPrimary, fontFamily: fonts.bold, fontSize: 10 },
    support: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 18,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    supportIcon: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    meta: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11 },
    empty: { padding: 18, gap: 12 },
    pressed: { opacity: 0.65 },
  });
