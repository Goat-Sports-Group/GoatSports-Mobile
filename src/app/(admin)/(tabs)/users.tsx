import { UsersScreen } from '@/presentation/screens/admin/users-screen';
import { router } from 'expo-router';

export default function UsersRoute() {
  return <UsersScreen onUser={(id) => router.push({ pathname: '/users/[id]', params: { id } })} />;
}
