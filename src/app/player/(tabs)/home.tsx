import { ClientHomeScreen } from '@/presentation/screens/client/home-screen';
import { router } from 'expo-router';

export default function HomeRoute() { return <ClientHomeScreen onVenues={() => router.push('/player/venues')} onVenue={(id) => router.push({ pathname: '/player/venues/[id]', params: { id } })} onBookings={() => router.push('/player/bookings')} onNotifications={() => router.push('/player/notifications')} onLoggedOut={() => router.replace('/login')} />; }
