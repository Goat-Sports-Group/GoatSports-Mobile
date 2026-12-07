const assert = require('node:assert/strict');

module.exports = async ({ http, requests, respond }) => {
  const { prepareMatchVenueCheckout } = require('../src/application/match-booking.ts');
  const { bookingDepositLine } = require('../src/presentation/utils/booking-view.ts');
  const {
    HttpSocialRepository,
  } = require('../src/infrastructure/repositories/social-repository.ts');
  const { SocialUseCases } = require('../src/application/use-cases/social-use-cases.ts');
  const { HttpClient } = require('../src/infrastructure/http/http-client.ts');
  const { SessionManager } = require('../src/application/session-manager.ts');
  const { ApplicationError } = require('../src/application/errors.ts');
  const { buildMatchmakingRequest } = require('../src/application/matchmaking-setup.ts');
  const { sportFormats } = require('../src/application/sport-formats.ts');
  const { latestModerationDecisionIds } = require('../src/application/content-moderation.ts');
  const {
    notificationDestination,
    isPublicPlayerRoute,
  } = require('../src/application/navigation.ts');
  const {
    pendingRemainingPaymentIds,
    remainingPaymentReceived,
  } = require('../src/application/owner/check-in-payment.ts');
  const repository = new HttpSocialRepository(http);
  respond({
    data: { content: [{ actionId: 'a1' }], page: { number: 0, totalPages: 2, totalElements: 11 } },
  });
  assert.equal((await repository.moderationDecisions(0)).pages, 2);
  assert.match(requests.at(-1).url, /reports\/decisions\/me\?page=1&size=10$/);
  await repository.moderationDecisions(1);
  assert.match(requests.at(-1).url, /page=2&size=10$/);
  const social = new SocialUseCases(repository, {}, {}, {});
  const before = requests.length;
  assert.throws(() => social.appealDecision('a1', 'too short'));
  assert.throws(() => social.appealDecision('a1', 'x'.repeat(2001)));
  assert.equal(requests.length, before);
  respond({ data: null });
  await social.appealDecision('a1', '  Xin kiểm tra lại quyết định này.  ');
  assert.match(requests.at(-1).url, /social\/reports\/appeals$/);
  assert.deepEqual(JSON.parse(requests.at(-1).body), {
    actionId: 'a1',
    reason: 'Xin kiểm tra lại quyết định này.',
  });
  assert.deepEqual(
    [
      ...latestModerationDecisionIds([
        { actionId: 'new', targetType: 'POST', targetId: 'p1' },
        { actionId: 'old', targetType: 'POST', targetId: 'p1' },
        { actionId: 'other', targetType: 'COMMENT', targetId: 'p1' },
      ]),
    ],
    ['new', 'other'],
  );
  const user = { userId: 'me', fullName: 'Test', role: { name: 'PLAYER' } };
  for (const referenceType of ['CONTENT_REPORT', 'CONTENT_APPEAL'])
    assert.equal(
      notificationDestination({ referenceType, type: 'CONTENT_MODERATION' }, user),
      '/player/content-moderation',
    );
  assert.equal(isPublicPlayerRoute('/player/feed'), true);
  assert.equal(isPublicPlayerRoute('/player/content-moderation'), false);
  const now = new Date('2026-12-06T12:00:00');
  const selectedMatch = {
    sessionId: 'm1',
    status: 'VENUE_SELECTED',
    playDate: '2026-12-07',
    startTime: '18:00:00',
    endTime: '22:00:00',
    proposal: {
      designatedBookerId: 'me',
      venueId: 'v1',
      venueCourtId: 'c1',
      venueOptions: [
        { venueId: 'v1', venueCourtId: 'c1', slotStart: '19:00:00', slotEnd: '20:00:00' },
      ],
    },
  };
  let slotReads = 0;
  const slots = [
    {
      timeSlotId: 's1',
      venueCourtId: 'c1',
      date: '2026-12-07',
      startTime: '19:00',
      endTime: '20:00',
      status: 'AVAILABLE',
    },
  ];
  const venues = {
    getCourtSlots: async (court, date) => {
      assert.equal(court, 'c1');
      assert.equal(date, '2026-12-07');
      slotReads++;
      return slots;
    },
  };
  const selection = await prepareMatchVenueCheckout(selectedMatch, 'me', venues, now);
  assert.deepEqual(selection, {
    id: 'v1',
    courtId: 'c1',
    date: '2026-12-07',
    timeSlotId: 's1',
    matchmakingSessionId: 'm1',
    checkout: '1',
  });
  await assert.rejects(
    prepareMatchVenueCheckout(selectedMatch, 'opponent', venues, now),
    /phân công/,
  );
  assert.equal(slotReads, 1, 'Non-booker must not load or create bookings');
  slots[0].status = 'LOCKED';
  await assert.rejects(prepareMatchVenueCheckout(selectedMatch, 'me', venues, now), /hết chỗ/);
  assert.deepEqual(bookingDepositLine({ status: 'CANCELLED', depositAmount: 54600 }), {
    label: 'Chưa thanh toán cọc',
    amount: 0,
  });
  assert.equal(
    bookingDepositLine({ status: 'CANCELLED', depositPaymentId: 'paid', depositAmount: 54600 })
      .amount,
    54600,
  );
  for (const [sport, formats] of Object.entries(sportFormats)) {
    for (const format of formats) {
      const draft = {
        sport,
        format: format.value,
        date: '2026-12-07',
        start: '18:00',
        end: '20:00',
        timezone: 'Asia/Ho_Chi_Minh',
        skill: 'INTERMEDIATE',
        style: 'BALANCED',
        elo: 1200,
        eloDifference: 2000,
        radius: 20,
        location: { latitude: 10.8, longitude: 106.7 },
        mode: 'AI',
        partners: Array.from({ length: format.size - 1 }, (_, i) => ({
          userId: 'partner' + i,
          clubId: 'club',
        })),
      };
      const payload = buildMatchmakingRequest(user, draft, undefined, now);
      assert.equal(payload.partnerIds?.length ?? 0, format.size - 1);
      assert.equal(payload.clubId, undefined);
      if (format.size > 1) {
        assert.throws(
          () =>
            buildMatchmakingRequest(
              user,
              {
                ...draft,
                partners: [],
                representsClub: true,
                clubId: 'club',
                allowedClubIds: ['club'],
              },
              undefined,
              now,
            ),
          /đồng đội/,
        );
        assert.throws(
          () =>
            buildMatchmakingRequest(
              user,
              { ...draft, partners: draft.partners.map(() => ({ userId: 'me' })) },
              undefined,
              now,
            ),
          /đồng đội/,
        );
      }
    }
  }
  const booking = {
    remainingAmount: 200000,
    payments: [
      { paymentId: 'deposit', purpose: 'BOOKING_DEPOSIT', status: 'SUCCEEDED' },
      { paymentId: 'pending', purpose: 'BOOKING_REMAINING', status: 'PENDING' },
    ],
  };
  assert.equal(remainingPaymentReceived(booking), false);
  assert.deepEqual(pendingRemainingPaymentIds(booking, 'pending'), ['pending']);
  assert.equal(remainingPaymentReceived({ ...booking, remainingAmount: 0 }), true);
  assert.equal(remainingPaymentReceived({ ...booking, remainingPaymentId: 'paid' }), true);
  assert.equal(
    remainingPaymentReceived({
      ...booking,
      payments: [{ purpose: 'BOOKING_REMAINING', status: 'SUCCEEDED' }],
    }),
    true,
  );
  const originalFetch = global.fetch;
  let refreshes = 0,
    revocations = [];
  const client = new HttpClient();
  client.setRefreshHandler(async () => {
    refreshes++;
  });
  client.setUnauthorizedHandler((reason) => revocations.push(reason));
  global.fetch = async () =>
    new Response(JSON.stringify({ error: 'SESSION_REPLACED', message: 'Session replaced' }), {
      status: 401,
    });
  try {
    await assert.rejects(
      client.get('/venue-service/api/v1/bookings/me'),
      (error) => error.code === 'SESSION_REPLACED',
    );
    assert.equal(refreshes, 0);
    assert.deepEqual(revocations, ['SESSION_REPLACED']);
    const session = new SessionManager({
      getCurrentUser: async () => {
        throw new ApplicationError('Session replaced', 401, 'SESSION_REPLACED');
      },
      refresh: async () => {
        refreshes++;
      },
    });
    await session.boot();
    assert.equal(session.snapshot.user, null);
    assert.equal(refreshes, 0);
  } finally {
    global.fetch = originalFetch;
  }
  console.log(
    'Sync 2026-12-06: explicit rosters for every format, moderation/appeals/pagination, guest routing, replaced sessions and check-in payment contracts passed.',
  );
};
