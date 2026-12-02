const assert = require('node:assert/strict');
const { setImmediate } = require('node:timers');
const tick = () => new Promise(setImmediate);

module.exports = async ({ http, requests, respond }) => {
  const {
    HttpExternalVenueRepository,
  } = require('../src/infrastructure/repositories/external-venue-repository.ts');
  const {
    ExternalVenueUseCases,
  } = require('../src/application/use-cases/external-venue-use-cases.ts');
  const { HttpUserRepository } = require('../src/infrastructure/repositories/user-repository.ts');
  const { UserUseCases } = require('../src/application/use-cases/user-use-cases.ts');
  const {
    HttpNotificationRepository,
  } = require('../src/infrastructure/repositories/notification-repository.ts');
  const {
    NotificationUseCases,
  } = require('../src/application/use-cases/notification-use-cases.ts');
  const { SessionManager } = require('../src/application/session-manager.ts');
  const { ApplicationError } = require('../src/application/errors.ts');
  const { HttpClient } = require('../src/infrastructure/http/http-client.ts');
  const {
    StompNotificationStream,
  } = require('../src/infrastructure/websocket/stomp-notification-stream.ts');
  const {
    afterLoginDestination,
    notificationDestination,
    isPublicPlayerRoute,
  } = require('../src/application/navigation.ts');
  const { blockedStatusFromQuery } = require('../src/application/account-appeals.ts');
  const { deletionBlocker, isDeletingAccount } = require('../src/application/account-deletion.ts');
  const { matchProgress, canSubmitMatchResult } = require('../src/application/match-progress.ts');
  const {
    HttpSocialRepository,
  } = require('../src/infrastructure/repositories/social-repository.ts');
  const { SocialUseCases } = require('../src/application/use-cases/social-use-cases.ts');
  const { decodePlusCode, recoverPlusCode } = require('../src/application/plus-code.ts');
  const last = () => requests.at(-1);
  const url = () => new URL(last().url);
  const body = () => JSON.parse(last().body);
  const repo = new HttpExternalVenueRepository(http);
  const cases = new ExternalVenueUseCases(repo, 'https://client.example/');
  const area = { south: 10.7, west: 106.6, north: 10.8, east: 106.8 };
  const venue = {
    externalVenueId: 'e/1',
    name: 'Sân A',
    sportTypes: ['TENNIS'],
    latitude: 10.75,
    longitude: 106.7,
    source: 'OSM',
  };
  respond({ data: [venue] });
  assert.deepEqual(await cases.search({ ...area, keyword: 'sân', sportType: 'TENNIS' }), [venue]);
  assert.equal(url().pathname, '/venue-service/api/v1/venues/external');
  assert.equal(url().searchParams.get('west'), '106.6');
  assert.equal(url().searchParams.get('keyword'), 'sân');
  assert.equal(last().credentials, 'omit');
  const before = requests.length;
  for (const patch of [{ north: 15 }, { east: 100 }, { south: NaN }, { west: -181 }])
    assert.throws(() => cases.search({ ...area, ...patch }));
  assert.throws(() => cases.importArea({ ...area, region: ' ' }));
  assert.throws(() => cases.suggest({ ...venue, name: 'A', sportTypes: [] }));
  assert.equal(requests.length, before);
  respond({ data: venue });
  assert.equal((await repo.get('e/1')).name, venue.name);
  assert.ok(url().pathname.endsWith('/external/e%2F1'));
  await repo.demand('e/1', false);
  assert.equal(last().credentials, 'omit');
  await repo.demand('e/1', true);
  assert.equal(last().credentials, 'include');
  await repo.want('e/1', true);
  assert.equal(last().method, 'PUT');
  assert.equal(last().body, 'null');
  await repo.want('e/1', false);
  assert.equal(last().method, 'DELETE');
  respond({ data: { suggestionId: 'suggestion' } });
  await cases.suggest({
    ...venue,
    name: ' Sân A ',
    sportTypes: ['TENNIS', 'TENNIS'],
    address: ' A ',
    phone: ' ',
    note: ' N ',
  });
  assert.equal(url().pathname, '/venue-service/api/v1/venues/external/suggestions');
  assert.equal(body().name, 'Sân A');
  assert.deepEqual(body().sportTypes, ['TENNIS']);
  assert.equal(body().phone, null);
  await cases.importArea({ ...area, region: ' Quận 1 ' });
  assert.equal(url().pathname, '/venue-service/api/v1/admin/external-venues/import');
  assert.equal(body().region, 'Quận 1');
  respond({ data: null });
  assert.equal(await repo.importStatus(), null);
  respond({ data: [{ region: 'Quận 1', venueCount: 3 }] });
  assert.equal((await repo.regions())[0].venueCount, 3);
  respond({ data: { result: [venue], meta: { total: 21, pages: 2 } } });
  assert.equal((await repo.regionVenues('TP. Hồ Chí Minh', 1)).total, 21);
  assert.equal(url().searchParams.get('region'), 'TP. Hồ Chí Minh');
  assert.equal(url().searchParams.get('page'), '1');
  assert.equal(url().searchParams.get('size'), '20');
  await repo.suggestions(0);
  assert.equal(url().searchParams.get('page'), '0');
  assert.ok(url().pathname.endsWith('/suggestions'));
  await repo.potential(2);
  assert.ok(url().pathname.endsWith('/potential'));
  assert.equal(url().searchParams.get('page'), '2');
  respond({ data: { pending: 5 } });
  assert.equal(await repo.suggestionCount(), 5);
  await repo.approve('s/1');
  assert.ok(url().pathname.endsWith('/suggestions/s%2F1/approve'));
  assert.equal(last().method, 'POST');
  await repo.reject('s/1', 'Trùng sân');
  assert.deepEqual(body(), { reason: 'Trùng sân' });
  await repo.recordInvite('e/1');
  assert.ok(url().pathname.endsWith('/e%2F1/invites'));
  respond({ data: { deleted: 4 } });
  assert.equal(await repo.deleteRegion('Khu A'), 4);
  assert.equal(url().searchParams.get('region'), 'Khu A');
  assert.equal(last().method, 'DELETE');
  respond({ data: null });
  assert.equal(await repo.claimReview('a/1'), null);
  assert.ok(url().pathname.endsWith('/owner-applications/a%2F1/external-venue-claim'));
  assert.equal(cases.claimUrl('e/1'), 'https://client.example/claim/e%2F1');
  assert.throws(() => new ExternalVenueUseCases(repo).claimUrl('a'));
  const full = decodePlusCode('7P4F65R8+V65');
  const short = recoverPlusCode('65R8+V65', 12.24, 109.16);
  assert.ok(Math.abs(short.latitude - full.latitude) < 1e-7);
  assert.ok(Math.abs(short.longitude - full.longitude) < 1e-7);
  const requestCount = requests.length;
  assert.deepEqual(await cases.locateAddress('7P4F65R8+V65'), full);
  assert.equal(requests.length, requestCount);
  respond({ data: [{ latitude: 12.24, longitude: 109.16 }] });
  assert.deepEqual(await cases.locateAddress('65R8+V65, Nha Trang'), short);
  assert.equal(url().searchParams.get('query'), 'Nha Trang');

  const users = new UserUseCases(new HttpUserRepository(http), {}, {}, {});
  respond({ data: { blockers: ['OPEN_BOOKINGS', 'CLUB_OWNER'] } });
  assert.deepEqual(await users.getDeletionBlockers(), ['OPEN_BOOKINGS', 'CLUB_OWNER']);
  assert.ok(url().pathname.endsWith('/users/me/deletion'));
  await users.sendDeletionCode();
  assert.ok(url().pathname.endsWith('/users/me/deletion/code'));
  assert.equal(last().method, 'POST');
  const count = requests.length;
  assert.throws(() => users.requestDeletion('12345', 'XÓA'));
  assert.throws(() => users.requestDeletion('123456', 'XOA'));
  assert.equal(requests.length, count);
  respond({ data: { purgeAt: '2026-11-28T12:00:00Z' } });
  assert.equal(await users.requestDeletion(' 123456 ', ' xóa '), '2026-11-28T12:00:00Z');
  assert.deepEqual(body(), { code: '123456' });
  assert.equal(deletionBlocker('REFUND_IN_PROGRESS').route, '/player/banking');
  assert.equal(deletionBlocker('NEW_BLOCKER').route, '/player/support');
  assert.equal(isDeletingAccount('PENDING_DELETION'), true);
  assert.equal(isDeletingAccount('DELETED'), true);
  assert.equal(isDeletingAccount('BLOCKED'), false);
  const owner = { role: { name: 'VENUE_OWNER' } };
  const player = { role: { name: 'PLAYER' } };
  assert.equal(
    afterLoginDestination(owner, '/owner/applications?claim=e1'),
    '/owner/applications?claim=e1',
  );
  assert.equal(afterLoginDestination(player, '/owner/applications?claim=e1'), '/player/home');
  assert.equal(afterLoginDestination(owner, '//outside.example/owner/'), '/owner');
  assert.equal(afterLoginDestination(owner, '/owner/\\outside.example'), '/owner');
  assert.equal(isPublicPlayerRoute('/player/claim/e1'), true);
  assert.equal(
    notificationDestination({ type: 'VENUE', referenceId: 'v1' }, player),
    '/player/venues/v1',
  );
  assert.deepEqual(
    blockedStatusFromQuery({ account: 'inactive', email: 'a@b.test', codeSent: 'true' }),
    { code: 'ACCOUNT_INACTIVE', email: 'a@b.test', codeSent: true },
  );

  const match = {
    status: 'CONFIRMED',
    playDate: '2026-10-29',
    endTime: '20:00',
    proposal: { offlineBooking: true },
  };
  assert.equal(matchProgress(match).steps.length, 5);
  assert.equal(matchProgress(match).steps.includes('Check-in'), false);
  assert.equal(matchProgress(match).current, 4);
  assert.equal(canSubmitMatchResult(match, Date.parse('2026-10-29T19:59:00')), false);
  assert.equal(canSubmitMatchResult(match, Date.parse('2026-10-29T20:00:00')), true);
  assert.equal(
    canSubmitMatchResult({ ...match, proposal: {} }, Date.parse('2026-10-29T21:00:00')),
    false,
  );
  assert.equal(
    canSubmitMatchResult(
      { ...match, resultDeadlineAt: '2026-10-29T21:00:00' },
      Date.parse('2026-10-29T21:01:00'),
    ),
    false,
  );
  assert.equal(matchProgress({ ...match, status: 'COMPLETED' }).step, 4);
  const social = new SocialUseCases(new HttpSocialRepository(http), {}, {}, {});
  const callVenue = {
    kind: 'EXTERNAL',
    venueId: 'e1',
    name: 'Sân A',
    latitude: 10.75,
    longitude: 106.7,
  };
  respond({ data: {} });
  await social.savePost(null, {
    content: 'Tìm bạn chơi',
    playerCall: {
      sport: 'TENNIS',
      playFormat: null,
      playDate: '2026-11-01',
      startTime: '18:00',
      endTime: '20:00',
      location: 'Sân A',
      slots: 1,
      skillNote: null,
      clubId: null,
      venue: callVenue,
    },
  });
  assert.deepEqual(body().playerCall.venue, callVenue);
  await new HttpSocialRepository(http).selectVenue('m1', 'e1');
  assert.deepEqual(body(), { venueId: 'e1' });

  const repository = new HttpNotificationRepository(http);
  respond({ data: { items: [], hasMore: false } });
  await repository.getSince('2026-10-29T10:00:00', 'n/1');
  assert.equal(url().pathname, '/notification-service/api/v1/notifications/since');
  assert.equal(url().searchParams.get('afterId'), 'n/1');

  // Both live delivery and pages with identical timestamps must produce one notification per ID.
  const n = (id) => ({ notificationId: id, createdAt: '2026-10-29T10:00:00', receiverId: 'p' });
  let live, reconnected;
  let pages = [
    { items: [n('n0'), n('n1')], hasMore: true },
    { items: [n('n2')], hasMore: false },
  ];
  const cursors = [],
    delivered = [];
  const notifications = new NotificationUseCases(
    {
      getNotifications: async () => [n('n0')],
      getSince: async (after, afterId) => {
        cursors.push({ after, afterId });
        return pages.shift() ?? { items: [], hasMore: false };
      },
    },
    {
      connect() {},
      disconnect() {},
      subscribe(listener) {
        live = listener;
        return () => {};
      },
      onConnected(listener) {
        reconnected = listener;
        return () => {};
      },
    },
  );
  notifications.subscribe((item, replayed) => delivered.push([item.notificationId, replayed]));
  notifications.connectRealtime('p', false);
  await tick();
  assert.deepEqual(delivered, [
    ['n1', true],
    ['n2', true],
  ]);
  assert.equal(cursors[1].afterId, 'n1');
  live(n('n2'));
  live(n('n3'));
  live(n('n3'));
  assert.deepEqual(delivered.at(-1), ['n3', false]);
  pages = [{ items: [n('n4')], hasMore: false }];
  reconnected();
  await tick();
  assert.deepEqual(delivered.at(-1), ['n4', true]);
  assert.equal(delivered.length, 4);
  let staleResolve;
  pages = [];
  notifications.repository.getSince = () =>
    new Promise((resolve) => {
      staleResolve = resolve;
    });
  const stale = notifications.catchUp();
  await tick();
  notifications.disconnectRealtime();
  staleResolve({ items: [n('stale')], hasMore: false });
  await stale;
  assert.equal(
    delivered.some(([id]) => id === 'stale'),
    false,
  );

  // Session revocation must subscribe independently of the admin notification topic.
  const originalSocket = global.WebSocket;
  let socket;
  class FakeSocket {
    static OPEN = 1;
    sent = [];
    readyState = 1;
    constructor() {
      socket = this;
    }
    send(data) {
      this.sent.push(data);
    }
    close() {
      this.onclose?.();
    }
  }
  global.WebSocket = FakeSocket;
  const stream = new StompNotificationStream({ get: async () => ({}) });
  const revoked = [],
    received = [];
  const off = stream.onSessionRevoked((reason) => revoked.push(reason));
  stream.subscribe((item) => received.push(item));
  try {
    stream.connect('owner-1', true);
    await tick();
    socket.onopen();
    socket.onmessage({ data: 'CONNECTED\n\n\0' });
    assert.ok(
      socket.sent.some((frame) => frame.includes('destination:/topic/admin/notifications')),
    );
    assert.ok(
      socket.sent.some((frame) => frame.includes('destination:/topic/user/session/owner-1')),
    );
    socket.onmessage({
      data: 'MESSAGE\ndestination:/topic/user/session/owner-1\n\n{"type":"SESSION_RE',
    });
    socket.onmessage({ data: 'VOKED","reason":"ACCOUNT_BLOCKED"}\0' });
    assert.deepEqual(revoked, ['ACCOUNT_BLOCKED']);
    socket.onmessage({
      data: 'MESSAGE\ndestination:/topic/user/session/someone-else\n\n{"type":"SESSION_REVOKED","reason":"ACCOUNT_INACTIVE"}\0',
    });
    assert.equal(revoked.length, 1);
    const frame = `MESSAGE\ndestination:/topic/admin/notifications\n\n${JSON.stringify(n('ws1'))}\0`;
    socket.onmessage({ data: frame + frame });
    assert.equal(received.length, 1);
  } finally {
    off();
    stream.disconnect();
    global.WebSocket = originalSocket;
  }

  let restore;
  const session = new SessionManager({
    getCurrentUser: () =>
      new Promise((resolve) => {
        restore = resolve;
      }),
    logout: async () => {},
  });
  const boot = session.boot();
  await session.logout('ACCOUNT_BLOCKED');
  restore(player);
  await boot;
  assert.equal(session.snapshot.user, null);
  assert.equal(session.snapshot.logoutReason, 'ACCOUNT_BLOCKED');
  const restored = new SessionManager({
    login: async () => ({ ...player, accountRestored: true }),
    getCurrentUser: async () => ({ ...player }),
  });
  assert.equal((await restored.login('p', 'pass')).accountRestored, true);
  const denied = new SessionManager({
    login: async () => player,
    getCurrentUser: async () => {
      throw new ApplicationError('Khóa', 401, 'ACCOUNT_BLOCKED');
    },
  });
  await assert.rejects(() => denied.login('p', 'pass'));
  assert.equal(denied.snapshot.user, null);

  const originalFetch = global.fetch;
  const client = new HttpClient();
  let refreshCount = 0;
  const reasons = [];
  client.setRefreshHandler(async () => {
    refreshCount++;
  });
  client.setUnauthorizedHandler((reason) => reasons.push(reason));
  try {
    for (const reason of ['ACCOUNT_BLOCKED', 'ACCOUNT_DELETION_PENDING', 'ACCOUNT_INACTIVE']) {
      global.fetch = async () =>
        new Response(JSON.stringify({ message: reason, error: reason }), { status: 401 });
      await assert.rejects(
        () => client.get('/private'),
        (error) => error.code === reason,
      );
      assert.equal(reasons.at(-1), reason);
    }
    assert.equal(refreshCount, 0);
    await assert.rejects(() => client.post('/auth-service/api/v1/auth/logout'));
    assert.equal(refreshCount, 0);
    assert.equal(reasons.length, 3);
  } finally {
    global.fetch = originalFetch;
  }
  console.log(
    'Parity 2026-10-29: external venues/import/suggestions/claims, deletion, redirects, offline matches, notification catch-up, STOMP revocation and session races passed.',
  );
};
