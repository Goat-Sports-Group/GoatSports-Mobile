import { RolesScreen } from '@/presentation/screens/admin/roles-screen';
import { router } from 'expo-router';

export default function RolesRoute() {
  return <RolesScreen onRole={(id) => router.push({ pathname: '/roles/[id]', params: { id } })} />;
}
