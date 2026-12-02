import { BookingDetailScreen } from '@/presentation/screens/client/booking-detail-screen';
import { router, useLocalSearchParams } from 'expo-router';

export default function BookingDetailRoute() { const { id } = useLocalSearchParams<{ id: string }>(); return <BookingDetailScreen bookingId={id} onBack={() => router.back()} />; }
