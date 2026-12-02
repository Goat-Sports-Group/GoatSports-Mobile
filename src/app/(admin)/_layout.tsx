import { LoadingState } from '@/presentation/components/ui';
import { canOpenPlatformRoute, isBackOfficeRole, workspaceHome } from '@/application';
import { useSession } from '@/presentation/providers/application-provider';
import { useTheme } from '@/presentation/theme/theme';
import { Redirect, Stack, usePathname } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AdminLayout() {
  const { colors } = useTheme();

  const session = useSession();
  const path = usePathname();
  if (!session.ready)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <LoadingState label="Đang kiểm tra phiên đăng nhập..." />
      </SafeAreaView>
    );
  if (!session.user) return <Redirect href="/login" />;
  if (!isBackOfficeRole(session.user.role?.name))
    return <Redirect href={workspaceHome(session.user)} />;
  if (!canOpenPlatformRoute(session.user, path))
    return <Redirect href={workspaceHome(session.user)} />;
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="users/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="applications/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="roles/[id]" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}
