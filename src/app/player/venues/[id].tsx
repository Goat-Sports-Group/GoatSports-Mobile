import { VenueDetailScreen } from '@/presentation/screens/client/venue-detail-screen';
import { router, useLocalSearchParams } from 'expo-router';

export default function VenueDetailRoute() { const { id } = useLocalSearchParams<{ id: string }>(); return <VenueDetailScreen venueId={id} onBack={() => router.back()} onBooking={(bookingId) => router.replace({ pathname: '/player/bookings/[id]', params: { id: bookingId } })} />; }
