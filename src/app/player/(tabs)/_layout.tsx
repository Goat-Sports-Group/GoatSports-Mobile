import { AppIcon, type AppIconName } from '@/presentation/components/app-icon';
import { PlayerSessionGuard } from '@/presentation/components/player-session-guard';
import { fonts, useTheme } from '@/presentation/theme/theme';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function tabIcon(name: AppIconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <AppIcon name={name} size={focused ? 24 : 22} color={color} />;
  }
  TabIcon.displayName = `${name}ClientTabIcon`;
  return TabIcon;
}

export default function ClientTabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      initialRouteName="home"
      screenLayout={({ route, children }) => (
        <PlayerSessionGuard routeName={route.name} routeParams={route.params}>
          {children}
        </PlayerSessionGuard>
      )}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#7D8B84',
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 9, marginTop: 2 },
        tabBarStyle: {
          height: 68 + insets.bottom,
          paddingTop: 7,
          paddingBottom: 7 + insets.bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Trang chủ', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="venues" options={{ title: 'Tìm sân', tabBarIcon: tabIcon('stadium') }} />
      <Tabs.Screen
        name="community"
        options={{ title: 'Cộng đồng', tabBarIcon: tabIcon('community') }}
      />
      <Tabs.Screen
        name="bookings"
        options={{ title: 'Đơn sân', tabBarIcon: tabIcon('bookings') }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Tài khoản', tabBarIcon: tabIcon('person') }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
    </Tabs>
  );
}
