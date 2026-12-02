const assert = require('node:assert/strict');

module.exports = async function ({ http, requests, respond }) {
  const { loadHomeVenues } = require('../src/application/home-venues.ts');
  const {
    VenueCheckoutSession,
    bookingCheckoutCosts,
  } = require('../src/application/booking-checkout.ts');
  const {
    HttpSocialRepository,
  } = require('../src/infrastructure/repositories/social-repository.ts');
  const { venueLocalDate, addVenueDays } = require('../src/application/venue-detail.ts');
  const base = {
    location: { latitude: 0, longitude: 0 },
    sport: 'FOOTBALL',
    radius: 10,
    personalized: true,
    recommend: async () => [
      { venueId: 'b', distanceKm: 0.4, matchReason: 'Quen thuộc' },
      { venueId: 'a', distanceKm: 1, matchReason: 'Gần bạn' },
    ],
  };
  const a = {
    venueId: 'a',
    name: 'Sân A',
    totalReviews: 5,
    amenities: ['Wifi'],
    imageUrls: ['a.jpg'],
    distanceKm: 2,
  };
  const b = { ...a, venueId: 'b', name: 'Sân B', totalReviews: 0, totalCourts: 3, distanceKm: 0 };
  let searches = [];
  const search = async (query) => {
    searches.push(query);
    return { items: [a, b] };
  };
  const unlocated = await loadHomeVenues({
    ...base,
    location: null,
    search,
    recommend: async () => {
      throw new Error('No recommendations without coordinates');
    },
  });
  assert.deepEqual(
    unlocated.items.map((v) => v.venueId),
    ['a', 'b'],
  );
  assert.ok(unlocated.items.every((v) => v.distanceKm === null));
  assert.deepEqual(searches[0], { sportType: 'FOOTBALL', page: 0, size: 8 });
  const outside = await loadHomeVenues({
    ...base,
    personalized: false,
    search: async (q) => {
      searches.push(q);
      return { items: q.latitude == null ? [a] : [] };
    },
  });
  assert.equal(outside.outsideRadius, true);
  assert.equal(outside.items[0].venueId, 'a');
  assert.equal(outside.items[0].distanceKm, null);
  assert.equal(searches.at(-1).latitude, undefined);
  const personalized = await loadHomeVenues({ ...base, search });
  assert.deepEqual(
    personalized.items.map((v) => v.venueId),
    ['b', 'a'],
  );
  assert.deepEqual(personalized.items[0].amenities, ['Wifi']);
  assert.equal(personalized.items[0].totalReviews, 0);
  assert.equal(personalized.items[0].totalCourts, 3);
  assert.equal(personalized.items[0].distanceKm, 0.4);
  assert.equal(personalized.reasons.b, 'Quen thuộc');
  assert.deepEqual(searches.at(-1).ids, ['b', 'a']);
  const nearest = await loadHomeVenues({ ...base, search, recommend: async () => [] });
  assert.equal(nearest.fallback, true);
  assert.deepEqual(
    nearest.items.map((v) => v.venueId),
    ['b', 'a'],
  );
  assert.equal(searches.at(-1).radiusKm, 10);
  const hydratedFailure = await loadHomeVenues({
    ...base,
    search: async (query) => {
      if (query.ids) throw new Error('venue service unavailable');
      return search(query);
    },
  });
  assert.equal(hydratedFailure.fallback, true);
  assert.equal(hydratedFailure.items.length, 2);
  const emptyHydration = await loadHomeVenues({
    ...base,
    search: async (q) => (q.ids ? { items: [] } : search(q)),
  });
  assert.equal(emptyHydration.items.length, 2);
  const hidden = await loadHomeVenues({ ...base, search: async () => ({ items: [a] }) });
  assert.deepEqual(
    hidden.items.map((v) => v.venueId),
    ['a'],
  );
  const filtered = await loadHomeVenues({
    ...base,
    personalized: false,
    search: async () => ({
      items: [
        ...Array.from({ length: 12 }, (_, i) => ({ ...a, venueId: String(i), distanceKm: 11 - i })),
        { ...a, venueId: 'unknown', distanceKm: null },
      ],
    }),
  });
  assert.equal(filtered.items.length, 8);
  assert.equal(filtered.items[0].distanceKm, 0);
  assert.ok(filtered.items.every((v) => v.distanceKm <= 10));
  for (const variant of [{ sport: null }, { radius: 101 }]) {
    await loadHomeVenues({
      ...base,
      ...variant,
      search,
      recommend: async () => {
        throw new Error('Should skip AI');
      },
    });
  }
  await loadHomeVenues({ ...base, radius: 20_050, search });
  assert.equal(searches.at(-1).radiusKm, undefined);
  assert.equal(searches.at(-1).size, 100);

  const date = addVenueDays(venueLocalDate(), 1);
  const court = { venueCourtId: 'court', active: true, capacity: 10, sportType: 'FOOTBALL' };
  const venue = { venueId: 'venue', active: true, courts: [court] };
  const slot = {
    timeSlotId: 'slot',
    venueCourtId: 'court',
    date,
    startTime: '18:00',
    endTime: '19:30',
    status: 'AVAILABLE',
    pricePerHour: 200000,
  };
  assert.deepEqual(bookingCheckoutCosts(slot), {
    hours: 1.5,
    total: 300000,
    deposit: 90000,
    remaining: 210000,
  });
  assert.deepEqual(
    bookingCheckoutCosts(slot, {
      totalPrice: 350000,
      depositAmount: 100000,
      remainingAmount: 250000,
    }),
    { hours: 1.5, total: 350000, deposit: 100000, remaining: 250000 },
  );
  assert.equal(bookingCheckoutCosts({ ...slot, pricePerHour: NaN }).deposit, null);
  let posts = 0,
    reads = 0,
    registrations = 0;
  let registerFails = true;
  const booking = { bookingId: 'hold', bookingCode: 'GS', depositAmount: 90000 };
  const deps = {
    venues: {
      getById: async () => {
        reads++;
        return venue;
      },
      getCourtSlots: async () => [slot],
    },
    bookings: {
      create: async (request) => {
        posts++;
        assert.equal(request.matchmakingSessionId, 'match');
        return booking;
      },
    },
    registerMatch: async (id, bid) => {
      registrations++;
      assert.equal(id, 'match');
      assert.equal(bid, 'hold');
      if (registerFails) throw new Error('Registration unavailable');
    },
  };
  const session = new VenueCheckoutSession(
    { venue, courtId: 'court', date, slot, matchmakingSessionId: 'match' },
    deps,
  );
  const first = session.prepare(),
    duplicate = session.prepare();
  assert.equal(first, duplicate);
  await assert.rejects(first, /Registration unavailable/);
  assert.equal(posts, 1);
  assert.equal(session.booking.bookingId, 'hold');
  registerFails = false;
  assert.equal(await session.prepare(), booking);
  assert.equal(await session.prepare(), booking);
  assert.equal(posts, 1);
  assert.equal(reads, 1);
  assert.equal(registrations, 2);
  for (const changed of [{ status: 'BOOKED' }, { pricePerHour: 210000 }, { endTime: '20:00' }]) {
    const invalid = new VenueCheckoutSession(
      { venue, courtId: 'court', date, slot },
      {
        ...deps,
        venues: { ...deps.venues, getCourtSlots: async () => [{ ...slot, ...changed }] },
      },
    );
    await assert.rejects(invalid.prepare());
    assert.equal(invalid.booking, null);
  }
  const inactive = new VenueCheckoutSession(
    { venue, courtId: 'court', date, slot },
    {
      ...deps,
      venues: {
        ...deps.venues,
        getById: async () => ({ ...venue, courts: [{ ...court, active: false }] }),
      },
    },
  );
  await assert.rejects(inactive.prepare(), /tạm ngưng/);
  assert.equal(posts, 1);
  const social = new HttpSocialRepository(http);
  respond({ data: { content: [], number: 0, totalPages: 0 } });
  await social.tournamentPage(0, '', undefined, 'REGISTRATION_OPEN', false, {
    size: 8,
    sort: 'registrationCloseDate,asc',
  });
  let query = new URL(requests.at(-1).url).searchParams;
  assert.equal(query.get('status'), 'REGISTRATION_OPEN');
  assert.equal(query.get('sort'), 'registrationCloseDate,asc');
  assert.equal(query.get('size'), '8');
  await social.feed(0, { followingOnly: true, withFriends: true }, false, 8);
  query = new URL(requests.at(-1).url).searchParams;
  assert.equal(query.get('followingOnly'), 'true');
  assert.equal(query.get('withFriends'), 'true');
  assert.equal(query.get('size'), '8');
  respond({ data: [] });
  await social.openPlayerCalls(false, undefined, 4);
  assert.equal(new URL(requests.at(-1).url).searchParams.get('limit'), '4');
  console.log(
    'Home/checkout parity: full cards and ranked fallback, radius/all sports, costs, fresh validation, duplicate/partial retries and community query contracts passed.',
  );
};
