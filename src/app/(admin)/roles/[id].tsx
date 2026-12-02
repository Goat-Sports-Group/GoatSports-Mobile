import { RoleDetailScreen } from '@/presentation/screens/admin/role-detail-screen';
import { router, useLocalSearchParams } from 'expo-router';

export default function RoleDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoleDetailScreen roleId={id} onBack={() => router.back()} onDeleted={() => router.replace('/roles')} />;
}
