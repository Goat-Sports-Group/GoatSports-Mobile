import { useState } from 'react';
import type { PlayerSummary } from '@/application';
import { FormField, PrimaryButton } from './ui';
import { useAction } from './feature-ui';
import { useApplication, useSession } from '../providers/application-provider';
export function PeopleTags({
  value,
  onChange,
}: {
  value: { userId: string; name: string }[];
  onChange: (value: { userId: string; name: string }[]) => void;
}) {
  const { community } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [query, setQuery] = useState('');
  const [players, setPlayers] = useState<PlayerSummary[]>([]);
  return (
    <>
      <FormField label="Gắn thẻ người chơi (@mention)" value={query} onChangeText={setQuery} />
      <PrimaryButton
        label="Tìm người để gắn thẻ"
        variant="secondary"
        loading={busy}
        disabled={query.trim().length < 2}
        onPress={() =>
          void run(async () => {
            if (user) setPlayers(await community.searchPlayers(query.trim(), user.userId));
          })
        }
      />
      {value.map((p) => (
        <PrimaryButton
          key={p.userId}
          label={`@${p.name} · bỏ thẻ`}
          variant="ghost"
          onPress={() => onChange(value.filter((item) => item.userId !== p.userId))}
        />
      ))}
      {players
        .filter((p) => !value.some((item) => item.userId === p.userId))
        .map((p) => (
          <PrimaryButton
            key={p.userId}
            label={`Gắn thẻ ${p.fullName || p.username}`}
            variant="ghost"
            onPress={() =>
              onChange([...value, { userId: p.userId, name: p.fullName || p.username }])
            }
          />
        ))}
    </>
  );
}
