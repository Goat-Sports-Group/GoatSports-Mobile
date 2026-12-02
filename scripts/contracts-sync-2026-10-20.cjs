const assert = require('node:assert/strict');

module.exports = async function syncContracts({ http, requests, respond }) {
  const { HttpAuthRepository } = require('../src/infrastructure/repositories/auth-repository.ts');
  const { AuthUseCases } = require('../src/application/use-cases/auth-use-cases.ts');
  const { ApplicationError } = require('../src/application/errors.ts');
  const { HttpClient } = require('../src/infrastructure/http/http-client.ts');
  const {
    accountStatusFrom,
    blockedStatusFromQuery,
  } = require('../src/application/account-appeals.ts');
  const {
    HttpPlatformRepository,
  } = require('../src/infrastructure/repositories/platform-repository.ts');
  const { PlatformUseCases } = require('../src/application/use-cases/platform-use-cases.ts');
  const {
    HttpOperationsRepository,
  } = require('../src/infrastructure/repositories/operations-repository.ts');
  const {
    HttpNotificationRepository,
  } = require('../src/infrastructure/repositories/notification-repository.ts');
  const {
    NotificationUseCases,
  } = require('../src/application/use-cases/notification-use-cases.ts');
  const { HttpVenueRepository } = require('../src/infrastructure/repositories/venue-repository.ts');
  const { VenueUseCases } = require('../src/application/use-cases/venue-use-cases.ts');
  const {
    DeviceHomeLocationStore,
  } = require('../src/infrastructure/storage/home-location-store.ts');
  const { validCoordinates, coarseAccuracyKm } = require('../src/application/home-location.ts');
  const { assistantDestination } = require('../src/presentation/utils/assistant-links.ts');
  const {
    analyticsRange,
    changeOf,
    heatLevel,
  } = require('../src/presentation/utils/community-analytics.ts');
  const { canOpenPlatformRoute } = require('../src/application/workspaces.ts');
  const last = () => requests.at(-1);
  const body = () => JSON.parse(last().body);
  const query = () => new URL(last().url).searchParams;
  const auth = new AuthUseCases(new HttpAuthRepository(http), {});
  respond({ data: null });
  await auth.submitAccountAppeal({
    appealToken: 'one-use-token',
    subject: ' Mở khóa ',
    message: ' Xin kiểm tra tài khoản bị khóa. ',
  });
  assert.ok(last().url.endsWith('/auth-service/api/v1/auth/account-appeals'));
  assert.equal(last().method, 'POST');
  assert.deepEqual(body(), {
    appealToken: 'one-use-token',
    subject: 'Mở khóa',
    message: 'Xin kiểm tra tài khoản bị khóa.',
  });
  const before = requests.length;
  for (const patch of [
    { appealToken: '' },
    { subject: '' },
    { subject: 'a'.repeat(151) },
    { message: 'ngắn' },
    { message: 'a'.repeat(4001) },
  ]) {
    assert.throws(
      () =>
        auth.submitAccountAppeal({
          appealToken: 'token',
          subject: 'Mở khóa',
          message: 'Xin kiểm tra tài khoản.',
          ...patch,
        }),
      ApplicationError,
    );
  }
  assert.equal(requests.length, before);

  // Real HTTP error parsing must retain the backend-issued capability, without creating a session or retrying it through refresh.
  const originalFetch = global.fetch;
  try {
    global.fetch = async () =>
      new Response(
        JSON.stringify({
          error: 'ACCOUNT_BLOCKED',
          message: 'Tài khoản bị khóa',
          data: { email: 'blocked@goat.test', appealToken: 'token', appealTtlMinutes: 15 },
        }),
        { status: 403 },
      );
    await assert.rejects(
      () => new HttpAuthRepository(http).login({ username: 'blocked', password: 'rsa-password' }),
      (error) => {
        assert.deepEqual(accountStatusFrom(error), {
          code: 'ACCOUNT_BLOCKED',
          email: 'blocked@goat.test',
          fullName: undefined,
          appealToken: 'token',
          appealTtlMinutes: 15,
        });
        return true;
      },
    );
    let count = 0;
    let refreshes = 0;
    const failureHttp = new HttpClient();
    failureHttp.setRefreshHandler(async () => {
      refreshes++;
    });
    const expiredAuth = new AuthUseCases(new HttpAuthRepository(failureHttp), {});
    global.fetch = async () => {
      count++;
      return new Response(JSON.stringify({ error: 'TOKEN_EXPIRED', data: null }), { status: 401 });
    };
    await assert.rejects(() =>
      expiredAuth.submitAccountAppeal({
        appealToken: 'expired',
        subject: 'Mở khóa',
        message: 'Xin kiểm tra tài khoản.',
      }),
    );
    assert.equal(count, 1);
    assert.equal(refreshes, 0);
  } finally {
    global.fetch = originalFetch;
  }
  assert.deepEqual(
    accountStatusFrom(
      new ApplicationError('Inactive', 403, 'ACCOUNT_INACTIVE', {
        email: 'a@b.test',
        codeSent: false,
      }),
    ),
    { code: 'ACCOUNT_INACTIVE', email: 'a@b.test', codeSent: false },
  );
  assert.equal(
    accountStatusFrom(
      new ApplicationError('Wrong password', 401, 'ACCOUNT_BLOCKED', {
        email: 'a@b.test',
        appealToken: 't',
      }),
    ),
    null,
  );
  assert.equal(
    accountStatusFrom(
      new ApplicationError('Blocked', 403, 'ACCOUNT_BLOCKED', { email: 'a@b.test' }),
    ),
    null,
  );
  assert.equal(blockedStatusFromQuery({ account: 'blocked', email: 'a@b.test' }), null);
  assert.equal(
    blockedStatusFromQuery({ account: 'blocked', email: 'a@b.test', appealToken: 't' }).appealToken,
    't',
  );

  const platform = new PlatformUseCases(new HttpPlatformRepository(http));
  respond({
    data: {
      meta: { page: 1, pageSize: 20, pages: 2, total: 21 },
      result: [{ appealId: 'a', status: 'NEW' }],
    },
  });
  const inbox = await platform.workspace.accountAppeals('NEW', 0);
  assert.equal(query().get('page'), '1');
  assert.equal(query().get('size'), '20');
  assert.equal(query().get('status'), 'NEW');
  assert.equal(inbox.meta.page, 0);
  assert.equal(inbox.meta.total, 21);
  assert.equal(inbox.result[0].appealId, 'a');
  await platform.workspace.accountAppeals(null, 1);
  assert.equal(query().get('page'), '2');
  assert.equal(query().has('status'), false);
  respond({ data: { count: 121 } });
  assert.equal(await platform.workspace.unreadAccountAppeals(), 121);
  assert.ok(last().url.endsWith('/admin/account-appeals/unread-count'));
  respond({ data: { appealId: 'a', status: 'READ', accountStatus: 'BLOCKED' } });
  assert.equal((await platform.workspace.openAccountAppeal('a/1')).accountStatus, 'BLOCKED');
  assert.ok(last().url.endsWith('/admin/account-appeals/a%2F1'));
  await platform.replyAccountAppeal('a', ' Đã mở khóa. ', false);
  assert.ok(last().url.endsWith('/admin/account-appeals/a/reply'));
  assert.deepEqual(body(), { message: 'Đã mở khóa.', resolve: false });
  await platform.workspace.changeAccountAppealStatus('a', 'RESOLVED');
  assert.equal(last().method, 'PUT');
  assert.ok(last().url.endsWith('/admin/account-appeals/a/status'));
  assert.deepEqual(body(), { status: 'RESOLVED' });
  const beforeReply = requests.length;
  assert.throws(() => platform.replyAccountAppeal('a', ' ', true));
  assert.throws(() => platform.replyAccountAppeal('a', 'x'.repeat(4001), true));
  assert.equal(requests.length, beforeReply);
  for (const [permissions, path, expected] of [
    [[], '/account-appeals', false],
    [['GET_USERS'], '/account-appeals', true],
    [['GET_USERS'], '/community-analytics', false],
    [['GET_PLATFORM_STATS'], '/community-analytics', true],
  ])
    assert.equal(canOpenPlatformRoute({ role: { name: 'STAFF' }, permissions }, path), expected);
  assert.equal(
    canOpenPlatformRoute(
      { role: { name: 'PLAYER' }, permissions: ['GET_USERS'] },
      '/account-appeals',
    ),
    false,
  );

  const operations = new HttpOperationsRepository(http);
  respond({ data: { totals: { posts: 7 }, previous: { posts: 0 }, byDay: [], heatmap: [] } });
  assert.equal((await operations.socialStats('2026-10-14', '2026-10-20')).totals.posts, 7);
  assert.equal(new URL(last().url).pathname, '/social-service/api/v1/admin/stats/social');
  assert.equal(query().get('fromDate'), '2026-10-14');
  assert.equal(query().get('toDate'), '2026-10-20');
  assert.deepEqual(analyticsRange(7, new Date(2026, 9, 20, 12)), {
    fromDate: '2026-10-14',
    toDate: '2026-10-20',
  });
  assert.equal(changeOf(3, 0), null);
  assert.equal(changeOf(0, 0), 'Như kỳ trước');
  assert.equal(heatLevel(0, 0), 0);
  assert.equal(heatLevel(1, 1000), 1);
  assert.equal(heatLevel(1000, 1000), 5);
  respond({ data: [] });
  await new NotificationUseCases(new HttpNotificationRepository(http), {}).getNotifications();
  assert.equal(query().get('page'), '1');

  assert.deepEqual(
    assistantDestination('/venues?sportType=BADMINTON&city=H%E1%BB%93+Ch%C3%AD+Minh'),
    { pathname: '/player/venues', params: { sportType: 'BADMINTON', city: 'Hồ Chí Minh' } },
  );
  assert.deepEqual(assistantDestination('/client/venues/v?date=2026-10-20'), {
    pathname: '/player/venues/[id]',
    params: { date: '2026-10-20', id: 'v' },
  });
  assert.equal(assistantDestination('javascript:alert(1)'), null);
  assert.equal(assistantDestination('//outside.test'), null);
  assert.equal(assistantDestination('/unknown'), null);
  assert.equal(assistantDestination('/venues/%broken'), null);
  const venues = new VenueUseCases(new HttpVenueRepository(http));
  respond({
    data: [{ latitude: 10.77, longitude: 106.7, title: 'Quận 1', address: 'TP Hồ Chí Minh' }],
  });
  assert.equal((await venues.searchLocations(' Quận 1 '))[0].latitude, 10.77);
  assert.equal(query().get('query'), 'Quận 1');
  assert.equal(last().credentials, 'omit');
  respond({ data: { address: 'Quận 1' } });
  assert.equal((await venues.reverseGeocode(10.77, 106.7)).address, 'Quận 1');
  assert.ok(last().url.includes('/venues/geocoding/reverse?'));
  assert.equal(query().get('latitude'), '10.77');
  assert.throws(() => venues.searchLocations(' '));
  assert.throws(() => venues.reverseGeocode(91, 106));
  assert.equal(validCoordinates({ latitude: 10, longitude: 181 }), false);
  assert.equal(coarseAccuracyKm(null), null);
  assert.equal(coarseAccuracyKm(1500), null);
  assert.equal(coarseAccuracyKm(20000), 20);
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    let stored = 'broken-json';
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => stored,
        setItem: (_key, value) => {
          stored = value;
        },
      },
    });
    const store = new DeviceHomeLocationStore();
    assert.equal(await store.load(), null);
    const point = { latitude: 10.77, longitude: 106.7, label: 'Vị trí đã chọn' };
    await store.save(point);
    assert.deepEqual(await store.load(), point);
    stored = JSON.stringify({ ...point, latitude: 91 });
    assert.equal(await store.load(), null);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Storage disabled');
      },
    });
    assert.equal(await store.load(), null);
    await store.save(point);
  } finally {
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else delete globalThis.localStorage;
  }
  console.log(
    'Sync 2026-10-20: account status/appeals, community analytics, training links, location and notification contracts passed.',
  );
};
