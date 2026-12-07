import { useState } from 'react';
import provinces from '@/application/vietnam-provinces.json';
import { FormField, PrimaryButton } from './ui';
import { ModalPanel } from './modal-panel';
export function ProvinceField({
  value,
  onChange,
  optional = true,
}: {
  value: string;
  onChange: (code: string) => void;
  optional?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  return (
    <>
      <PrimaryButton
        label={`Tỉnh/thành: ${provinces.find((p) => p.code === value)?.name || value || (optional ? 'Tất cả' : 'Chọn tỉnh/thành')}`}
        variant="secondary"
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
      />
      <ModalPanel visible={open} title="Chọn tỉnh/thành" onClose={() => setOpen(false)}>
        <FormField label="Tìm tỉnh/thành" value={query} onChangeText={setQuery} />
        {optional ? (
          <PrimaryButton
            label="Tất cả tỉnh/thành"
            variant="secondary"
            onPress={() => {
              onChange('');
              setOpen(false);
            }}
          />
        ) : null}
        {provinces
          .filter((p) => p.name.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')))
          .map((p) => (
            <PrimaryButton
              key={p.code}
              label={p.name}
              variant="secondary"
              onPress={() => {
                onChange(p.code);
                setOpen(false);
              }}
            />
          ))}
      </ModalPanel>
    </>
  );
}
