import { useCallback, useState } from 'react';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import { useApplication } from '../providers/application-provider';
import { Card, FormField, PrimaryButton } from './ui';
import { Copy } from './feature-ui';
import { ModalPanel } from './modal-panel';
import { Pager, RemoteState, useRemote } from './remote-data';

function VenueChoices({ onChange }: { onChange: (venue: OwnerVenueOverview) => void }) {
  const { platform } = useApplication();
  const [query, setQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(0);
  const remote = useRemote(
    useCallback(
      () => platform.workspace.venues({ page, size: 20, query: keyword }),
      [keyword, page, platform],
    ),
  );
  return (
    <>
      <FormField label="Tên / địa chỉ cơ sở" value={query} onChangeText={setQuery} />
      <PrimaryButton
        label="Tìm cơ sở"
        onPress={() => {
          setKeyword(query.trim());
          setPage(0);
        }}
      />
      <RemoteState remote={remote}>
        {remote.data?.items.map((v) => (
          <Card key={v.venueId}>
            <Copy>{v.address}</Copy>
            <PrimaryButton label={v.name} variant="secondary" onPress={() => onChange(v)} />
          </Card>
        ))}
        <Pager
          page={page}
          total={remote.data?.total ?? 0}
          onChange={setPage}
          loading={remote.loading}
        />
      </RemoteState>
    </>
  );
}
export function VenueBookingFilter({
  value,
  onChange,
}: {
  value: OwnerVenueOverview | null;
  onChange: (venue: OwnerVenueOverview | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PrimaryButton
        label={value ? `Cơ sở: ${value.name}` : 'Lọc theo cơ sở'}
        variant="secondary"
        onPress={() => setOpen(true)}
      />
      {value ? (
        <PrimaryButton label="Mọi cơ sở" variant="ghost" onPress={() => onChange(null)} />
      ) : null}
      <ModalPanel title="Chọn cơ sở" visible={open} onClose={() => setOpen(false)}>
        {open ? (
          <VenueChoices
            onChange={(v) => {
              onChange(v);
              setOpen(false);
            }}
          />
        ) : null}
      </ModalPanel>
    </>
  );
}
