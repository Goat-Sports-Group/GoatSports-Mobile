import { UserDetailScreen } from '@/presentation/screens/admin/user-detail-screen';
import { router, useLocalSearchParams } from 'expo-router';

export default function UserDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <UserDetailScreen userId={id} onBack={() => router.back()} />;
}
