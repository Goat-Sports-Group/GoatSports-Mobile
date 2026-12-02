import { AppIcon, type AppIconName } from '@/presentation/components/app-icon';
import { fonts, useTheme } from '@/presentation/theme/theme';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { canOpenPlatformRoute } from '@/application';
import { useSession } from '@/presentation/providers/application-provider';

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
  const access = (route: string) => (canOpenPlatformRoute(user, route) ? undefined : null);
  return (
    <Tabs
      initialRouteName="dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#7D8B84',
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 9, marginTop: 2 },
        tabBarStyle: {
          height: 68,
          paddingTop: 7,
          paddingBottom: 7,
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
        options={{ href: access('/users'), title: 'Người dùng', tabBarIcon: tabIcon('users') }}
      />
      <Tabs.Screen
        name="applications"
        options={{ href: access('/applications'), title: 'Hồ sơ', tabBarIcon: tabIcon('stadium') }}
      />
      <Tabs.Screen
        name="bookings"
        options={{ href: access('/bookings'), title: 'Đơn sân', tabBarIcon: tabIcon('bookings') }}
      />
      <Tabs.Screen
        name="roles"
        options={{ href: access('/roles'), title: 'Vai trò', tabBarIcon: tabIcon('shield') }}
      />
      <Tabs.Screen name="logs" options={{ href: null }} />
      <Tabs.Screen
        name="admin-menu"
        options={{ title: 'Quản trị', tabBarIcon: tabIcon('shield') }}
      />
      <Tabs.Screen name="notifications" options={{ href: null }} />
    </Tabs>
  );
}
