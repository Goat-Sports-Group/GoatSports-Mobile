import { ForgotPasswordScreen } from '@/presentation/screens/auth/forgot-password-screen';
import { router } from 'expo-router';

export default function ForgotPasswordRoute() {
  return <ForgotPasswordScreen onLogin={() => router.replace('/login')} onVerification={(email) => router.push({ pathname: '/verify', params: { email } })} />;
}
