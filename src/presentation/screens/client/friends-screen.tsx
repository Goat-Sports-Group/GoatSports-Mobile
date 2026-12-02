import { useCallback, useState } from 'react';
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
  SegmentedControl,
} from '../../components/ui';
import { Copy, Title, useAction } from '../../components/feature-ui';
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
    await remote.reload();
  };
  return (
    <Screen>
      <PageHeader title="Bạn bè" onBack={onBack} />
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'friends', label: 'Bạn bè' },
          { value: 'suggestions', label: 'Gợi ý' },
          { value: 'received', label: 'Lời mời' },
          { value: 'sent', label: 'Đã gửi' },
          { value: 'search', label: 'Tìm người' },
          { value: 'blocked', label: 'Đã chặn' },
        ]}
      />
      {tab === 'search' ? (
        <>
          <FormField
            label="Tên hoặc username"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => setQ(query.trim())}
          />
          <PrimaryButton
            label="Tìm người chơi"
            disabled={query.trim().length < 2}
            onPress={() => {
              setQ(query.trim());
              if (q === query.trim()) void remote.reload();
            }}
          />
        </>
      ) : null}
      {tab === 'suggestions' ? (
        <FriendSuggestions />
      ) : (
        <RemoteState remote={remote}>
          {tab === 'search' ? (
            remote.data?.players.length ? (
              remote.data.players.map((p) => (
                <Card key={p.userId}>
                  <Avatar name={p.fullName || p.username} />
                  <Title>{p.fullName || p.username}</Title>
                  <PrimaryButton
                    label="Xem hồ sơ thể thao"
                    variant="secondary"
                    onPress={() => setProfile(p.userId)}
                  />
                  <PrimaryButton
                    label={sent.includes(p.userId) ? 'Đã gửi lời mời' : 'Kết bạn'}
                    disabled={busy || sent.includes(p.userId)}
                    onPress={() =>
                      void run(async () => {
                        if (!user) return;
                        await community.sendFriendRequest(user.userId, p.userId);
                        setSent((v) => [...v, p.userId]);
                      }, 'Đã gửi lời mời.')
                    }
                  />
                </Card>
              ))
            ) : (
              <EmptyState title="Nhập tên để tìm người chơi" />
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
                <Title>{f.name}</Title>
                <Copy>{f.status}</Copy>
                <PrimaryButton
                  label="Xem hồ sơ thể thao"
                  variant="secondary"
                  onPress={() => setProfile(f.peerId)}
                />
                <PrimaryButton
                  label="Xem bài viết"
                  variant="ghost"
                  onPress={() =>
                    router.push({ pathname: '/player/feed', params: { author: f.peerId } })
                  }
                />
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
                    <PrimaryButton
                      label="Nhắn tin"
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
                    <ConfirmAction
                      label="Hủy kết bạn"
                      description={`Hủy kết bạn với ${f.name}?`}
                      disabled={busy}
                      action={() => remove(f.friendshipId)}
                    />
                    <ConfirmAction
                      label="Chặn người chơi"
                      danger
                      description={`Chặn ${f.name}?`}
                      disabled={busy}
                      action={async () => {
                        if (!user) return;
                        await social.workspace.block(
                          user.userId,
                          f.peerId,
                          'Chặn từ danh sách bạn bè',
                        );
                        await remote.reload();
                      }}
                    />
                  </>
                )}
              </Card>
            ))
          ) : (
            <EmptyState title="Chưa có dữ liệu" />
          )}
          <PrimaryButton
            label="Tải lại"
            variant="secondary"
            disabled={remote.loading}
            onPress={() => void remote.reload()}
          />
        </RemoteState>
      )}
      {profile ? <PlayerProfilePanel id={profile} onClose={() => setProfile('')} /> : null}
    </Screen>
  );
}
