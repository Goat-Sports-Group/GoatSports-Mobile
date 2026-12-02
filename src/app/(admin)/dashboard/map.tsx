import { DashboardScreen } from '@/presentation/screens/admin/dashboard-screen';
import { router } from 'expo-router';

export default function DashboardRoute() {
  return (
    <DashboardScreen
      onUsers={() => router.push('/users')}
      onApplications={() => router.push('/applications')}
      onRoles={() => router.push('/roles')}
      onNotifications={() => router.push('/notifications')}
      onUser={(id) => router.push({ pathname: '/users/[id]', params: { id } })}
      onApplication={(id) => router.push({ pathname: '/applications/[id]', params: { id } })}
      onLoggedOut={() => router.replace('/login')}
    />
  );
}
