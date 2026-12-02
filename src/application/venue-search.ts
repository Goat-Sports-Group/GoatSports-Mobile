import type { Venue } from '@/domain';
import type { VenueSearchQuery } from './dto';
import { ApplicationError } from './errors';
import { validCoordinates } from './home-location';
import type { AreaBounds, GeoPoint } from './external-venues';

export type VenueSort = 'distance' | 'rating' | 'price';
export const venueSortOptions: { value: VenueSort; label: string }[] = [
  { value: 'distance', label: 'Độ gần nhất' },
  { value: 'rating', label: 'Đánh giá cao' },
  { value: 'price', label: 'Giá thấp nhất' },
];
export type VenueViewport = Required<
  Pick<VenueSearchQuery, 'northLatitude' | 'southLatitude' | 'eastLongitude' | 'westLongitude'>
>;
const fields = [
  'keyword',
  'sportType',
  'city',
  'district',
  'minPrice',
  'maxPrice',
  'minRating',
  'latitude',
  'longitude',
  'radiusKm',
  'northLatitude',
  'southLatitude',
  'eastLongitude',
  'westLongitude',
  'page',
] as const;
const numberFields = new Set<string>(fields.slice(4));
export function hasVenueLocation(query: VenueSearchQuery) {
  return (
    query.latitude != null &&
    query.longitude != null &&
    validCoordinates({ latitude: query.latitude, longitude: query.longitude })
  );
}
export function hasVenueViewport(
  query: VenueSearchQuery,
): query is VenueSearchQuery & VenueViewport {
  const { northLatitude: n, southLatitude: s, eastLongitude: e, westLongitude: w } = query;
  return (
    n != null &&
    s != null &&
    e != null &&
    w != null &&
    validCoordinates({ latitude: n, longitude: e }) &&
    validCoordinates({ latitude: s, longitude: w }) &&
    n > s &&
    e > w
  );
}
export function venueSearchFromParams(
  params: Record<string, string | string[] | undefined>,
): VenueSearchQuery {
  const query: Record<string, string | number | undefined> = {};
  for (const field of fields) {
    const raw = Array.isArray(params[field]) ? params[field]?.[0] : params[field];
    if (!raw?.trim()) continue;
    if (numberFields.has(field)) {
      const number = Number(raw);
      if (Number.isFinite(number)) query[field] = number;
    } else query[field] = raw.trim();
  }
  if (
    query.sportType === 'all' ||
    !['FOOTBALL', 'BADMINTON', 'TENNIS', 'BASKETBALL', 'VOLLEYBALL', 'PICKLEBALL'].includes(
      String(query.sportType),
    )
  )
    delete query.sportType;
  query.page = Number.isInteger(query.page) && Number(query.page) >= 0 ? Number(query.page) : 0;
  if (query.latitude == null || query.longitude == null) {
    delete query.latitude;
    delete query.longitude;
    delete query.radiusKm;
  } else if (query.radiusKm == null) query.radiusKm = 10;
  if (
    ['northLatitude', 'southLatitude', 'eastLongitude', 'westLongitude'].some(
      (field) => query[field] == null,
    )
  ) {
    delete query.northLatitude;
    delete query.southLatitude;
    delete query.eastLongitude;
    delete query.westLongitude;
  }
  return { ...query, size: 12 } as VenueSearchQuery;
}
export function venueSearchParams(
  query: VenueSearchQuery,
  sort: VenueSort = 'distance',
): Record<string, string> {
  return {
    ...Object.fromEntries(
      fields.map((field) => [field, query[field] == null ? '' : String(query[field])]),
    ),
    page: String(query.page ?? 0),
    sortBy: sort,
  };
}
export function venueSearchKey(query: VenueSearchQuery) {
  return JSON.stringify(venueSearchParams(query));
}
export function venueSearchRequest(query: VenueSearchQuery): VenueSearchQuery {
  const result = {
    ...query,
    keyword: query.keyword?.trim() || undefined,
    city: query.city?.trim() || undefined,
    district: query.district?.trim() || undefined,
    sportType: query.sportType === 'all' ? undefined : query.sportType,
    page: query.page ?? 0,
    size: query.size ?? 12,
  };
  for (const key of ['minPrice', 'maxPrice', 'minRating'] as const) {
    if (result[key] != null && (!Number.isFinite(result[key]) || result[key]! < 0))
      throw new ApplicationError('Giá và đánh giá phải là số không âm.');
  }
  if (result.minPrice != null && result.maxPrice != null && result.minPrice > result.maxPrice)
    throw new ApplicationError('Giá tối đa phải lớn hơn hoặc bằng giá từ.');
  if (result.minRating != null && result.minRating > 5)
    throw new ApplicationError('Đánh giá tối thiểu phải từ 0 đến 5 sao.');
  if ((result.latitude != null || result.longitude != null) && !hasVenueLocation(result))
    throw new ApplicationError('Vị trí tìm sân không hợp lệ.');
  if (result.radiusKm != null && (!Number.isFinite(result.radiusKm) || result.radiusKm < 0.1))
    throw new ApplicationError('Bán kính tìm kiếm phải từ 0,1 km.');
  const anyBounds = [
    result.northLatitude,
    result.southLatitude,
    result.eastLongitude,
    result.westLongitude,
  ].some((v) => v != null);
  if (anyBounds && !hasVenueViewport(result))
    throw new ApplicationError('Vùng bản đồ không hợp lệ. Di chuyển bản đồ rồi thử lại.');
  if (
    !Number.isInteger(result.page) ||
    result.page < 0 ||
    !Number.isInteger(result.size) ||
    result.size <= 0
  )
    throw new ApplicationError('Trang tìm sân không hợp lệ.');
  if (!hasVenueLocation(result) || hasVenueViewport(result) || (result.radiusKm ?? 0) >= 20_050)
    result.radiusKm = undefined;
  return result;
}
export function clearVenueLocation(query: VenueSearchQuery): VenueSearchQuery {
  return {
    ...query,
    latitude: undefined,
    longitude: undefined,
    radiusKm: undefined,
    northLatitude: undefined,
    southLatitude: undefined,
    eastLongitude: undefined,
    westLongitude: undefined,
    page: 0,
  };
}
export function nearbyVenueQuery(query: VenueSearchQuery, point: GeoPoint): VenueSearchQuery {
  if (!validCoordinates(point)) throw new ApplicationError('Chưa xác định được vị trí hợp lệ.');
  return {
    ...clearVenueLocation(query),
    latitude: Number(point.latitude.toFixed(6)),
    longitude: Number(point.longitude.toFixed(6)),
    radiusKm: query.radiusKm || 10,
  };
}
export function sortVenueResults(venues: Venue[], sort: VenueSort): Venue[] {
  const known = (value: number | null | undefined) =>
    value != null && Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
  return [...venues].sort((a, b) =>
    sort === 'rating'
      ? (b.averageRating || 0) - (a.averageRating || 0)
      : sort === 'price'
        ? known(a.minPrice) - known(b.minPrice)
        : known(a.distanceKm) - known(b.distanceKm),
  );
}
export function venueSearchCenter(query: VenueSearchQuery, venues: Venue[]): GeoPoint {
  if (hasVenueLocation(query)) return { latitude: query.latitude!, longitude: query.longitude! };
  const venue = venues.find(
    (v) =>
      v.latitude != null &&
      v.longitude != null &&
      validCoordinates({ latitude: v.latitude, longitude: v.longitude }),
  );
  return venue
    ? { latitude: venue.latitude!, longitude: venue.longitude! }
    : { latitude: 10.7769, longitude: 106.7009 };
}
export function externalVenueSearchArea(
  viewport: VenueViewport | null,
  center: GeoPoint,
): AreaBounds {
  return viewport
    ? {
        south: viewport.southLatitude,
        north: viewport.northLatitude,
        west: viewport.westLongitude,
        east: viewport.eastLongitude,
      }
    : {
        south: Math.max(-90, center.latitude - 0.06),
        north: Math.min(90, center.latitude + 0.06),
        west: Math.max(-180, center.longitude - 0.06),
        east: Math.min(180, center.longitude + 0.06),
      };
}
export function externalVenueAreaAllowed(area: AreaBounds) {
  return (
    area.north > area.south &&
    area.east > area.west &&
    area.north - area.south <= 3 &&
    area.east - area.west <= 3
  );
}
