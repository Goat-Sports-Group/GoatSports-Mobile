const assert = require('node:assert/strict');

module.exports = async ({ http, requests, respond }) => {
  const { HttpAuthRepository } = require('../src/infrastructure/repositories/auth-repository.ts');
  const { AuthUseCases } = require('../src/application/use-cases/auth-use-cases.ts');
  const {
    HttpSocialRepository,
  } = require('../src/infrastructure/repositories/social-repository.ts');
  const {
    HttpCommunityRepository,
  } = require('../src/infrastructure/repositories/community-repository.ts');
  const {
    HttpNotificationRepository,
  } = require('../src/infrastructure/repositories/notification-repository.ts');
  const {
    NotificationUseCases,
  } = require('../src/application/use-cases/notification-use-cases.ts');
  const { HttpOwnerRepository } = require('../src/infrastructure/repositories/owner-repository.ts');
  const {
    BookingUseCases,
    bookingPaymentOutcome,
  } = require('../src/application/use-cases/booking-use-cases.ts');
  const {
    HttpClientFeatureRepository,
  } = require('../src/infrastructure/repositories/client-feature-repository.ts');
  const {
    DevicePreferencesRepository,
  } = require('../src/infrastructure/storage/preferences-repository.ts');
  const { SocialUseCases } = require('../src/application/use-cases/social-use-cases.ts');
  const {
    afterLoginDestination,
    notificationDestination,
    isPublicPlayerRoute,
    playerReturnPath,
  } = require('../src/application/navigation.ts');
  const { winRatePercent } = require('../src/presentation/utils/formatters.ts');
  const last = () => requests.at(-1);
  const query = () => new URL(last().url).searchParams;
  const body = () => JSON.parse(last().body);
  const player = { userId: 'p', role: { name: 'PLAYER' }, permissions: [] };
  const owner = { userId: 'o', role: { name: 'VENUE_OWNER' }, permissions: [] };
  const finance = {
    userId: 'f',
    role: { name: 'FINANCE_STAFF' },
    permissions: ['GET_PLATFORM_FINANCE'],
  };

  let encrypted;
  const auth = new AuthUseCases(new HttpAuthRepository(http), {
    encryptMany: async (values) => {
      encrypted = values;
      return values.map((v) => `rsa:${v}`);
    },
  });
  const request = {
    username: ' owner ',
    fullName: ' Chủ sân ',
    email: ' owner@goat.test ',
    password: 'GoatTest@123',
    confirmPassword: 'GoatTest@123',
    accountType: 'VENUE_OWNER',
  };
  respond({ data: player });
  await auth.register(request);
  assert.deepEqual(encrypted, [request.password, request.confirmPassword]);
  assert.equal(body().accountType, 'VENUE_OWNER');
  assert.equal(body().username, 'owner');
  assert.equal(body().password, `rsa:${request.password}`);
  const before = requests.length;
  for (const patch of [
    { accountType: 'ADMIN' },
    { username: 'a b' },
    { username: 'ab' },
    { fullName: 'a' },
    { email: 'invalid' },
  ])
    await assert.rejects(() => auth.register({ ...request, ...patch }));
  assert.equal(requests.length, before);

  for (const path of [
    '/player/home',
    '/player/venues',
    '/player/venues/v',
    '/player/clubs/c',
    '/player/tournaments/t',
    '/player/support',
  ])
    assert.equal(isPublicPlayerRoute(path), true);
  for (const path of [
    '/player/bookings',
    '/player/feed',
    '/player/friends',
    '/player/settings',
    '/player/venues/v/private',
  ])
    assert.equal(isPublicPlayerRoute(path), false);
  assert.equal(afterLoginDestination(player, '/player/feed?post=one'), '/player/feed?post=one');
  assert.equal(afterLoginDestination(player, 'https://outside.test'), '/player/home');
  assert.equal(afterLoginDestination(owner), '/owner');
  assert.equal(
    playerReturnPath('/player/feed', { id: 'p', post: 'a b', tag: 'cầu lông' }),
    '/player/feed?post=a+b&tag=c%E1%BA%A7u+l%C3%B4ng',
  );
  for (const [referenceType, expected] of [
    ['POST', '/player/feed?post=a%2Fb'],
    ['COMMUNITY_USER', '/player/feed?author=a%2Fb'],
    ['BOOKING', '/player/bookings/a%2Fb'],
    ['CLUB', '/player/clubs/a%2Fb'],
    ['TOURNAMENT', '/player/tournaments/a%2Fb'],
    ['MATCHMAKING_SESSION', '/player/matchmaking?sessionId=a%2Fb'],
    ['CLUB_DISBANDED', '/player/clubs'],
  ])
    assert.equal(
      notificationDestination({ type: 'SYSTEM', referenceId: 'a/b', referenceType }, player),
      expected,
    );
  assert.equal(
    notificationDestination({ type: 'BOOKING', referenceId: 'b' }, owner),
    '/owner/bookings/b',
  );
  assert.equal(
    notificationDestination({ type: 'OWNER_APPLICATION', referenceId: 'a' }, finance),
    null,
  );
  assert.equal(notificationDestination({ type: 'POST' }, null), null);

  const notifications = new NotificationUseCases(new HttpNotificationRepository(http), {});
  respond({
    data: {
      result: [{ notificationId: 'n' }],
      meta: { page: 2, pageSize: 20, pages: 3, total: 45 },
    },
  });
  const result = await notifications.getNotificationPage(1, true);
  assert.equal(query().get('page'), '2');
  assert.equal(query().get('filter'), "status : 'UNREAD'");
  assert.equal(result.meta.page, 1);
  assert.equal(result.meta.total, 45);
  respond({ data: Array.from({ length: 20 }, (_, i) => ({ notificationId: `n${i}` })) });
  const fallbackPage = await notifications.getNotificationPage(0, false);
  assert.equal(fallbackPage.meta.pages, 2);
  assert.ok(fallbackPage.meta.total > 20);
  respond({ data: [] });
  assert.equal((await notifications.getNotificationPage(1, false)).meta.pages, 1);

  const social = new HttpSocialRepository(http);
  const community = new HttpCommunityRepository(http);
  respond({
    data: {
      content: [{ club: { clubId: 'c' } }],
      page: { number: 1, totalPages: 3, totalElements: 50 },
    },
  });
  const featured = await social.featuredClubs(1, {
    sports: ['TENNIS', 'BADMINTON'],
    cities: ['79', '01'],
    sport: 'TENNIS',
    city: '79',
  });
  assert.equal(query().get('page'), '1');
  assert.deepEqual(query().getAll('sport'), ['TENNIS', 'BADMINTON']);
  assert.deepEqual(query().getAll('city'), ['79', '01']);
  assert.equal(query().get('filterCity'), '79');
  assert.equal(featured.items[0].club.clubId, 'c');
  await social.clubPage(0, 'GOAT', 'TENNIS', '79');
  assert.equal(query().get('city'), '79');
  for (const [fn, suffix] of [
    [() => social.clubRequests(), '/clubs/me/requests'],
    [() => social.upcomingClubActivities(2), '/clubs/me/activities/page'],
    [() => social.clubActivityPage('a/b', 2), '/clubs/a%2Fb/activities/page'],
    [() => social.tournamentRules('a/b'), '/tournaments/a%2Fb/eligibility-rules'],
    [() => social.post('a/b'), '/posts/a%2Fb'],
    [() => social.authorStats('a/b'), '/posts/authors/a%2Fb/stats'],
    [() => social.matchModel(), '/matchmaking/model'],
  ]) {
    await fn();
    assert.ok(new URL(last().url).pathname.endsWith(suffix), last().url);
  }
  await social.friendSuggestions(20, ['TENNIS', 'BADMINTON']);
  assert.equal(query().get('offset'), '20');
  assert.equal(query().get('sports'), 'TENNIS,BADMINTON');
  await social.openPlayerCalls(true, 'TENNIS');
  assert.equal(query().get('club'), 'true');
  assert.equal(query().get('sport'), 'TENNIS');
  await social.sharePost('p', 'Nội dung', 'FRIENDS');
  assert.equal(body().visibility, 'FRIENDS');
  await social.updateMatchProposal('a/b', { status: 'BOOKED' });
  assert.equal(last().method, 'PATCH');
  assert.ok(last().url.endsWith('/sessions/a%2Fb/proposal'));
  assert.deepEqual(body(), { status: 'BOOKED' });
  await community.joinClub('c', 'Xin tham gia');
  assert.deepEqual(body(), { message: 'Xin tham gia' });
  await community.getMatchHistory(30);
  assert.equal(query().get('offset'), '30');
  await community.getRooms('p', { page: 0 });
  assert.equal(query().get('page'), '0');
  await community.getRooms('o', { page: 0, oneIndexed: true, types: ['BUSINESS'] });
  assert.equal(query().get('page'), '1');
  respond({ data: { content: [], number: 0, totalPages: 2, totalElements: 21 } });
  const feed = await social.feed(0, {});
  assert.equal(query().get('page'), '0');
  assert.equal(feed.page, 0);
  await social.comments('p', 1);
  assert.equal(query().get('page'), '1');
  await new HttpClientFeatureRepository(http).getSportProfilesOf('a/b');
  assert.ok(last().url.endsWith('/users/a%2Fb/sport-profiles'));

  const owners = new HttpOwnerRepository(http);
  const count = requests.length;
  assert.deepEqual(await owners.searchAddress('ab'), []);
  assert.equal(requests.length, count);
  await owners.searchAddress('  Đường Lê Lợi  ');
  assert.equal(query().get('query'), 'Đường Lê Lợi');
  await owners.resolveAddress('ref/one');
  assert.equal(query().get('refId'), 'ref/one');
  await owners.tournamentSummary();
  assert.ok(last().url.endsWith('/tournaments/me/summary'));
  for (const [kind, suffix] of [
    ['bookings', 'owner-bookings'],
    ['revenue', 'owner-revenue'],
    ['invoice', 'owner-bookings/b%2Fc/invoice'],
  ]) {
    await owners.previewReport(kind, { venueId: 'v', fromDate: '2026-10-01' }, 'b/c');
    assert.ok(new URL(last().url).pathname.endsWith('/preview/' + suffix));
    assert.equal(query().get('venueId'), kind === 'invoice' ? null : 'v');
  }

  // Money received does not imply a reserved court: match IDs before syncing a proposal.
  assert.equal(bookingPaymentOutcome(null, 'p'), 'unresolved');
  assert.equal(
    bookingPaymentOutcome({ status: 'CONFIRMED', depositPaymentId: 'other' }, 'p'),
    'unresolved',
  );
  assert.equal(
    bookingPaymentOutcome({ depositPaymentId: 'p', lateRefundPaymentId: 'other' }, 'p'),
    'confirmed',
  );
  assert.equal(bookingPaymentOutcome({ remainingPaymentId: 'p' }, 'p'), 'confirmed');
  assert.equal(bookingPaymentOutcome({ lateRefundPaymentId: 'p' }, 'p'), 'refunded');
  assert.deepEqual(
    await new BookingUseCases({
      getById: async () => ({ lateRefundPaymentId: 'p' }),
    }).resolvePayment('b', 'p', 1),
    { kind: 'refunded', booking: { lateRefundPaymentId: 'p' } },
  );
  assert.equal(
    (
      await new BookingUseCases({
        getById: async () => {
          throw new Error('offline');
        },
      }).resolvePayment('b', 'p', 1)
    ).kind,
    'unresolved',
  );
  const previousStorage = global.localStorage;
  let captured = false,
    uploaded = false;
  const media = new SocialUseCases(
    {},
    {},
    {
      captureImage: async () => {
        captured = true;
        return { uri: 'camera://one', fileName: 'one.jpg', contentType: 'image/jpeg' };
      },
      pickImage: async () => null,
    },
    {
      getPresignedUrl: async (_, folder) => {
        assert.equal(folder, 'chat-messages');
        return { uploadUrl: 'upload', objectKey: 'chat-messages/one.jpg' };
      },
      upload: async () => {
        uploaded = true;
      },
    },
  );
  assert.equal(await media.attachImage('chat-messages'), null);
  assert.equal(captured, false);
  assert.equal(
    (await media.attachImage('chat-messages', true)).storageKey,
    'chat-messages/one.jpg',
  );
  assert.ok(captured && uploaded);
  try {
    const values = new Map();
    global.localStorage = {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    };
    const preferences = new DevicePreferencesRepository();
    assert.equal(await preferences.loadTheme(), 'system');
    await preferences.saveTheme('dark');
    assert.equal(await new DevicePreferencesRepository().loadTheme(), 'dark');
    values.set('goat.theme', 'invalid');
    assert.equal(await preferences.loadTheme(), 'system');
  } finally {
    global.localStorage = previousStorage;
  }
  assert.equal(winRatePercent(0.625), 63);
  assert.equal(winRatePercent(null), 0);
  console.log(
    'Parity 2026-10-20: owner registration, guest/redirect guards, notification destinations, social/club pagination, friend suggestions, media context, owner preview, verified payment outcome and saved themes passed.',
  );
};
