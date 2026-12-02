const assert = require('node:assert/strict');

module.exports = async ({ http, requests, respond }) => {
  const {
    bookingMoneyLine,
    bookingTicketNote,
    bookingCountdown,
    canClaimBookingRefund,
    cancellationLabels,
  } = require('../src/presentation/utils/booking-view.ts');
  const {
    frequentPlayedVenues,
    buildPersonalAgenda,
    personalBookingTasks,
  } = require('../src/presentation/utils/personal-agenda-view.ts');
  const {
    HttpOwnerApplicationRepository,
  } = require('../src/infrastructure/repositories/owner-application-repository.ts');
  const now = new Date('2026-10-29T12:00:00').getTime();
  const booking = {
    bookingId: 'b1',
    bookingCode: 'GS1',
    venueCourtId: 'c1',
    venueId: 'v1',
    venueName: 'GOAT',
    courtName: 'Bóng đá',
    playDate: '2026-10-17',
    startTime: '14:00:00',
    endTime: '15:00:00',
    totalPrice: 300000,
    depositAmount: 90000,
    remainingAmount: 210000,
    status: 'COMPLETED',
    createdAt: '2026-10-01T12:00:00',
  };
  const cancellation = {
    cancellationId: 'c1',
    bookingId: 'b1',
    refundId: 'r1',
    status: 'REFUNDED',
    refundAmount: 45000,
    refundPercentage: 50,
    reason: 'Bận',
    reviewMode: 'AUTOMATIC',
    createdAt: '2026-10-02T12:00:00',
  };
  // A ticket shows the deposit or actual refund; the venue total must never replace either.
  assert.equal(bookingMoneyLine(booking).amount, 90000);
  for (const status of Object.keys(cancellationLabels)) {
    const value = bookingMoneyLine({
      ...booking,
      status: 'REFUND_PENDING',
      cancellation: { ...cancellation, status },
    });
    assert.equal(value.amount, 45000);
    assert.equal(value.label, cancellationLabels[status]);
  }
  assert.equal(
    bookingMoneyLine({ ...booking, cancellation: { ...cancellation, refundAmount: 0 } }).amount,
    undefined,
  );
  assert.match(
    bookingMoneyLine({ ...booking, cancellation: { ...cancellation, refundAmount: 0 } }).label,
    /không hoàn cọc/,
  );
  assert.equal(bookingMoneyLine({ ...booking, status: 'NO_SHOW', cancellation }).amount, 90000);
  for (const status of ['REFUND_AWAITING_CLAIM', 'REFUND_AWAITING_BANK_ACCOUNT', 'REFUND_FAILED']) {
    assert.equal(canClaimBookingRefund({ ...cancellation, status }), true);
    assert.equal(canClaimBookingRefund({ ...cancellation, status, refundId: undefined }), false);
  }
  for (const status of [
    'PENDING',
    'APPROVED',
    'REJECTED',
    'REFUND_PROCESSING',
    'REFUND_MANUAL_REVIEW',
    'REFUNDED',
  ])
    assert.equal(canClaimBookingRefund({ ...cancellation, status }), false);
  for (const status of ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'])
    assert.equal(bookingTicketNote({ ...booking, status, qrCode: 'ticket' }), null);
  for (const status of [
    'PENDING_PAYMENT',
    'CANCELLED',
    'EXPIRED',
    'REFUND_PENDING',
    'REFUNDED',
    'NO_SHOW',
  ])
    assert.ok(bookingTicketNote({ ...booking, status, qrCode: 'old-ticket' }));
  assert.equal(
    bookingCountdown({ ...booking, status: 'CONFIRMED', playDate: '2026-10-30' }, now),
    'Ngày mai',
  );
  assert.equal(bookingCountdown({ ...booking, playDate: '2026-10-30' }, now), '');

  const fiveTickets = [
    booking,
    { ...booking, bookingId: 'b2', status: 'REFUNDED' },
    { ...booking, bookingId: 'b3', status: 'CANCELLED' },
    { ...booking, bookingId: 'b4', status: 'REFUNDED' },
    { ...booking, bookingId: 'b5', status: 'CANCELLED' },
  ];
  assert.equal(frequentPlayedVenues(fiveTickets, now)[0].count, 1);
  assert.equal(
    frequentPlayedVenues([{ ...booking, status: 'CONFIRMED', playDate: '2026-10-30' }], now).length,
    0,
  );
  const frequent = frequentPlayedVenues(
    [
      ...Array.from({ length: 5 }, () => booking),
      { ...booking, venueId: 'v2', playDate: '2026-10-28' },
    ],
    now,
  );
  assert.equal(frequent[0].id, 'v2'); // Same ordering as web: most recently played, not highest count.
  const upcoming = { ...booking, status: 'CONFIRMED', playDate: '2026-10-30' };
  const match = {
    sessionId: 'm1',
    status: 'CONFIRMED',
    playDate: '2026-10-30',
    startTime: '14:00:00',
    endTime: '15:00:00',
    participants: [{ participantId: 'u1', participantProfileId: 'pf1', name: 'Bạn' }],
    proposal: { bookingId: 'b1', offlineBooking: true },
  };
  const agenda = buildPersonalAgenda({
    bookings: [...fiveTickets, upcoming],
    activities: [],
    tournaments: [
      {
        tournamentId: 'old',
        name: 'Giải cũ',
        status: 'IN_PROGRESS',
        startDate: '2026-10-01',
        endDate: '2026-10-02',
      },
      {
        tournamentId: 'draft',
        name: 'Nháp',
        status: 'DRAFT',
        startDate: '2026-11-01',
        endDate: '2026-11-02',
      },
    ],
    match,
    now,
  });
  assert.deepEqual(
    agenda.map((item) => item.key),
    ['match:m1'],
  ); // Linked AI booking is not duplicated.
  assert.equal(
    buildPersonalAgenda({
      bookings: [],
      activities: [],
      tournaments: [],
      match: { ...match, playDate: '2026-10-01' },
      now,
    }).length,
    0,
  );
  const pending = { ...booking, status: 'PENDING_PAYMENT', holdExpiresAt: '2026-10-01T12:00:00' };
  assert.equal(personalBookingTasks([pending], undefined, 'u1', now).length, 0);
  assert.equal(
    personalBookingTasks(
      [{ ...pending, holdExpiresAt: '2026-10-30T12:00:00' }],
      undefined,
      'u1',
      now,
    )[0].route,
    '/player/bookings/b1',
  );
  assert.match(
    personalBookingTasks([], { ...match, status: 'PROPOSED' }, 'u1', now)[0].title,
    /phản hồi/,
  );
  assert.equal(
    personalBookingTasks(
      [],
      { ...match, status: 'ACCEPTED_BY_ONE', acceptances: [{ participantProfileId: 'pf1' }] },
      'u1',
      now,
    ).length,
    0,
  );
  const ended = { ...match, playDate: '2026-10-28' };
  assert.match(personalBookingTasks([], ended, 'u1', now)[0].title, /Nhập tỷ số/);
  assert.equal(
    personalBookingTasks([], { ...ended, resultClaims: [{ submittedBy: 'u1' }] }, 'u1', now).length,
    0,
  );

  respond(null);
  const applications = new HttpOwnerApplicationRepository(http);
  await applications.markViewed('a/1');
  assert.equal(requests.at(-1).method, 'PUT');
  assert.ok(
    new URL(requests.at(-1).url).pathname.endsWith(
      '/venue-service/api/v1/admin/owner-applications/a%2F1/viewed',
    ),
  );
  await applications.approve('a/1');
  assert.ok(new URL(requests.at(-1).url).pathname.endsWith('/a%2F1/approve'));
  assert.deepEqual(JSON.parse(requests.at(-1).body), {});
  await applications.reject('a/1', 'Thiếu giấy tờ');
  assert.ok(new URL(requests.at(-1).url).pathname.endsWith('/a%2F1/reject'));
  assert.deepEqual(JSON.parse(requests.at(-1).body), { rejectReason: 'Thiếu giấy tờ' });
  const originalFetch = global.fetch;
  const {
    HttpCommunityRepository,
  } = require('../src/infrastructure/repositories/community-repository.ts');
  const { CommunityUseCases } = require('../src/application/use-cases/community-use-cases.ts');
  const { chatPresenceLabel } = require('../src/presentation/utils/chat-presence-view.ts');
  const community = new CommunityUseCases(new HttpCommunityRepository(http));
  respond({ data: [{ userId: 'p/2', online: true }] });
  await community.getPresence(['p/2', 'p3', 'p/2', '']);
  assert.deepEqual(new URL(requests.at(-1).url).searchParams.getAll('userIds'), ['p/2', 'p3']);
  assert.ok(new URL(requests.at(-1).url).pathname.endsWith('/social/presence'));
  const beforeEmpty = requests.length;
  assert.deepEqual(await community.getPresence([]), []);
  assert.equal(requests.length, beforeEmpty);
  assert.equal(chatPresenceLabel({ online: true }, now), 'Đang hoạt động');
  assert.equal(chatPresenceLabel({ online: false, lastSeenAt: 'bad-date' }, now), 'Ngoại tuyến');
  assert.equal(
    chatPresenceLabel({ online: false, lastSeenAt: new Date(now - 5 * 60000).toISOString() }, now),
    'Hoạt động 5 phút trước',
  );
  assert.equal(
    chatPresenceLabel(
      { online: false, lastSeenAt: new Date(now - 3 * 3600000).toISOString() },
      now,
    ),
    'Hoạt động 3 giờ trước',
  );
  assert.equal(
    chatPresenceLabel(
      { online: false, lastSeenAt: new Date(now - 2 * 86400000).toISOString() },
      now,
    ),
    'Hoạt động 2 ngày trước',
  );
  try {
    for (const payload of [{ error: 'BANK_ACCOUNT_REQUIRED' }, { code: 'BANK_ACCOUNT_REQUIRED' }]) {
      global.fetch = async () =>
        new Response(JSON.stringify({ ...payload, message: 'Liên kết ngân hàng' }), {
          status: 400,
        });
      await assert.rejects(
        () => http.post('/payment-service/api/v1/refunds/r1/claim', {}),
        (error) => error.code === 'BANK_ACCOUNT_REQUIRED',
      );
    }
  } finally {
    global.fetch = originalFetch;
  }
  console.log(
    'Booking parity: deposit/refund money, QR, claim gating, personal agenda/tasks and owner application API passed.',
  );
};
