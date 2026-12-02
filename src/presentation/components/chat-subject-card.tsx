import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { isVenueOwner, type ChatRoom } from '@/application';
import { useApplication, useSession } from '../providers/application-provider';
import { Card, PrimaryButton } from './ui';
import { Copy, Title } from './feature-ui';
export function ChatSubjectCard({ room }: { room: ChatRoom }) {
  const router = useRouter();
  const { user } = useSession();
  const { venues, community, bookings, owner } = useApplication();
  const ownerView = isVenueOwner(user?.role?.name);
  const [title, setTitle] = useState('');
  const [meta, setMeta] = useState('');
  useEffect(() => {
    let active = true;
    setTitle('');
    setMeta('');
    const load = async () => {
      if (!room.subjectId) return;
      if (room.subjectType === 'VENUE') {
        const venue = ownerView
          ? await owner.workspace.getVenue(room.subjectId)
          : await venues.getById(room.subjectId);
        if (active) {
          setTitle(venue.name);
          setMeta(venue.address ?? '');
        }
      } else if (room.subjectType === 'TOURNAMENT') {
        const tournament = ownerView
          ? await owner.workspace.getTournament(room.subjectId)
          : await community.getTournament(room.subjectId);
        if (active) {
          setTitle(tournament.name);
          setMeta(tournament.startDate);
        }
      } else if (room.subjectType === 'BOOKING') {
        const booking = ownerView
          ? await owner.workspace.getBooking(room.subjectId)
          : await bookings.getById(room.subjectId);
        if (active) {
          setTitle(`${booking.courtName ?? ''} · ${booking.venueName ?? ''}`);
          setMeta(
            `${booking.bookingCode} · ${booking.playDate} · ${booking.startTime}–${booking.endTime}`,
          );
        }
      }
    };
    void load().catch(() => {
      if (active) setMeta('Thông tin này hiện không còn trong danh sách của bạn.');
    });
    return () => {
      active = false;
    };
  }, [bookings, community, owner, ownerView, room.subjectId, room.subjectType, venues]);
  if (!room.subjectId || !room.subjectType) return null;
  const id = room.subjectId;
  return (
    <Card>
      <Copy>
        {room.subjectType === 'VENUE'
          ? 'Trao đổi về sân'
          : room.subjectType === 'TOURNAMENT'
            ? 'Trao đổi về giải đấu'
            : 'Trao đổi về vé đặt sân'}
      </Copy>
      {title ? <Title>{title}</Title> : null}
      <Copy>{meta}</Copy>
      {title ? (
        <PrimaryButton
          label="Xem chi tiết"
          variant="secondary"
          onPress={() => {
            if (ownerView) {
              if (room.subjectType === 'VENUE')
                router.push({ pathname: '/owner/venues/[id]', params: { id } });
              else if (room.subjectType === 'BOOKING')
                router.push({ pathname: '/owner/bookings/[id]', params: { id } });
              else router.push('/owner/tournaments');
            } else {
              if (room.subjectType === 'VENUE')
                router.push({ pathname: '/player/venues/[id]', params: { id } });
              else if (room.subjectType === 'BOOKING')
                router.push({ pathname: '/player/bookings/[id]', params: { id } });
              else router.push({ pathname: '/player/tournaments/[id]', params: { id } });
            }
          }}
        />
      ) : null}
    </Card>
  );
}
