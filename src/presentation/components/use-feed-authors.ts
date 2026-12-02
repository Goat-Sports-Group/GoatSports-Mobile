import { useEffect, useMemo, useState } from 'react';
import type { User } from '@/application';
import { useApplication, useSession } from '../providers/application-provider';

export interface FeedPerson {
  name: string;
  avatar: string | null;
}

/** One lookup per author, including tagged players, comments and shared originals. */
export function useFeedAuthors(ids: string[]): Record<string, FeedPerson> {
  const { users } = useApplication();
  const { user } = useSession();
  const [directory, setDirectory] = useState<{
    cache: object | null;
    people: Record<string, User>;
  }>({ cache: null, people: {} });
  const cache = useMemo(
    () => ({
      session: user?.userId,
      service: users,
      people: new Map<string, User>(),
      pending: new Map<string, Promise<void>>(),
    }),
    [users, user?.userId],
  );
  const key = [...new Set(ids.filter(Boolean))].sort().join('|');
  useEffect(() => {
    let active = true;
    const requests = key
      .split('|')
      .filter(Boolean)
      .map((id) => {
        if (cache.people.has(id) || id === user?.userId) return Promise.resolve();
        const pending = cache.pending.get(id);
        if (pending) return pending;
        const request = users
          .getUserById(id)
          .then((person) => {
            cache.people.set(id, person);
          })
          .catch(() => {})
          .finally(() => cache.pending.delete(id));
        cache.pending.set(id, request);
        return request;
      });
    void Promise.all(requests).then(() => {
      if (active) setDirectory({ cache, people: Object.fromEntries(cache.people) });
    });
    return () => {
      active = false;
    };
  }, [cache, key, users, user?.userId]);
  return Object.fromEntries(
    key
      .split('|')
      .filter(Boolean)
      .map((id) => {
        const person =
          id === user?.userId ? user : directory.cache === cache ? directory.people[id] : undefined;
        return [
          id,
          {
            name: person?.fullName || person?.username || 'Người chơi GOAT',
            avatar: person ? users.getAvatarUrl(person) : null,
          },
        ];
      }),
  );
}
