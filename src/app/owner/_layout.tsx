import { Redirect, Stack } from 'expo-router';
import { isVenueOwner, workspaceHome } from '@/application';
import { useSession } from '@/presentation/providers/application-provider';
import { LoadingState } from '@/presentation/components/ui';
import { OwnerNavigation } from '@/presentation/components/owner-navigation';
import { useTheme } from '@/presentation/theme/theme';
export default function OwnerLayout() {
  const { ready, user } = useSession();
  const { colors } = useTheme();
  if (!ready) return <LoadingState />;
  if (!user) return <Redirect href="/login" />;
  if (!isVenueOwner(user.role?.name)) return <Redirect href={workspaceHome(user)} />;
  return (
    <OwnerNavigation>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      />
    </OwnerNavigation>
  );
}
