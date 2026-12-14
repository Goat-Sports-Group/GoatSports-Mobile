import { AppIcon, type AppIconName } from '@/presentation/components/app-icon';
import { fonts, useTheme } from '@/presentation/theme/theme';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { canOpenPlatformRoute } from '@/application';
import { useSession } from '@/presentation/providers/application-provider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function tabIcon(name: AppIconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <AppIcon name={name} size={focused ? 24 : 22} color={color} />;
  }
  TabIcon.displayName = `${name}TabIcon`;
  return TabIcon;
}

export default function AdminTabsLayout() {
  const { colors } = useTheme();

  const { user } = useSession();
  const insets = useSafeAreaInsets();
  const access = (route: string) => (canOpenPlatformRoute(user, route) ? undefined : null);
  return (
    <Tabs
      initialRouteName={canOpenPlatformRoute(user, '/dashboard') ? 'dashboard' : 'admin-menu'}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 10, marginTop: 2 },
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: 60 + Math.max(insets.bottom, 8),
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          href: access('/dashboard'),
          title: 'Tổng quan',
          tabBarIcon: tabIcon('dashboard'),
        }}
      />
      <Tabs.Screen
        name="users"
        options={{
          href: access('/users'),
          title: 'Tài khoản',
          tabBarAccessibilityLabel: 'Quản lý người dùng',
          tabBarIcon: tabIcon('users'),
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{ href: access('/applications'), title: 'Hồ sơ', tabBarIcon: tabIcon('stadium') }}
      />
      <Tabs.Screen
        name="bookings"
        options={{ href: access('/bookings'), title: 'Đơn sân', tabBarIcon: tabIcon('bookings') }}
      />
      <Tabs.Screen name="roles" options={{ href: null }} />
      <Tabs.Screen name="logs" options={{ href: null }} />
      <Tabs.Screen
        name="admin-menu"
        options={{ title: 'Quản trị', tabBarIcon: tabIcon('shield') }}
      />
      <Tabs.Screen name="notifications" options={{ href: null }} />
    </Tabs>
  );
}
