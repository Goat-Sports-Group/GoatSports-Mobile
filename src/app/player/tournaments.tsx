import { TournamentsScreen } from '@/presentation/screens/client/tournaments-screen';
import { router } from 'expo-router';
export default function Route() {
  return (
    <TournamentsScreen
      onBack={() => router.back()}
      onTournament={(id) => router.push({ pathname: '/player/tournaments/[id]', params: { id } })}
    />
  );
}
