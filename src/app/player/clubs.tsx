import { ClubBrowserScreen } from '@/presentation/screens/client/club-browser-screen';
import { router } from 'expo-router';
export default function Route() {
  return (
    <ClubBrowserScreen
      onBack={() => router.back()}
      onClub={(id) => router.push({ pathname: '/player/clubs/[id]', params: { id } })}
    />
  );
}
