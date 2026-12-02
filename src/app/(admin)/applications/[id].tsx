import { ApplicationDetailScreen } from '@/presentation/screens/admin/application-detail-screen';
import { router, useLocalSearchParams } from 'expo-router';

export default function ApplicationDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApplicationDetailScreen applicationId={id} onBack={() => router.back()} />;
}
