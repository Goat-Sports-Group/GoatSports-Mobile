import { useRef, useState } from 'react';
import type { AddressSuggestion } from '@/application/owner/owner-repository';
import { useApplication } from '../providers/application-provider';
import { Copy, useAction } from './feature-ui';
import { FormField, PrimaryButton } from './ui';
export function AddressSuggestions({ onSelect }: { onSelect: (value: AddressSuggestion) => void }) {
  const { owner } = useApplication();
  const { run, busy } = useAction();
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const [empty, setEmpty] = useState(false);
  const version = useRef(0);
  return (
    <>
      <FormField
        label="Tìm địa chỉ cơ sở"
        value={query}
        onChangeText={(value) => {
          version.current++;
          setQuery(value);
          setItems([]);
          setEmpty(false);
        }}
      />
      <PrimaryButton
        label="Gợi ý địa chỉ"
        variant="secondary"
        disabled={query.trim().length < 3 || busy}
        onPress={() =>
          void run(async () => {
            const token = ++version.current;
            const results = await owner.workspace.searchAddress(query);
            if (token === version.current) {
              setItems(results);
              setEmpty(!results.length);
            }
          })
        }
      />
      {empty ? (
        <Copy>Chưa có gợi ý phù hợp. Bạn có thể nhập địa chỉ và tọa độ bên dưới.</Copy>
      ) : null}
      {items.map((item) => (
        <PrimaryButton
          key={item.id || item.refId}
          label={item.formattedAddress || item.title}
          variant="secondary"
          disabled={busy}
          onPress={() =>
            void run(async () => {
              const token = ++version.current;
              const resolved = await owner.workspace.resolveAddress(item.refId);
              if (token === version.current) {
                onSelect(resolved);
                setQuery(resolved.formattedAddress || resolved.title);
                setItems([]);
              }
            })
          }
        />
      ))}
    </>
  );
}
