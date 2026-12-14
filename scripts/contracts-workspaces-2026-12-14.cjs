const assert = require('node:assert/strict');

module.exports = async () => {
  const {
    afterLoginDestination,
    notificationDestination,
  } = require('../src/application/navigation.ts');
  const {
    workspaceHome,
    canOpenPlatformRoute,
    platformNavigation,
  } = require('../src/application/workspaces.ts');
  const owner = { role: { name: 'VENUE_OWNER' } };
  const admin = { role: { name: 'ADMIN' } };
  const player = { role: { name: 'PLAYER' } };
  const moderator = { role: { name: 'MODERATOR' }, permissions: ['MODERATE_SOCIAL_CONTENT'] };
  for (const redirect of [
    '/player/home',
    '/player/profile',
    '/player/bookings',
    '/player/venues/court?date=2026-12-14',
    '/player/banking',
  ]) {
    assert.equal(afterLoginDestination(owner, redirect), '/owner', `Owner login from ${redirect}`);
    assert.equal(afterLoginDestination(admin, redirect), '/dashboard');
    assert.equal(afterLoginDestination(moderator, redirect), workspaceHome(moderator));
    assert.equal(afterLoginDestination(player, redirect), redirect);
  }
  for (const bad of [
    '//evil.test',
    '/owner/../player/home',
    '/player/%2e%2e/dashboard',
    '/owner/%5cevil',
    '/player/home%00',
    '/player/%',
    '/player/home\n',
    '/owner/https://evil.test',
  ]) {
    for (const user of [owner, admin, player, moderator])
      assert.equal(afterLoginDestination(user, bad), workspaceHome(user));
  }
  assert.equal(afterLoginDestination(owner, '/owner'), '/owner');
  const namedCourt = '/owner/schedule?courtId=one&name=S%C3%A2n%20A';
  assert.equal(afterLoginDestination(owner, namedCourt), namedCourt);
  assert.equal(
    afterLoginDestination(owner, '/owner/schedule?courtId=one'),
    '/owner/schedule?courtId=one',
  );
  assert.equal(afterLoginDestination(admin, '/roles/one'), '/roles/one');
  assert.equal(afterLoginDestination(moderator, '/users'), workspaceHome(moderator));
  assert.equal(afterLoginDestination(moderator, '/moderation'), '/moderation');
  assert.equal(afterLoginDestination(player, '/owner'), '/player/home');
  assert.equal(afterLoginDestination(null, '/owner'), '/login');
  for (const item of platformNavigation)
    assert.equal(canOpenPlatformRoute(admin, item.route), true);
  assert.equal(canOpenPlatformRoute(moderator, '/moderation'), true);
  assert.equal(canOpenPlatformRoute(moderator, '/users'), false);
  assert.equal(canOpenPlatformRoute(moderator, '/messages'), false);
  assert.equal(
    notificationDestination({ type: 'VENUE', referenceType: 'VENUE', referenceId: 'one' }, owner),
    '/owner/venues',
  );
  assert.equal(
    notificationDestination({ type: 'SYSTEM', referenceType: 'REFUND' }, owner),
    '/owner/banking',
  );
  assert.equal(notificationDestination({ type: 'SYSTEM', referenceType: 'CLUB' }, owner), null);
  const {
    ownerCourtStatus,
    loadOwnerCourtState,
  } = require('../src/application/owner/owner-court-state.ts');
  const court = { venueCourtId: 'court-one', active: true };
  const booking = {
    venueCourtId: 'court-one',
    playDate: '2026-12-14',
    startTime: '18:00:00',
    endTime: '19:00:00',
    status: 'CONFIRMED',
  };
  assert.equal(ownerCourtStatus(court, [booking], '2026-12-14', '18:00'), 'OCCUPIED');
  assert.equal(ownerCourtStatus(court, [booking], '2026-12-14', '19:00'), 'AVAILABLE');
  assert.equal(
    ownerCourtStatus(court, [{ ...booking, status: 'CANCELLED' }], '2026-12-14', '18:30'),
    'AVAILABLE',
  );
  assert.equal(ownerCourtStatus(court, [booking], '2026-12-15', '18:30'), 'AVAILABLE');
  assert.equal(
    ownerCourtStatus(
      { ...court, availabilityStatus: 'MAINTENANCE' },
      [booking],
      '2026-12-14',
      '18:30',
    ),
    'MAINTENANCE',
  );
  assert.equal(
    ownerCourtStatus({ ...court, active: false }, [booking], '2026-12-14', '18:30'),
    'INACTIVE',
  );
  const calls = [];
  await loadOwnerCourtState(
    {
      getCourts: async () => [court],
      getBookings: async (filter) => {
        assert.ok(filter.size <= 20, 'Owner bookings accepts at most 20 per page');
        calls.push(filter);
        return { result: filter.page ? [booking] : [], meta: { pages: 2 } };
      },
    },
    'venue-one',
    '2026-12-14',
  );
  assert.deepEqual(
    calls.map((filter) => filter.page),
    [0, 1],
  );
  assert.ok(
    calls.every(
      (filter) =>
        filter.venueId === 'venue-one' &&
        filter.fromDate === '2026-12-14' &&
        filter.toDate === '2026-12-14',
    ),
  );
  console.log(
    'Workspace regression: owner/admin/player returns, restricted roles and owner notifications passed.',
  );
};
