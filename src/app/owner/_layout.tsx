import { Redirect, Stack } from 'expo-router';
import { isVenueOwner } from '@/application';
import { useSession } from '@/presentation/providers/application-provider';
import { LoadingState } from '@/presentation/components/ui';
export default function OwnerLayout() {
  const { ready, user } = useSession();
  if (!ready) return <LoadingState />;
  if (!user) return <Redirect href="/login" />;
  if (!isVenueOwner(user.role?.name)) return <Redirect href="/player/home" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
