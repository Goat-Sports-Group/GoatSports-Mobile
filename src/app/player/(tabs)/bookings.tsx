import { BookingsScreen } from '@/presentation/screens/client/bookings-screen';
import { router } from 'expo-router';

export default function BookingsRoute() { return <BookingsScreen onBooking={(id) => router.push({ pathname: '/player/bookings/[id]', params: { id } })} onVenues={() => router.push('/player/venues')} />; }
