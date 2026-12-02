import { useCallback, useRef } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Card, EmptyState, PrimaryButton } from './ui';
import { Copy, Title, sportOptions } from './feature-ui';
import { RemoteState, useRemote } from './remote-data';
import { useApplication } from '../providers/application-provider';
export function OpenPlayerCalls({
  club = false,
  sport,
  home = false,
}: {
  club?: boolean;
  sport?: string;
  home?: boolean;
}) {
  const { social } = useApplication();
  const router = useRouter();
  const remote = useRemote(
    useCallback(
      () => social.workspace.openPlayerCalls(club, sport, home ? 4 : undefined),
      [social, club, sport, home],
    ),
  );
  const reload = remote.reload;
  const focused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focused.current) void reload();
      focused.current = true;
    }, [reload]),
  );
  return (
    <>
      <Title>
        {home ? 'Trận đấu đang mở' : club ? 'CLB đang tuyển người' : 'Kèo đang tìm người'}
      </Title>
      <RemoteState remote={remote}>
        {remote.data?.length ? (
          remote.data.map((p) => (
            <Card key={p.postId}>
              <Title>{p.playerCall?.clubName || p.playerCall?.location || 'Tìm người chơi'}</Title>
              <Copy>{p.content}</Copy>
              {p.playerCall ? (
                <Copy>
                  {sportOptions.find((s) => s.value === p.playerCall?.sport)?.label ??
                    p.playerCall.sport}{' '}
                  · Cần {p.playerCall.slots} người
                </Copy>
              ) : null}
              <Copy>
                {p.playerCall?.playDate} · {p.playerCall?.startTime}–{p.playerCall?.endTime}
              </Copy>
              <PrimaryButton
                label="Xem bài tuyển người"
                variant="secondary"
                onPress={() =>
                  router.push({ pathname: '/player/feed', params: { post: p.postId } })
                }
              />
            </Card>
          ))
        ) : (
          <EmptyState
            title="Chưa có bài tuyển người"
            description={
              home ? 'Thiếu bạn đánh đôi hay thiếu người đá? Đăng lên Cộng đồng.' : undefined
            }
          />
        )}
      </RemoteState>
      {home ? (
        <>
          <PrimaryButton
            label="Đăng kèo tìm người"
            onPress={() =>
              router.push({
                pathname: '/player/feed',
                params: { tab: 'calls', compose: 'find-players' },
              })
            }
          />
          <PrimaryButton
            label="Xem tất cả ở Cộng đồng"
            variant="ghost"
            onPress={() => router.push({ pathname: '/player/feed', params: { tab: 'calls' } })}
          />
        </>
      ) : null}
    </>
  );
}
