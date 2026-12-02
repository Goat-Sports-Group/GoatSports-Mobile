import { createApplication } from '@/composition/create-application';
import { ApplicationProvider } from '@/presentation/providers/application-provider';
import { ToastProvider } from '@/presentation/providers/toast-provider';
import { RealtimeNotificationBridge } from '@/presentation/providers/realtime-notification-bridge';
import { ThemeProvider } from '@/presentation/providers/theme-provider';
import { useTheme } from '@/presentation/theme/theme';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

void SplashScreen.preventAutoHideAsync();

const application = createApplication();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'BeVietnamPro-Regular': require('@/assets/fonts/BeVietnamPro-Regular.ttf'),
    'BeVietnamPro-SemiBold': require('@/assets/fonts/BeVietnamPro-SemiBold.ttf'),
    'BeVietnamPro-Bold': require('@/assets/fonts/BeVietnamPro-Bold.ttf'),
    'BeVietnamPro-ExtraBold': require('@/assets/fonts/BeVietnamPro-ExtraBold.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync();
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ApplicationProvider services={application}>
      <ThemeProvider>
        <ToastProvider>
          <RealtimeNotificationBridge />
          <ThemedStatusBar />
          <ThemedNavigation />
        </ToastProvider>
      </ThemeProvider>
    </ApplicationProvider>
  );
}

function ThemedStatusBar() {
  const { mode } = useTheme();
  return <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />;
}

function ThemedNavigation() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(admin)" />
      <Stack.Screen name="player" />
      <Stack.Screen name="owner" />
    </Stack>
  );
}
