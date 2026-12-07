const assert = require('node:assert/strict');

module.exports = async ({ http, requests, respond }) => {
  const {
    buildMatchmakingRequest,
    matchmakingDefaults,
    matchmakingTimeError,
    matchmakingCriteria,
    matchScheduleConflict,
    matchSetupSteps,
  } = require('../src/application/matchmaking-setup.ts');
  const {
    HttpCommunityRepository,
  } = require('../src/infrastructure/repositories/community-repository.ts');
  const now = new Date('2026-10-30T15:14:00');
  const user = {
    userId: 'p1',
    fullName: 'Người kiểm thử',
    username: 'tester',
    email: 'test@example.test',
  };
  const draft = {
    sport: 'BADMINTON',
    format: 'BADMINTON_SINGLES',
    date: '2026-10-31',
    start: '18:00',
    end: '20:00',
    timezone: 'Asia/Ho_Chi_Minh',
    skill: 'INTERMEDIATE',
    style: 'FAIR_PLAY',
    elo: 1200,
    eloDifference: 150,
    radius: 20,
    location: { latitude: 12.24, longitude: 109.16 },
    mode: 'MANUAL',
    partners: [],
    representsClub: false,
    allowedClubIds: [],
  };
  const request = buildMatchmakingRequest(user, draft, undefined, now);
  assert.equal(request.eloRating, 1200);
  assert.equal(request.maxEloDifference, 150);
  assert.equal(request.playStyle, 'FAIR_PLAY');
  assert.equal(request.selectionMode, 'MANUAL');
  assert.deepEqual(request.preferredPositions, []);
  assert.equal(request.matchCount, 0);
  assert.equal(request.partnerIds, undefined);
  const defaults = matchmakingDefaults(undefined, now);
  assert.equal(defaults.date, '2026-10-31');
  assert.equal(defaults.location, null);
  assert.equal(defaults.elo, 1200);
  const profile = {
    skillLevel: 'ADVANCED',
    eloRating: 1640,
    playRadiusKm: 16,
    playStyle: 'COMPETITIVE',
    latitude: 12.24,
    longitude: 109.16,
    city: 'Nha Trang',
    preferredPositions: ['Công'],
    matchCount: 30,
    winRate: 0.6,
    availabilities: [
      {
        active: true,
        dayOfWeek: 'FRIDAY',
        startTime: '13:00:00',
        endTime: '14:00:00',
        timezone: 'Asia/Ho_Chi_Minh',
      },
      {
        active: true,
        dayOfWeek: 'SATURDAY',
        startTime: '09:30:00',
        endTime: '11:00:00',
        timezone: 'Asia/Ho_Chi_Minh',
      },
      { active: false, dayOfWeek: 'FRIDAY', startTime: '18:00:00', endTime: '20:00:00' },
    ],
  };
  const seeded = matchmakingDefaults(profile, now);
  assert.equal(seeded.date, '2026-10-31');
  assert.equal(seeded.start, '09:30');
  assert.equal(seeded.end, '11:00');
  assert.equal(seeded.radius, 16);
  assert.equal(seeded.style, 'COMPETITIVE');
  const profiled = buildMatchmakingRequest(
    user,
    { ...draft, elo: 9999, skill: 'BEGINNER' },
    profile,
    now,
  );
  assert.equal(profiled.eloRating, 1640);
  assert.equal(profiled.skillLevel, 'ADVANCED');
  assert.equal(profiled.matchCount, 30);
  assert.equal(profiled.winRate, 0.6);
  const doubles = buildMatchmakingRequest(
    user,
    { ...draft, format: 'BADMINTON_DOUBLES', partners: [{ userId: 'p2', clubId: 'club1' }] },
    undefined,
    now,
  );
  assert.deepEqual(doubles.partnerIds, ['p2']);
  assert.equal(doubles.teammateClubId, 'club1');
  assert.equal(doubles.clubId, undefined);
  const club = buildMatchmakingRequest(
    user,
    {
      ...draft,
      sport: 'FOOTBALL',
      format: 'FOOTBALL_5',
      partners: ['p2', 'p3', 'p4', 'p5'].map((userId) => ({ userId, clubId: 'club1' })),
    },
    undefined,
    now,
  );
  assert.equal(club.clubId, undefined);
  assert.deepEqual(club.partnerIds, ['p2', 'p3', 'p4', 'p5']);
  assert.equal(club.teammateClubId, 'club1');
  assert.throws(
    () => buildMatchmakingRequest(user, { ...draft, format: 'BADMINTON_DOUBLES' }, undefined, now),
    /đồng đội/,
  );
  assert.throws(
    () =>
      buildMatchmakingRequest(
        user,
        { ...draft, format: 'BADMINTON_DOUBLES', partners: [{ userId: 'p1' }] },
        undefined,
        now,
      ),
    /đồng đội/,
  );
  assert.throws(
    () => buildMatchmakingRequest(user, { ...draft, radius: Infinity }, undefined, now),
    /Phạm vi/,
  );
  assert.throws(
    () => buildMatchmakingRequest(user, { ...draft, eloDifference: NaN }, undefined, now),
    /ELO/,
  );
  assert.throws(
    () => buildMatchmakingRequest(user, { ...draft, eloDifference: 2001 }, undefined, now),
    /ELO/,
  );
  assert.throws(
    () =>
      buildMatchmakingRequest(
        user,
        { ...draft, location: { latitude: 91, longitude: 109 } },
        undefined,
        now,
      ),
    /vị trí/,
  );
  assert.throws(
    () =>
      buildMatchmakingRequest(
        user,
        {
          ...draft,
          sport: 'FOOTBALL',
          format: 'FOOTBALL_5',
          representsClub: true,
          clubId: 'other',
        },
        undefined,
        now,
      ),
    /đồng đội/,
  );
  assert.ok(matchmakingTimeError('2026-02-31', '18:00', '20:00', now));
  assert.ok(matchmakingTimeError('2026-10-29', '18:00', '20:00', now));
  assert.ok(matchmakingTimeError('2026-10-31', '24:00', '25:00', now));
  assert.ok(matchmakingTimeError('2026-10-31', '20:00', '18:00', now));
  assert.equal(matchmakingTimeError('2026-10-31', '18:00', '20:00', now), '');
  assert.deepEqual(matchSetupSteps(1), ['SPORT', 'TIME', 'PREFS']);
  assert.deepEqual(matchSetupSteps(2), ['SPORT', 'TEAM', 'TIME', 'PREFS']);
  const criteria = matchmakingCriteria({
    mode: 'LEARNED',
    weights: {
      elo_score: 40,
      schedule_score: 20,
      distance_score: 15,
      skill_score: 10,
      play_style_score: 5,
      position_score: 6,
      experience_score: 4,
    },
  });
  assert.equal(criteria.find((c) => c.key === 'playStyleScore').weight, 5);
  assert.equal(criteria.find((c) => c.key === 'eloScore').weight, 40);
  assert.equal(
    matchmakingCriteria(null).reduce((sum, c) => sum + c.weight, 0),
    100,
  );
  const existing = {
    sessionId: 's1',
    status: 'CONFIRMED',
    playDate: '2026-10-31',
    startTime: '18:00:00',
    endTime: '20:00:00',
  };
  assert.equal(
    matchScheduleConflict([existing], '2026-10-31', '16:30', '17:30', now.getTime()),
    existing,
  );
  assert.equal(
    matchScheduleConflict([existing], '2026-10-31', '21:00', '22:00', now.getTime()),
    null,
  );
  assert.equal(
    matchScheduleConflict(
      [{ ...existing, status: 'CANCELLED' }],
      '2026-10-31',
      '18:00',
      '20:00',
      now.getTime(),
    ),
    null,
  );
  const api = new HttpCommunityRepository(http);
  respond({
    status: 'QUEUED',
    search: {
      sportType: 'BADMINTON',
      playDate: '2026-10-31',
      startTime: '18:00',
      endTime: '20:00',
      queuedBy: 'p2',
      leaderName: 'Đồng đội',
      members: [{ userId: 'p1', name: 'Bạn' }],
    },
  });
  const queued = await api.joinMatchmaking(doubles);
  assert.equal(JSON.parse(requests.at(-1).body).teammateClubId, 'club1');
  assert.equal(queued.search.queuedBy, 'p2');
  console.log(
    'Matchmaking setup: profile/manual defaults, availability, teammateClubId, criteria aliases, time/number validation and schedule conflicts passed.',
  );
};
