import { Redirect } from 'expo-router';

export default function BlockedUsersRoute() {
  return <Redirect href={{ pathname: '/player/friends', params: { tab: 'blocked' } }} />;
}
