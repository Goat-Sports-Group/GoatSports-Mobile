import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Friendship, PlayerSummary, UserBlock } from '@/application';
import {
  Avatar,
  Card,
  EmptyState,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  StatusBadge,
} from '../../components/ui';
import { Copy, Title, useAction, useFeatureStyles } from '../../components/feature-ui';
import {
  CommunityAction,
  CommunityActions,
  CommunityNavigation,
  CommunityTabs,
} from '../../components/community-navigation';
import { ModalPanel } from '../../components/modal-panel';
import { ConfirmAction, RemoteState, useRemote } from '../../components/remote-data';
import { FriendSuggestions } from '../../components/friend-suggestions';
import { PlayerProfilePanel } from '../../components/player-profile-panel';
import { useApplication, useSession } from '../../providers/application-provider';

type Tab = 'friends' | 'received' | 'sent' | 'search' | 'suggestions' | 'blocked';
export function FriendsScreen({
  onBack,
  onChat,
}: {
  onBack: () => void;
  onChat: (id: string) => void;
}) {
  const router = useRouter();
  const { community, social, users } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const styles = useFeatureStyles();
  const [menu, setMenu] = useState<(Friendship & { peerId: string; name: string }) | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(
    params.tab &&
      ['friends', 'received', 'sent', 'search', 'suggestions', 'blocked'].includes(params.tab)
      ? params.tab
      : 'friends',
  );
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [profile, setProfile] = useState('');
  const [sent, setSent] = useState<string[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => setQ(query.trim()), 350);
    return () => clearTimeout(timer);
  }, [query]);
  const relations = useRemote(
    useCallback(async () => {
      if (!user)
        return {
          friends: [] as Friendship[],
          received: [] as Friendship[],
          sent: [] as Friendship[],
        };
      const [friends, received, sent] = await Promise.all([
        community.getFriends(user.userId),
        community.getReceivedRequests(user.userId),
        community.getSentRequests(user.userId),
      ]);
      return { friends, received, sent };
    }, [community, user]),
  );
  const remote = useRemote(
    useCallback(async () => {
      const empty = {
        friends: [] as (Friendship & { peerId: string; name: string })[],
        players: [] as PlayerSummary[],
        blocks: [] as UserBlock[],
      };
      if (!user || tab === 'suggestions') return empty;
      if (tab === 'blocked')
        return { ...empty, blocks: await social.workspace.getBlocks(user.userId) };
      if (tab === 'search')
        return {
          ...empty,
          players: q.length >= 2 ? await community.searchPlayers(q, user.userId) : [],
        };
      const items = await (tab === 'received'
        ? community.getReceivedRequests(user.userId)
        : tab === 'sent'
          ? community.getSentRequests(user.userId)
          : community.getFriends(user.userId));
      return {
        ...empty,
        friends: await Promise.all(
          items.map(async (f) => {
            const peerId = f.requesterId === user.userId ? f.addresseeId : f.requesterId;
            const name = await users
              .getUserById(peerId)
              .then((p) => p.fullName || p.username)
              .catch(() => 'Người chơi');
            return { ...f, peerId, name };
          }),
        ),
      };
    }, [community, social, users, user, tab, q]),
  );
  const remove = async (id: string) => {
    if (!user) return;
    await community.unfriend(user.userId, id);
    setSent((current) =>
      current.filter(
        (peerId) => peerId !== remote.data?.friends.find((f) => f.friendshipId === id)?.peerId,
      ),
    );
    await remote.reload();
    await relations.reload();
  };
  return (
    <Screen contentStyle={{ paddingBottom: 104 }}>
      <PageHeader title="Bạn bè" onBack={onBack} />
      <CommunityNavigation active="friends" />
      <FormField
        label="Tìm người chơi"
        icon="search"
        placeholder="Tên hoặc tên đăng nhập…"
        value={query}
        onChangeText={(value) => {
          setQuery(value);
          setTab(value.trim().length >= 2 ? 'search' : 'friends');
        }}
        returnKeyType="search"
      />
      <CommunityTabs
        value={tab}
        onChange={(value) => {
          setTab(value);
          setQuery('');
          setQ('');
        }}
        options={[
          { value: 'friends', label: 'Bạn bè', count: relations.data?.friends.length },
          { value: 'received', label: 'Lời mời', count: relations.data?.received.length },
          { value: 'suggestions', label: 'Gợi ý' },
        ]}
      />
      <CommunityActions>
        <CommunityAction
          label="Đã gửi & đã chặn"
          icon="more"
          onPress={() => setOptionsOpen(true)}
        />
        <CommunityAction
          label="Làm mới"
          icon="refresh"
          disabled={remote.loading}
          onPress={() => {
            void remote.reload();
            void relations.reload();
          }}
        />
      </CommunityActions>
      <Title>
        {
          {
            friends: 'Danh sách bạn bè',
            received: 'Lời mời kết bạn',
            sent: 'Lời mời đã gửi',
            search: 'Kết quả tìm kiếm',
            suggestions: 'Gợi ý kết bạn',
            blocked: 'Người chơi đã chặn',
          }[tab]
        }
      </Title>
      {tab === 'suggestions' ? (
        <FriendSuggestions />
      ) : (
        <RemoteState remote={remote}>
          {tab === 'search' ? (
            remote.data?.players.length ? (
              remote.data.players.map((p) => (
                <Card key={p.userId}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Avatar name={p.fullName || p.username} size={42} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <Title>{p.fullName || p.username}</Title>
                      <Text style={styles.muted}>@{p.username}</Text>
                    </View>
                  </View>
                  <CommunityActions>
                    <CommunityAction
                      label="Hồ sơ"
                      icon="person"
                      onPress={() => setProfile(p.userId)}
                    />
                    {relations.data?.friends.some(
                      (f) => f.requesterId === p.userId || f.addresseeId === p.userId,
                    ) ? (
                      <StatusBadge label="Bạn bè" tone="success" />
                    ) : relations.data?.received.some((f) => f.requesterId === p.userId) ? (
                      <CommunityAction
                        label="Xem lời mời"
                        icon="users"
                        onPress={() => setTab('received')}
                      />
                    ) : (
                      <PrimaryButton
                        label={
                          sent.includes(p.userId) ||
                          relations.data?.sent.some((f) => f.addresseeId === p.userId)
                            ? 'Đã gửi lời mời'
                            : 'Kết bạn'
                        }
                        disabled={
                          busy ||
                          sent.includes(p.userId) ||
                          relations.data?.sent.some((f) => f.addresseeId === p.userId)
                        }
                        onPress={() =>
                          void run(async () => {
                            if (!user) return;
                            await community.sendFriendRequest(user.userId, p.userId);
                            setSent((v) => [...v, p.userId]);
                            await relations.reload();
                          }, 'Đã gửi lời mời.')
                        }
                      />
                    )}
                  </CommunityActions>
                </Card>
              ))
            ) : (
              <EmptyState
                title={q.length >= 2 ? 'Không tìm thấy người chơi' : 'Nhập ít nhất 2 ký tự để tìm'}
                description="Thử tên đầy đủ hoặc tên đăng nhập."
              />
            )
          ) : tab === 'blocked' ? (
            remote.data?.blocks.length ? (
              remote.data.blocks.map((b) => (
                <Card key={b.blockId}>
                  <Title>{b.blockedUserName || 'Người chơi đã chặn'}</Title>
                  <Copy>{b.reason}</Copy>
                  <ConfirmAction
                    label="Bỏ chặn"
                    description="Cho phép người này kết nối lại với bạn?"
                    action={async () => {
                      if (!user) return;
                      await social.workspace.unblock(user.userId, b.blockId);
                      await remote.reload();
                    }}
                  />
                </Card>
              ))
            ) : (
              <EmptyState title="Chưa chặn người chơi nào" />
            )
          ) : remote.data?.friends.length ? (
            remote.data.friends.map((f) => (
              <Card key={f.friendshipId}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Avatar name={f.name} size={42} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Title>{f.name}</Title>
                    <Text style={styles.muted}>
                      {tab === 'received'
                        ? 'Muốn kết bạn với bạn'
                        : tab === 'sent'
                          ? 'Đang chờ phản hồi'
                          : 'Bạn bè trên GOAT Sports'}
                    </Text>
                  </View>
                </View>
                {tab === 'received' ? (
                  <>
                    <PrimaryButton
                      label="Chấp nhận"
                      disabled={busy}
                      onPress={() =>
                        void run(async () => {
                          if (!user) return;
                          await community.respondFriendRequest(user.userId, f.friendshipId, true);
                          await remote.reload();
                          await relations.reload();
                        })
                      }
                    />
                    <PrimaryButton
                      label="Từ chối"
                      variant="secondary"
                      disabled={busy}
                      onPress={() =>
                        void run(async () => {
                          if (!user) return;
                          await community.respondFriendRequest(user.userId, f.friendshipId, false);
                          await remote.reload();
                          await relations.reload();
                        })
                      }
                    />
                  </>
                ) : tab === 'sent' ? (
                  <ConfirmAction
                    label="Thu hồi lời mời"
                    description={`Thu hồi lời mời gửi ${f.name}?`}
                    disabled={busy}
                    action={() => remove(f.friendshipId)}
                  />
                ) : (
                  <>
                    <CommunityActions>
                      <CommunityAction
                        label="Nhắn tin"
                        icon="chat"
                        primary
                        disabled={busy}
                        onPress={() =>
                          void run(async () => {
                            if (user)
                              onChat(
                                (await community.createDirectRoom(user.userId, f.peerId)).roomId,
                              );
                          })
                        }
                      />
                      <CommunityAction label="Tùy chọn" icon="more" onPress={() => setMenu(f)} />
                    </CommunityActions>
                  </>
                )}
              </Card>
            ))
          ) : (
            <EmptyState
              title={
                tab === 'received'
                  ? 'Không có lời mời kết bạn mới'
                  : tab === 'sent'
                    ? 'Chưa có lời mời đang chờ'
                    : 'Bạn chưa có bạn bè'
              }
              description="Tìm người chơi ở ô phía trên hoặc xem mục Gợi ý."
            />
          )}
        </RemoteState>
      )}
      {profile ? <PlayerProfilePanel id={profile} onClose={() => setProfile('')} /> : null}
      <ModalPanel
        visible={optionsOpen}
        title="Quản lý kết nối"
        onClose={() => setOptionsOpen(false)}
      >
        <PrimaryButton
          label={`Lời mời đã gửi (${relations.data?.sent.length ?? 0})`}
          variant="secondary"
          onPress={() => {
            setTab('sent');
            setQuery('');
            setQ('');
            setOptionsOpen(false);
          }}
        />
        <PrimaryButton
          label="Người chơi đã chặn"
          variant="secondary"
          onPress={() => {
            setTab('blocked');
            setQuery('');
            setQ('');
            setOptionsOpen(false);
          }}
        />
      </ModalPanel>
      <ModalPanel
        visible={!!menu}
        title={menu?.name ?? 'Tùy chọn bạn bè'}
        onClose={() => setMenu(null)}
      >
        {menu ? (
          <>
            <PrimaryButton
              label="Xem hồ sơ thể thao"
              variant="secondary"
              onPress={() => {
                setProfile(menu.peerId);
                setMenu(null);
              }}
            />
            <PrimaryButton
              label="Xem bài viết"
              variant="secondary"
              onPress={() => {
                router.push({ pathname: '/player/feed', params: { author: menu.peerId } });
                setMenu(null);
              }}
            />
            <ConfirmAction
              label="Hủy kết bạn"
              description={`Hủy kết bạn với ${menu.name}?`}
              disabled={busy}
              action={async () => {
                await remove(menu.friendshipId);
                setMenu(null);
              }}
            />
            <ConfirmAction
              label="Chặn người chơi"
              danger
              description={`Chặn ${menu.name}?`}
              disabled={busy}
              action={async () => {
                if (!user) return;
                await social.workspace.block(user.userId, menu.peerId, 'Chặn từ danh sách bạn bè');
                await remote.reload();
                await relations.reload();
                setMenu(null);
              }}
            />
          </>
        ) : null}
      </ModalPanel>
    </Screen>
  );
}
