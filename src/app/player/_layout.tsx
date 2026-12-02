import { LoadingState } from '@/presentation/components/ui';
import { PlayerSessionGuard } from '@/presentation/components/player-session-guard';
import { useSession } from '@/presentation/providers/application-provider';
import { useTheme } from '@/presentation/theme/theme';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { AssistantWidget } from '@/presentation/components/assistant-widget';

export default function ClientLayout() {
  const { colors } = useTheme();

  const session = useSession();
  if (!session.ready)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <LoadingState label="Đang kiểm tra phiên đăng nhập..." />
      </SafeAreaView>
    );
  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenLayout={({ route, children }) => (
          <PlayerSessionGuard routeName={route.name} routeParams={route.params}>
            {children}
          </PlayerSessionGuard>
        )}
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="venues/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="bookings/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="friends" />
        <Stack.Screen name="matchmaking" />
        <Stack.Screen name="chat" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="clubs" />
        <Stack.Screen name="clubs/[id]" />
        <Stack.Screen name="tournaments" />
        <Stack.Screen name="tournaments/[id]" />
        <Stack.Screen name="feed" />
      </Stack>
      <AssistantWidget key={session.user?.userId ?? 'guest'} />
    </View>
  );
}
