import { useCallback, useState } from 'react';
import { Card, EmptyState, PrimaryButton } from './ui';
import { Copy } from './feature-ui';
import { Pager, RemoteState, useRemote } from './remote-data';
import { useApplication, useSession } from '../providers/application-provider';

export function ClubTeammates({
  clubId,
  selected,
  limit,
  onChange,
}: {
  clubId: string;
  selected: string[];
  limit: number;
  onChange: (ids: string[]) => void;
}) {
  const { social, users } = useApplication();
  const { user } = useSession();
  const [page, setPage] = useState(0);
  const remote = useRemote(
    useCallback(async () => {
      const result = await social.workspace.clubMembers(clubId, page, 'ACTIVE');
      const people = await Promise.all(
        result.items
          .filter((m) => m.userId !== user?.userId)
          .map(async (m) => ({
            id: m.userId,
            name: await users
              .getUserById(m.userId)
              .then((u) => u.fullName || u.username)
              .catch(() => m.userId),
          })),
      );
      return { ...result, people };
    }, [clubId, page, social, user?.userId, users]),
  );
  return (
    <RemoteState remote={remote}>
      {!remote.data?.people.length ? (
        <EmptyState title="Không có đồng đội trong trang này" />
      ) : (
        remote.data.people.map((p) => (
          <Card key={p.id}>
            <PrimaryButton
              label={`${selected.includes(p.id) ? '✓ ' : ''}${p.name}`}
              variant="secondary"
              disabled={!selected.includes(p.id) && selected.length >= limit}
              onPress={() =>
                onChange(
                  selected.includes(p.id)
                    ? selected.filter((id) => id !== p.id)
                    : [...selected, p.id],
                )
              }
            />
          </Card>
        ))
      )}
      <Copy>
        Đã chọn {selected.length}/{limit} đồng đội
      </Copy>
      <Pager
        page={page}
        total={remote.data?.total ?? 0}
        loading={remote.loading}
        onChange={setPage}
      />
    </RemoteState>
  );
}
