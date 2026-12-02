const assert = require('node:assert/strict');
module.exports = async ({ http, requests, respond }) => {
  const search = require('../src/application/venue-search.ts');
  const { HttpVenueRepository } = require('../src/infrastructure/repositories/venue-repository.ts');
  const query = {
    keyword: '  tennis  ',
    city: 'Hồ Chí Minh',
    district: 'Quận 1',
    sportType: 'TENNIS',
    minPrice: 0,
    maxPrice: 300000,
    minRating: 4.5,
    latitude: 10.77,
    longitude: 106.69,
    radiusKm: 10,
    page: 2,
    size: 12,
  };
  const parsed = search.venueSearchFromParams(search.venueSearchParams(query, 'rating'));
  assert.equal(parsed.keyword, 'tennis');
  assert.equal(parsed.minPrice, 0);
  assert.equal(parsed.page, 2);
  assert.equal(search.venueSearchParams({}, 'price').city, ''); // Clears obsolete URL filters.
  assert.equal(
    search.venueSearchFromParams({ sportType: 'invalid', page: '-1', latitude: '0' }).sportType,
    undefined,
  );
  assert.equal(search.venueSearchFromParams({ latitude: '0', longitude: '0' }).radiusKm, 10);
  assert.equal(search.venueSearchFromParams({ latitude: '0' }).latitude, undefined);
  assert.equal(search.venueSearchFromParams({ keyword: ['first', 'second'] }).keyword, 'first');
  const bounds = { northLatitude: 11, southLatitude: 10, eastLongitude: 107, westLongitude: 106 };
  const viewport = search.venueSearchRequest({ ...query, ...bounds });
  assert.equal(viewport.radiusKm, undefined);
  assert.equal(viewport.latitude, 10.77); // Retains distance calculation origin.
  assert.equal(search.venueSearchRequest({ ...query, radiusKm: 20050 }).radiusKm, undefined);
  for (const bad of [
    { minPrice: -1 },
    { minPrice: 10, maxPrice: 1 },
    { minRating: 6 },
    { radiusKm: 0 },
    { latitude: 91 },
    { longitude: NaN },
    { northLatitude: 9 },
    { page: 0.5 },
    { size: 0 },
  ]) {
    assert.throws(() => search.venueSearchRequest({ ...query, ...bad }));
  }
  const nearby = search.nearbyVenueQuery(
    { ...query, ...bounds },
    { latitude: 12.2400004, longitude: 109.1600004 },
  );
  assert.equal(nearby.northLatitude, undefined);
  assert.equal(nearby.city, query.city);
  assert.equal(nearby.latitude, 12.24);
  assert.equal(nearby.page, 0);
  assert.equal(search.clearVenueLocation(nearby).latitude, undefined);
  assert.equal(search.clearVenueLocation(nearby).minRating, 4.5);
  const rows = [
    { venueId: 'unknown', minPrice: null, distanceKm: null, averageRating: null },
    { venueId: 'far', minPrice: 50000, distanceKm: 5, averageRating: 4.9 },
    { venueId: 'free', minPrice: 0, distanceKm: 0, averageRating: 4.1 },
  ];
  assert.deepEqual(
    search.sortVenueResults(rows, 'distance').map((v) => v.venueId),
    ['free', 'far', 'unknown'],
  );
  assert.deepEqual(
    search.sortVenueResults(rows, 'price').map((v) => v.venueId),
    ['free', 'far', 'unknown'],
  );
  assert.deepEqual(
    search.sortVenueResults(rows, 'rating').map((v) => v.venueId),
    ['far', 'free', 'unknown'],
  );
  assert.equal(rows[0].venueId, 'unknown');
  assert.deepEqual(
    search.venueSearchCenter({}, [
      { latitude: 12, longitude: null },
      { latitude: null, longitude: 109 },
      { latitude: 0, longitude: 0 },
    ]),
    { latitude: 0, longitude: 0 },
  );
  assert.equal(
    search.externalVenueAreaAllowed(
      search.externalVenueSearchArea(bounds, { latitude: 0, longitude: 0 }),
    ),
    true,
  );
  assert.equal(
    search.externalVenueAreaAllowed({ north: 20, south: 10, east: 107, west: 106 }),
    false,
  );
  respond({ data: { items: [], page: 2, pageSize: 12, total: 0, totalPages: 0 } });
  await new HttpVenueRepository(http).search(viewport);
  const request = new URL(requests.at(-1).url);
  assert.equal(request.searchParams.get('page'), '2');
  assert.equal(request.searchParams.get('size'), '12');
  assert.equal(request.searchParams.get('minPrice'), '0');
  assert.equal(request.searchParams.get('radiusKm'), null);
  assert.equal(request.searchParams.get('northLatitude'), '11');
  console.log(
    'Venue search parity contracts passed (URL filters, validation, GPS/viewport, sorting, map center, public adapter).',
  );
};
