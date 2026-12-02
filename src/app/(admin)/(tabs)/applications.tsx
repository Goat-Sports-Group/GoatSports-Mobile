import { ApplicationsScreen } from '@/presentation/screens/admin/applications-screen';
import { router } from 'expo-router';

export default function ApplicationsRoute() {
  return <ApplicationsScreen onApplication={(id) => router.push({ pathname: '/applications/[id]', params: { id } })} />;
}
