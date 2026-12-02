const assert = require('node:assert/strict');

module.exports = async function verifySync({ http, requests, respond }) {
  const {
    HttpOperationsRepository,
  } = require('../src/infrastructure/repositories/operations-repository.ts');
  const { OperationsUseCases } = require('../src/application/use-cases/operations-use-cases.ts');
  const { HttpUserRepository } = require('../src/infrastructure/repositories/user-repository.ts');
  const {
    HttpRoleRepository,
    HttpPermissionRepository,
  } = require('../src/infrastructure/repositories/role-repository.ts');
  const {
    HttpOwnerApplicationRepository,
  } = require('../src/infrastructure/repositories/owner-application-repository.ts');
  const {
    HttpNotificationRepository,
  } = require('../src/infrastructure/repositories/notification-repository.ts');
  const {
    HttpCommunityRepository,
  } = require('../src/infrastructure/repositories/community-repository.ts');
  const {
    HttpSocialRepository,
  } = require('../src/infrastructure/repositories/social-repository.ts');
  const {
    HttpPlatformRepository,
  } = require('../src/infrastructure/repositories/platform-repository.ts');
  const {
    HttpClientFeatureRepository,
  } = require('../src/infrastructure/repositories/client-feature-repository.ts');
  const {
    ClientFeatureUseCases,
  } = require('../src/application/use-cases/client-feature-use-cases.ts');
  const { RoleUseCases } = require('../src/application/use-cases/role-use-cases.ts');
  const { SessionManager } = require('../src/application/session-manager.ts');
  const {
    canOpenPlatformRoute,
    workspaceHome,
    isBackOfficeRole,
  } = require('../src/application/workspaces.ts');
  const repo = new HttpOperationsRepository(http);
  respond({ data: { total: 42 } });
  assert.equal((await repo.userStats('2026-10-01', '2026-10-16')).total, 42);
  assert.ok(requests.at(-1).url.includes('/auth-service/api/v1/admin/stats/users?'));
  assert.equal(new URL(requests.at(-1).url).searchParams.get('fromDate'), '2026-10-01');
  await repo.bookingStats('2026-10-01', '2026-10-16');
  assert.ok(requests.at(-1).url.includes('/venue-service/api/v1/admin/stats/bookings?'));
  await repo.communityStats();
  assert.ok(requests.at(-1).url.endsWith('/club-service/api/v1/admin/stats/community'));
  const saved = [];
  const operations = new OperationsUseCases(repo, { save: async (...args) => saved.push(args) });
  const last = () => requests.at(-1);
  const query = () => new URL(last().url).searchParams;
  const body = () => JSON.parse(last().body);

  const custom = { role: { name: 'FINANCE_STAFF' }, permissions: ['GET_PLATFORM_FINANCE'] };
  assert.equal(isBackOfficeRole('FINANCE_STAFF'), true);
  assert.equal(workspaceHome(custom), '/platform-finance');
  assert.equal(canOpenPlatformRoute(custom, '/platform-finance'), true);
  for (const forbidden of [
    '/users',
    '/assistant-knowledge',
    '/messages/room',
    '/permissions',
    '/platform-finance-extra',
  ])
    assert.equal(canOpenPlatformRoute(custom, forbidden), false);
  assert.equal(
    canOpenPlatformRoute({ role: { name: 'PLAYER' }, permissions: ['GET_USERS'] }, '/users'),
    false,
  );
  assert.equal(canOpenPlatformRoute({ role: { name: 'ADMIN' } }, '/users/u'), true);
  assert.equal(workspaceHome({ role: { name: 'VENUE_OWNER' } }), '/owner');
  assert.equal(workspaceHome(null), '/login');
  assert.equal(canOpenPlatformRoute({ ...custom, permissions: [] }, '/platform-finance'), false);
  const manager = new SessionManager({
    login: async () => ({ role: { name: 'FINANCE_STAFF' } }),
    getCurrentUser: async () => custom,
  });
  assert.equal(await manager.login('staff', 'password'), custom);
  assert.equal(manager.snapshot.user.permissions[0], 'GET_PLATFORM_FINANCE');

  respond({ data: { result: [], meta: { page: 0, pages: 2, total: 0 } } });
  for (const call of [
    () => new HttpUserRepository(http).getUsers({ page: 1, size: 20 }),
    () => new HttpRoleRepository(http).getRoles({ page: 1, size: 20 }),
    () => new HttpPermissionRepository(http).getPermissions({ page: 1, size: 20 }),
    () => new HttpOwnerApplicationRepository(http).getApplications({ page: 1, size: 20 }),
    () => new HttpNotificationRepository(http).getNotifications({ page: 1, size: 20 }),
  ]) {
    await call();
    assert.equal(query().get('page'), '2');
  }
  const visited = [];
  const roles = new RoleUseCases(
    {},
    {
      getPermissions: async ({ page }) => {
        visited.push(page);
        return { result: [{ permissionId: `p${page}` }], meta: { pages: 3, total: 3 } };
      },
    },
  );
  assert.equal((await roles.getPermissions()).result.length, 3);
  assert.deepEqual(visited, [0, 1, 2]);
  await new HttpUserRepository(http).changeStatus('u', 'BLOCKED');
  assert.ok(last().url.endsWith('/admin/users/u/status'));
  assert.deepEqual(body(), { status: 'BLOCKED' });

  respond({ data: { content: [], page: { number: 1, totalPages: 3, totalElements: 50 } } });
  const social = new HttpSocialRepository(http);
  await social.feed(1, { tag: 'cau-long', withFriends: true });
  assert.equal(query().get('page'), '1');
  assert.equal(query().get('tag'), 'cau-long');
  await social.clubMatches('c', 1, 't');
  assert.equal(query().get('page'), '1');
  assert.equal(query().get('tournamentId'), 't');
  await social.clubMembers('c', 1, 'ACTIVE');
  assert.equal(query().get('page'), '1');
  await new HttpCommunityRepository(http).getRooms('u', {
    page: 1,
    types: ['BUSINESS'],
    oneIndexed: true,
  });
  assert.equal(query().get('page'), '2');
  await new HttpPlatformRepository(http).reports(1, 'PENDING');
  assert.equal(query().get('page'), '2');
  await social.addClubPhotos('c', ['clubs/gallery/p.png']);
  assert.deepEqual(body(), { imageKeys: ['clubs/gallery/p.png'] });
  await social.shareClubTournament('c', 't', 'Winner', null);
  assert.ok(last().url.endsWith('/clubs/c/tournaments/t/share'));
  assert.deepEqual(body(), { title: 'Winner', content: null });
  await social.trendingTags(['BADMINTON', 'TENNIS']);
  assert.equal(query().get('sports'), 'BADMINTON,TENNIS');

  respond({ data: { items: [], total: 0 } });
  await repo.getRefunds(
    {
      statuses: ['FAILED', 'MANUAL_REVIEW'],
      from: '2026-10-01',
      to: '2026-10-16',
      keyword: ' player ',
      people: ['u1', 'u2'],
      olderThanDays: 7,
    },
    2,
    20,
  );
  assert.equal(query().get('status'), 'FAILED,MANUAL_REVIEW');
  assert.equal(query().get('people'), 'u1,u2');
  assert.equal(query().get('q'), 'player');
  assert.equal(query().get('page'), '2');
  assert.equal(query().get('olderThanDays'), '7');
  await repo.getPayouts(
    { kind: 'OWNER_WITHDRAWAL', statuses: ['FAILED'], from: '2026-10-01', to: '2026-10-16' },
    0,
    20,
  );
  assert.equal(query().get('kind'), 'OWNER_WITHDRAWAL');
  assert.equal(query().get('from'), '2026-10-01');
  await repo.retryFailedRefunds();
  assert.ok(last().url.endsWith('/admin/finance/refunds/retry-failed'));
  await repo.remindRefund('r/1');
  assert.ok(last().url.endsWith('/refunds/r%2F1/remind'));
  await repo.requestExport({
    kind: 'REFUNDS',
    query: { statuses: ['FAILED'], keyword: 'owner', people: ['o'], olderThanDays: 7 },
    from: '2026-10-01',
    to: '2026-10-16',
    format: 'pdf',
    scopeLabel: 'Refunds',
  });
  assert.ok(last().url.endsWith('/report-service/api/v1/reports/exports/finance'));
  assert.deepEqual(body().filter, {
    payoutKind: null,
    statuses: ['FAILED'],
    keyword: 'owner',
    people: ['o'],
    olderThanDays: 7,
    fromDate: '2026-10-01',
    toDate: '2026-10-16',
  });
  await repo.bookingExport({ venueId: 'v', venueCourtId: 'c' }, 'xlsx');
  assert.ok(last().url.endsWith('/reports/exports/admin-bookings'));
  assert.equal(body().filter.venueCourtId, 'c');
  const count = requests.length;
  await assert.rejects(() => operations.download({ status: 'PENDING' }));
  await assert.rejects(() => operations.download({ status: 'DONE', expiresAt: '2020-01-01' }));
  assert.equal(requests.length, count);

  const draft = { title: ' Announcement ', content: ' Content ', audience: 'PLAYER' };
  assert.throws(() => operations.sendBroadcast({ ...draft, content: ' ' }, 'key'));
  assert.throws(() => operations.sendBroadcast({ ...draft, title: 'x'.repeat(151) }, 'key'));
  await operations.sendBroadcast(draft, 'stable-key');
  assert.equal(last().headers['Idempotency-Key'], 'stable-key');
  assert.equal(body().title, 'Announcement');
  await operations.sendBroadcast(draft, 'stable-key');
  assert.equal(last().headers['Idempotency-Key'], 'stable-key');
  respond({ data: { result: [{ broadcastId: 'b' }], meta: { total: 21 } } });
  assert.equal((await repo.broadcasts(1, 20)).total, 21);
  assert.equal(query().get('page'), '1');

  const reply = {
    answer: 'Answer [Nguồn 1]',
    question: 'Resolved follow-up',
    cards: [{ kind: 'VENUE', title: 'Court', details: [], link: '/venues/v' }],
    sources: [{ title: 'Booking policy' }],
    suggestedActions: [],
  };
  respond(reply);
  assert.deepEqual(await operations.ask(' Follow-up ', 'conversation'), reply);
  assert.deepEqual(body(), { message: 'Follow-up', conversationId: 'conversation' });
  await repo.feedback(reply.question, reply.answer, 'conversation');
  assert.equal(body().question, 'Resolved follow-up');
  respond({ enabled: false });
  assert.equal((await repo.setPersonalization(false)).enabled, false);
  assert.deepEqual(body(), { enabled: false });
  await repo.recommendations(10, 106, 'BADMINTON', 15);
  assert.equal(query().get('radius_km'), '15');
  assert.equal(query().get('max_results'), '8');
  respond({ items: [{ gapId: 'g' }], total: 1 });
  assert.equal((await repo.getGaps('OPEN', 0, 20)).items[0].gapId, 'g');
  assert.equal(query().get('page'), '0');
  assert.throws(() => operations.answerGap('g', 'hi', 'short'));
  await operations.answerGap('g', ' Question ', ' Complete answer here ');
  assert.deepEqual(body(), { question: 'Question', answer: 'Complete answer here' });
  await repo.draftGap('g');
  assert.ok(last().url.endsWith('/assistant-admin/gaps/g/draft'));
  await repo.generatePeriodicReport('MONTHLY');
  assert.equal(query().get('periodType'), 'MONTHLY');
  await repo.forecast('venue/1');
  assert.ok(last().url.endsWith('/demand-forecast/venues/venue%2F1'));
  await repo.getTrends('24h');
  assert.equal(query().get('range'), '24h');
  await repo.resolveFailedLogins('account');
  assert.deepEqual(body(), { account: 'account' });

  let withdrawalRequests = 0;
  const balance = { minimumWithdrawal: 10000, available: 50000 };
  let accounts = [{ status: 'VERIFIED', isDefault: true }];
  const client = new ClientFeatureUseCases({
    getBalance: async () => balance,
    getBankAccounts: async () => accounts,
    withdraw: async (amount) => {
      withdrawalRequests++;
      return { amount };
    },
  });
  for (const invalid of [0, -1, NaN, 1.5, 9999, 50001])
    await assert.rejects(() => client.withdraw(invalid));
  accounts = [{ status: 'PENDING', isDefault: true }];
  await assert.rejects(() => client.withdraw(20000));
  assert.equal(withdrawalRequests, 0);
  accounts = [{ status: 'VERIFIED', isDefault: true }];
  assert.equal((await client.withdraw(20000)).amount, 20000);
  respond({ data: {} });
  await new HttpClientFeatureRepository(http).withdraw(20000);
  assert.deepEqual(body(), { amount: 20000 });
  const originalFetch = global.fetch;
  try {
    global.fetch = async () => new Response('Forbidden', { status: 403 });
    assert.deepEqual(await repo.findPeople('owner@example.com'), []);
    global.fetch = async () => new Response('Report generation failed', { status: 502 });
    await assert.rejects(() => http.getBytes('/report-service/file'), /Report generation failed/);
  } finally {
    global.fetch = originalFetch;
  }
  respond({ data: {} });
};
