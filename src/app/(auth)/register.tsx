import { RegisterScreen } from '@/presentation/screens/auth/register-screen';
import { router, useLocalSearchParams } from 'expo-router';

export default function RegisterRoute() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  return (
    <RegisterScreen
      onLogin={() => router.replace({ pathname: '/login', params: { redirect } })}
      onVerification={(email) => router.push({ pathname: '/verify', params: { email, redirect } })}
    />
  );
}
