import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@/application';
import { useApplication, useSession } from '../providers/application-provider';
import { useToast } from '../providers/toast-provider';

export function useVenueFavorites(ids: string[], onLogin: () => void) {
  const { clientFeatures } = useApplication();
  const { user } = useSession();
  const { showToast } = useToast();
  const account = user?.userId;
  const scope = useRef(account);
  const versions = useRef<Record<string, number>>({});
  const locks = useRef(new Set<string>());
  const [values, setValues] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [refresh, setRefresh] = useState(0);
  const key = JSON.stringify(ids);
  useEffect(() => {
    scope.current = account;
    versions.current = {};
    locks.current.clear();
    setValues({});
    setPending({});
  }, [account]);
  useEffect(() => {
    if (!account) return;
    let active = true;
    const venueIds: string[] = JSON.parse(key);
    for (const id of venueIds) {
      if (locks.current.has(id)) continue;
      const version = versions.current[id] ?? 0;
      void clientFeatures
        .favoriteStatus(id)
        .then((status) => {
          if (active && scope.current === account && (versions.current[id] ?? 0) === version) {
            setValues((current) => ({ ...current, [id]: status.followed }));
          }
        })
        .catch(() => {
          /* A tap retries status before choosing save/remove. */
        });
    }
    return () => {
      active = false;
    };
  }, [account, clientFeatures, key, refresh]);
  const toggle = useCallback(
    async (id: string) => {
      if (!account) {
        onLogin();
        return;
      }
      if (locks.current.has(id)) return;
      locks.current.add(id);
      versions.current[id] = (versions.current[id] ?? 0) + 1;
      setPending((current) => ({ ...current, [id]: true }));
      try {
        const followed = values[id] ?? (await clientFeatures.favoriteStatus(id)).followed;
        if (scope.current !== account) return;
        const status = await clientFeatures.favorite(id, !followed);
        if (scope.current === account)
          setValues((current) => ({ ...current, [id]: status.followed }));
      } catch (error) {
        if (scope.current === account) showToast(getErrorMessage(error), 'error');
      } finally {
        if (scope.current === account) {
          locks.current.delete(id);
          setPending((current) => ({ ...current, [id]: false }));
        }
      }
    },
    [account, clientFeatures, onLogin, showToast, values],
  );
  return {
    values: account ? values : {},
    pending,
    toggle,
    reload: useCallback(() => setRefresh((v) => v + 1), []),
  };
}
