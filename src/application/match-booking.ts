import type { MatchSession } from './community';
import type { VenueUseCases } from './use-cases/venue-use-cases';
import { ApplicationError } from './errors';
import { venueSlotAvailable } from './venue-detail';

/** Resolve the selected slot without creating a hold. Checkout owns the eventual POST. */
export async function prepareMatchVenueCheckout(
  match: MatchSession,
  userId: string,
  venues: Pick<VenueUseCases, 'getCourtSlots'>,
  now = new Date(),
) {
  const proposal = match.proposal;
  if (
    match.status !== 'VENUE_SELECTED' ||
    proposal?.offlineBooking ||
    proposal?.designatedBookerId !== userId
  )
    throw new ApplicationError('Bạn chưa được phân công đặt sân cho kèo này.');
  if (!proposal.venueId || !proposal.venueCourtId)
    throw new ApplicationError('Chưa chọn sân cho trận.');
  const option = proposal.venueOptions?.find(
    (venue) => venue.venueCourtId === proposal.venueCourtId && venue.venueId === proposal.venueId,
  );
  const start = (option?.slotStart || match.startTime).slice(0, 5);
  const end = (option?.slotEnd || match.endTime).slice(0, 5);
  const slots = await venues.getCourtSlots(proposal.venueCourtId, match.playDate);
  const slot = slots.find(
    (item) =>
      item.startTime.slice(0, 5) === start &&
      item.endTime.slice(0, 5) === end &&
      venueSlotAvailable(item, match.playDate, now),
  );
  if (!slot)
    throw new ApplicationError(
      'Khung giờ đã thay đổi hoặc hết chỗ. Quay lại kèo để kiểm tra lại lịch sân.',
    );
  return {
    id: proposal.venueId,
    courtId: proposal.venueCourtId,
    date: match.playDate,
    timeSlotId: slot.timeSlotId,
    matchmakingSessionId: match.sessionId,
    checkout: '1',
  };
}
