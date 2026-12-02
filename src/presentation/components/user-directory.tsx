import { useCallback } from 'react';
import { useApplication } from '../providers/application-provider';
import { useRemote } from './remote-data';

export function useUserNames(ids: (string | null | undefined)[]) {
  const { operations } = useApplication();
  const key = [...new Set(ids.filter((id): id is string => !!id))].sort().join(',');
  const remote = useRemote(
    useCallback(async () => {
      if (!key) return [];
      const all = key.split(',');
      const batches = Array.from({ length: Math.ceil(all.length / 100) }, (_, i) =>
        all.slice(i * 100, (i + 1) * 100),
      );
      return (
        await Promise.all(batches.map((batch) => operations.workspace.summaries(batch)))
      ).flat();
    }, [key, operations]),
  );
  return (id: string | null | undefined) =>
    remote.data?.find((u) => u.userId === id)?.fullName || id || '—';
}
