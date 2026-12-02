import type { Venue } from '@/domain';
import type { VenueSearchQuery } from './dto';
import type { SportType } from './community';
import type { VenueRecommendation } from './operations';

export async function loadHomeVenues({
  location,
  sport,
  radius,
  personalized,
  search,
  recommend,
}: {
  location: { latitude: number; longitude: number } | null;
  sport: SportType | null;
  radius: number;
  personalized: boolean;
  search: (query: VenueSearchQuery) => Promise<{ items: Venue[] }>;
  recommend: () => Promise<VenueRecommendation[]>;
}) {
  if (!location) {
    const result = await search({ sportType: sport ?? undefined, page: 0, size: 8 });
    return {
      items: result.items.slice(0, 8).map((venue) => ({ ...venue, distanceKm: null })),
      reasons: {} as Record<string, string>,
      fallback: false,
      outsideRadius: false,
    };
  }
  let fallback = false;
  if (personalized && sport && radius <= 100) {
    try {
      const picks = await recommend();
      if (picks.length) {
        const details = await search({
          ids: picks.map((p) => p.venueId),
          page: 0,
          size: picks.length,
        });
        const byId = new Map(details.items.map((v) => [v.venueId, v]));
        const items = picks.flatMap((p) => {
          const venue = byId.get(p.venueId);
          return venue ? [{ ...venue, distanceKm: p.distanceKm }] : [];
        });
        if (items.length)
          return {
            items,
            reasons: Object.fromEntries(picks.map((p) => [p.venueId, p.matchReason])),
            fallback: false,
            outsideRadius: false,
          };
      }
    } catch {
      /* Match the web fallback when recommendations or hydration fail. */
    }
    fallback = true;
  }
  const worldwide = radius >= 20_050;
  const result = await search({
    ...location,
    sportType: sport ?? undefined,
    radiusKm: worldwide ? undefined : radius,
    page: 0,
    size: worldwide ? 100 : 8,
  });
  const items = result.items
    .filter((v) => worldwide || (v.distanceKm != null && v.distanceKm <= radius))
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
    .slice(0, 8);
  if (!items.length && !worldwide) {
    const browse = await search({ sportType: sport ?? undefined, page: 0, size: 8 });
    return {
      items: browse.items.slice(0, 8).map((venue) => ({ ...venue, distanceKm: null })),
      reasons: {} as Record<string, string>,
      fallback,
      outsideRadius: true,
    };
  }
  return {
    items,
    reasons: {} as Record<string, string>,
    fallback,
    outsideRadius: false,
  };
}
