import { Redirect, useLocalSearchParams } from 'expo-router';
import { ClubScoutingScreen } from '@/presentation/screens/client/club-scouting-screen';

export default function ClubScoutingRoute() {
  const { clubId } = useLocalSearchParams<{ clubId?: string }>();
  if (!clubId?.trim()) return <Redirect href="/player/clubs" />;
  return <ClubScoutingScreen />;
}
