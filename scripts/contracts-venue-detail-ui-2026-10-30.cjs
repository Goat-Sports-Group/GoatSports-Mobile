const assert = require('node:assert/strict');
module.exports = async ({ http, requests, respond }) => {
  const h = require('../src/application/venue-detail.ts');
  const { HttpVenueRepository } = require('../src/infrastructure/repositories/venue-repository.ts');
  const now = new Date('2026-10-30T16:35:00');
  assert.equal(h.venueBookingDate('2026-02-30', now), '2026-10-30');
  assert.equal(h.venueBookingDate('2026-10-29', now), '2026-10-30');
  assert.equal(h.venueBookingDate('2026-11-30', now), '2026-10-30');
  assert.equal(h.venueBookingDate('2026-11-29', now), '2026-11-29');
  assert.equal(h.validVenueDate('2028-02-29'), true);
  assert.equal(h.validVenueDate('2026-02-29'), false);
  const days = h.venueBookingDates('2026-11-29', now);
  assert.equal(days.length, 5);
  assert.equal(days.at(-1), '2026-11-29');
  assert.ok(days.every((v) => v >= '2026-10-30' && v <= '2026-11-29'));
  const slot = {
    timeSlotId: 's',
    venueCourtId: 'court',
    date: '2026-10-30',
    startTime: '18:00:00',
    endTime: '20:00:00',
    pricePerHour: 150000,
    status: 'AVAILABLE',
  };
  assert.deepEqual(h.venueSlotEstimate(slot), { hours: 2, total: 300000 });
  assert.deepEqual(h.venueSlotEstimate({ ...slot, startTime: '23:30:00', endTime: '24:00:00' }), {
    hours: 0.5,
    total: 75000,
  });
  assert.equal(h.venueSlotEstimate({ ...slot, pricePerHour: 0 }).total, 0);
  assert.equal(h.venueSlotEstimate({ ...slot, pricePerHour: null }).total, null);
  assert.equal(h.venueSlotAvailable(slot, slot.date, now), true);
  for (const bad of [
    { status: 'BOOKED' },
    { status: 'LOCKED' },
    { status: 'MAINTENANCE' },
    { status: 'TOURNAMENT' },
    { tournamentId: 't1' },
    { startTime: '15:00' },
    { startTime: '16:35' },
    { date: '2026-10-29' },
    { startTime: '99:00' },
    { endTime: '18:00' },
  ]) {
    assert.equal(h.venueSlotAvailable({ ...slot, ...bad }, slot.date, now), false);
  }
  assert.equal(h.venueSlotLabel({ ...slot, status: 'LOCKED' }, slot.date, now), 'Đang giữ chỗ');
  assert.equal(h.venueSlotLabel({ ...slot, tournamentId: 't1' }, slot.date, now), 'Giải đấu');
  assert.equal(h.venueSlotLabel({ ...slot, startTime: '08:00' }, slot.date, now), 'Đã qua');
  const venue = { active: true, courts: [{ venueCourtId: 'court', active: true }] };
  const request = h.venueBookingRequest(venue, 'court', slot.date, slot, 'match', now);
  assert.deepEqual(request, {
    venueCourtId: 'court',
    playDate: slot.date,
    startTime: slot.startTime,
    endTime: slot.endTime,
    matchmakingSessionId: 'match',
  });
  assert.throws(() =>
    h.venueBookingRequest({ ...venue, active: false }, 'court', slot.date, slot, undefined, now),
  );
  assert.throws(() => h.venueBookingRequest(venue, 'other', slot.date, slot, undefined, now));
  assert.throws(() => h.venueBookingRequest(venue, 'court', '2026-10-31', slot, undefined, now));
  assert.throws(() =>
    h.venueBookingRequest(
      venue,
      'court',
      slot.date,
      { ...slot, venueCourtId: 'other' },
      undefined,
      now,
    ),
  );
  assert.throws(() =>
    h.venueBookingRequest(
      venue,
      'court',
      slot.date,
      { ...slot, pricePerHour: NaN },
      undefined,
      now,
    ),
  );
  assert.throws(() =>
    h.venueBookingRequest(
      { courts: [{ venueCourtId: 'court', active: false }], active: true },
      'court',
      slot.date,
      slot,
      undefined,
      now,
    ),
  );
  assert.equal(h.venueFullAddress({ address: '', ward: 'Phường A', city: 'HCM' }), 'Phường A, HCM');
  const facilities = h.venueBasicFacilities([
    { id: 'a', type: 'WC', label: 'WC 1' },
    { id: 'b', type: 'WC', label: 'WC 2' },
    { id: 'c', type: 'PARKING', label: 'Chỗ để xe' },
    { id: 'd', type: 'CUSTOM', label: 'Phòng tắm' },
    { id: 'e', type: 'COURT', label: 'Sân A' },
  ]);
  assert.deepEqual(
    facilities.map((v) => v.label),
    ['WC', 'Chỗ để xe', 'Phòng tắm'],
  );
  const returnPath = h.venueDetailReturnPath('v', slot.date, 'court', 's', 'match');
  const redirect = new URL(returnPath, 'https://example.test');
  assert.equal(redirect.searchParams.get('timeSlotId'), 's');
  assert.equal(redirect.searchParams.get('matchmakingSessionId'), 'match');
  const repo = new HttpVenueRepository(http);
  respond({
    data: { items: [{ reviewId: 'r1' }], page: 1, pageSize: 20, total: 21, totalPages: 2 },
  });
  const reviews = await repo.getReviewPage('v', 1, 20);
  assert.equal(reviews.totalPages, 2);
  assert.equal(reviews.page, 1);
  assert.equal(reviews.items.length, 1);
  const query = new URL(requests.at(-1).url);
  assert.equal(query.searchParams.get('page'), '1');
  assert.equal(query.searchParams.get('size'), '20');
  respond({ data: { items: null, page: 0, totalPages: 0, total: 0 } });
  assert.deepEqual((await repo.getReviewPage('v')).items, []);
  respond({ data: { imageUrls: null, courts: null, amenities: null } });
  assert.deepEqual((await repo.getById('v')).imageUrls, []);
  console.log(
    'Venue detail contracts passed: calendar range, slot availability/status, duration totals, booking validation/return path, facilities and public review pagination.',
  );
};
