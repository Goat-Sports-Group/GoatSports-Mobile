import { NotificationsScreen } from '@/presentation/screens/admin/notifications-screen';
import { router } from 'expo-router';

export default function NotificationsRoute() {
  return <NotificationsScreen onApplication={(id) => router.push({ pathname: '/applications/[id]', params: { id } })} />;
}
