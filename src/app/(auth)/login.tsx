import { LoginScreen } from '@/presentation/screens/auth/login-screen';
import { router, useLocalSearchParams } from 'expo-router';

export default function LoginRoute() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  return (
    <LoginScreen
      onAuthenticated={() => router.replace('/')}
      onRegister={() => router.push({ pathname: '/register', params: { redirect } })}
      onForgotPassword={() => router.push('/forgot-password')}
    />
  );
}
