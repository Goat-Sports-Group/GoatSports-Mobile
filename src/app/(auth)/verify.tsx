import { VerifyScreen } from '@/presentation/screens/auth/verify-screen';
import { router, useLocalSearchParams } from 'expo-router';

export default function VerifyRoute() {
  const { email, redirect } = useLocalSearchParams<{ email?: string; redirect?: string }>();
  return (
    <VerifyScreen
      initialEmail={email}
      onLogin={() => router.replace({ pathname: '/login', params: { redirect } })}
    />
  );
}
