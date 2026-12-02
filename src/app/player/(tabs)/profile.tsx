import { ProfileScreen } from '@/presentation/screens/client/profile-screen';
import { router } from 'expo-router';

export default function ProfileRoute() { return <ProfileScreen onLoggedOut={() => router.replace('/login')} />; }
