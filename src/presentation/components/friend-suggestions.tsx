import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { Copy, Title, useAction } from './feature-ui';
import { Card, EmptyState, PrimaryButton } from './ui';
import { RemoteState, useRemote } from './remote-data';
import { useApplication, useSession } from '../providers/application-provider';
import { PlayerProfilePanel } from './player-profile-panel';
export function FriendSuggestions() {
  const { social, users, community, clientFeatures } = useApplication();
  const { user } = useSession();
  const router = useRouter();
  const { busy, run } = useAction();
  const [page, setPage] = useState(0);
  const [profile, setProfile] = useState('');
  const [sent, setSent] = useState<string[]>([]);
  const sports = useRemote(useCallback(() => clientFeatures.getSportProfiles(), [clientFeatures]));
  const remote = useRemote(
    useCallback(async () => {
      const suggestions = await social.workspace.friendSuggestions(
        page * 20,
        sports.data?.map((p) => p.sportType),
      );
      return Promise.all(
        suggestions
          .filter((s) => s.authorId !== user?.userId)
          .map(async (s) => ({
            ...s,
            name: await users
              .getUserById(s.authorId)
              .then((p) => p.fullName || p.username)
              .catch(() => 'Người chơi'),
          })),
      );
    }, [social, users, page, user?.userId, sports.data]),
  );
  return (
    <>
      <Title>Gợi ý kết bạn</Title>
      <RemoteState remote={remote}>
        {remote.data?.length ? (
          remote.data.map((p) => (
            <Card key={p.authorId}>
              <Title>{p.name}</Title>
              <Copy>{p.reason || `${p.postCount} bài viết gần đây`}</Copy>
              <PrimaryButton
                label="Xem hồ sơ thể thao"
                variant="secondary"
                onPress={() => setProfile(p.authorId)}
              />
              <PrimaryButton
                label="Xem bài viết"
                variant="ghost"
                onPress={() =>
                  router.push({ pathname: '/player/feed', params: { author: p.authorId } })
                }
              />
              <PrimaryButton
                label={sent.includes(p.authorId) ? 'Đã gửi lời mời' : 'Kết bạn'}
                disabled={busy || sent.includes(p.authorId)}
                onPress={() =>
                  void run(async () => {
                    if (!user) return;
                    await community.sendFriendRequest(user.userId, p.authorId);
                    setSent((v) => [...v, p.authorId]);
                  }, 'Đã gửi lời mời kết bạn.')
                }
              />
            </Card>
          ))
        ) : (
          <EmptyState title="Chưa có gợi ý mới" />
        )}
      </RemoteState>
      <PrimaryButton
        label="Gợi ý trước"
        variant="secondary"
        disabled={!page || remote.loading}
        onPress={() => setPage((v) => v - 1)}
      />
      <PrimaryButton
        label="Gợi ý tiếp"
        variant="secondary"
        disabled={remote.loading || (remote.data?.length ?? 0) < 20}
        onPress={() => setPage((v) => v + 1)}
      />
      {profile ? <PlayerProfilePanel id={profile} onClose={() => setProfile('')} /> : null}
    </>
  );
}
