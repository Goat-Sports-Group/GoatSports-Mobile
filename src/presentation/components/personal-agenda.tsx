import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { Card, EmptyState, PrimaryButton } from './ui';
import { Copy, Title } from './feature-ui';
import { useRemote } from './remote-data';
import { useApplication, useSession } from '../providers/application-provider';
import {
  buildPersonalAgenda,
  frequentPlayedVenues,
  personalBookingTasks,
} from '../utils/personal-agenda-view';

export function PersonalAgenda() {
  const { bookings, community, social } = useApplication();
  const { user } = useSession();
  const router = useRouter();
  const history = useRemote(useCallback(() => bookings.getMyHistory(undefined, 0, 30), [bookings]));
  const activities = useRemote(
    useCallback(() => social.workspace.upcomingClubActivities(0), [social]),
  );
  const tournaments = useRemote(
    useCallback(() => social.workspace.tournamentPage(0, '', undefined, undefined, true), [social]),
  );
  const match = useRemote(useCallback(() => community.getMatchStatus(), [community]));
  const tasks = useRemote(
    useCallback(async () => {
      const results = await Promise.allSettled([
        social.workspace.clubInvitations(),
        social.workspace.tournamentInvitations(),
        user ? community.getReceivedRequests(user.userId) : Promise.resolve([]),
      ]);
      return {
        clubs:
          results[0].status === 'fulfilled'
            ? results[0].value.filter((i) => i.status === 'PENDING').length
            : null,
        teams: results[1].status === 'fulfilled' ? results[1].value.length : null,
        friends: results[2].status === 'fulfilled' ? results[2].value.length : null,
      };
    }, [social, community, user]),
  );
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const reloadHistory = history.reload;
  const reloadActivities = activities.reload;
  const reloadTournaments = tournaments.reload;
  const reloadMatch = match.reload;
  const reloadTasks = tasks.reload;
  const reload = useCallback(() => {
    setNow(Date.now());
    void reloadHistory();
    void reloadActivities();
    void reloadTournaments();
    void reloadMatch();
    void reloadTasks();
  }, [reloadHistory, reloadActivities, reloadTournaments, reloadMatch, reloadTasks]);
  const hasFocused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocused.current) reload();
      hasFocused.current = true;
    }, [reload]),
  );
  const agenda = buildPersonalAgenda({
    bookings: history.data?.result ?? [],
    activities: activities.data?.items ?? [],
    tournaments: tournaments.data?.items ?? [],
    match: match.data?.session,
    now,
  });
  const frequent = frequentPlayedVenues(history.data?.result ?? [], now);
  const bookingTasks = personalBookingTasks(
    history.data?.result ?? [],
    match.data?.session,
    user?.userId,
    now,
  );
  return (
    <>
      <Card style={{ gap: 12 }}>
        <Title>Việc cần làm</Title>
        {bookingTasks.map((task) => (
          <PrimaryButton
            key={task.key}
            label={task.title}
            variant="secondary"
            onPress={() => router.push(task.route as Href)}
          />
        ))}
        {tasks.data?.clubs ? (
          <PrimaryButton
            label={`${tasks.data.clubs} lời mời CLB`}
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/player/clubs', params: { tab: 'invitations' } })
            }
          />
        ) : null}
        {tasks.data?.teams ? (
          <PrimaryButton
            label={`${tasks.data.teams} lời mời thi đấu`}
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/player/tournaments', params: { tab: 'invitations' } })
            }
          />
        ) : null}
        {tasks.data?.friends ? (
          <PrimaryButton
            label={`${tasks.data.friends} lời mời kết bạn`}
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/player/friends', params: { tab: 'received' } })
            }
          />
        ) : null}
        {tasks.loading ? (
          <Copy>Đang tải lời mời...</Copy>
        ) : !bookingTasks.length &&
          tasks.data &&
          [tasks.data.clubs, tasks.data.teams, tasks.data.friends].every((count) => count === 0) ? (
          <Copy>Chưa có lời mời cần phản hồi.</Copy>
        ) : null}
      </Card>
      <Card style={{ gap: 12 }}>
        <Title>Lịch chơi sắp tới</Title>
        <PrimaryButton
          label="Vé đặt sân của tôi"
          variant="secondary"
          icon="bookings"
          onPress={() => router.push('/player/bookings')}
        />
        {agenda.length ? (
          agenda.slice(0, 8).map((item) => (
            <Card key={item.key} style={{ gap: 12 }}>
              <Title>{item.title}</Title>
              <Copy>{new Date(item.date).toLocaleString('vi-VN')}</Copy>
              <PrimaryButton
                label="Xem lịch chơi"
                variant="secondary"
                onPress={() => router.push(item.route as Href)}
              />
            </Card>
          ))
        ) : history.loading || activities.loading || tournaments.loading || match.loading ? (
          <Copy>Đang tải lịch chơi...</Copy>
        ) : (
          <EmptyState title="Chưa có lịch chơi sắp tới" />
        )}
        {[history, activities, tournaments, match, tasks].some((r) => r.error) ||
        (tasks.data &&
          [tasks.data.clubs, tasks.data.teams, tasks.data.friends].some(
            (count) => count === null,
          )) ? (
          <>
            <Copy>Một phần lịch chưa tải được. Các mục đã tải vẫn được hiển thị.</Copy>
            <PrimaryButton label="Tải lại lịch cá nhân" variant="secondary" onPress={reload} />
          </>
        ) : null}
      </Card>
      {frequent.length ? (
        <Card style={{ gap: 12 }}>
          <Title>Sân thường chơi</Title>
          {frequent.map((venue) => (
            <PrimaryButton
              key={venue.id}
              label={`${venue.name} · ${venue.count} lần chơi`}
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/player/venues/[id]', params: { id: venue.id } })
              }
            />
          ))}
        </Card>
      ) : null}
    </>
  );
}
