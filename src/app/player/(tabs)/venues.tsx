import { VenuesScreen } from '@/presentation/screens/client/venues-screen';
import { router } from 'expo-router';

export default function VenuesRoute() { return <VenuesScreen onVenue={(id) => router.push({ pathname: '/player/venues/[id]', params: { id } })} />; }
