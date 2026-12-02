import { useSession } from '@/presentation/providers/application-provider';
import { Redirect, Stack, useGlobalSearchParams, type Href } from 'expo-router';
import { afterLoginDestination } from '@/application';

export default function AuthLayout() {
  const session = useSession();
  const { redirect } = useGlobalSearchParams<{ redirect?: string }>();
  if (session.ready && session.user)
    return <Redirect href={afterLoginDestination(session.user, redirect) as Href} />;
  return <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />;
}
