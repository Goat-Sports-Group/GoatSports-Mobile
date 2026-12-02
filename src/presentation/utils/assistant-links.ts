const details = {
  venues: '/player/venues/[id]',
  bookings: '/player/bookings/[id]',
  tournaments: '/player/tournaments/[id]',
  clubs: '/player/clubs/[id]',
} as const;

/** Translate web assistant links, retaining filters and dates for the mobile destination. */
export function assistantDestination(link: string) {
  if (!link.startsWith('/') || link.startsWith('//')) return null;
  try {
    const url = new URL(link, 'https://goat.invalid');
    const path = url.pathname.replace(/^\/client(?=\/)/, '');
    const params: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      params[key] = value;
    });
    if (path === '/venues') return { pathname: '/player/venues' as const, params };
    if (path === '/clubs') return { pathname: '/player/clubs' as const, params };
    if (path === '/tournaments') return { pathname: '/player/tournaments' as const, params };
    if (path === '/booking/history') return { pathname: '/player/bookings' as const, params };
    const booking = /^\/booking\/detail\/([^/]+)$/.exec(path);
    if (booking)
      return {
        pathname: '/player/bookings/[id]' as const,
        params: { ...params, id: decodeURIComponent(booking[1]) },
      };
    const match = /^\/(venues|bookings|tournaments|clubs)\/([^/]+)$/.exec(path);
    if (!match) return null;
    return {
      pathname: details[match[1] as keyof typeof details],
      params: { ...params, id: decodeURIComponent(match[2]) },
    };
  } catch {
    return null;
  }
}
