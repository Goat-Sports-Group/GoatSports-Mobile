import { isPublicPlayerRoute, playerReturnPath, workspaceHome } from '@/application';
import { Redirect } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { useSession } from '../providers/application-provider';
import { SignInPrompt } from './sign-in-prompt';
import { PageHeader, Screen } from './ui';

export function PlayerSessionGuard({
  routeName,
  routeParams,
  children,
}: PropsWithChildren<{ routeName: string; routeParams?: object }>) {
  const { user } = useSession();
  if (user && workspaceHome(user) !== '/player/home')
    return <Redirect href={workspaceHome(user)} />;
  if (user || routeName === '(tabs)' || isPublicPlayerRoute(`/player/${routeName}`))
    return <>{children}</>;

  // The guarded content has not mounted, so use the navigator's own route and params.
  const params = Object.fromEntries(
    Object.entries(routeParams ?? {}).filter(
      ([, value]) =>
        typeof value === 'string' ||
        (Array.isArray(value) && value.every((item) => typeof item === 'string')),
    ),
  ) as Record<string, string | string[]>;
  const path = `/player/${routeName.replace(/\[([^\]]+)\]/g, (segment, key: string) => {
    const value = params[key];
    return typeof value === 'string' ? encodeURIComponent(value) : segment;
  })}`;

  // Keep the player screen alive while the tab icon changes focus. Replacing it here
  // can reparent icon views during Android's native screen removal transition.
  return (
    <Screen>
      <PageHeader
        title={
          routeName === 'bookings'
            ? 'Đơn đặt sân'
            : routeName === 'profile'
              ? 'Tài khoản'
              : 'Yêu cầu đăng nhập'
        }
      />
      <SignInPrompt redirect={playerReturnPath(path, params)} />
    </Screen>
  );
}
