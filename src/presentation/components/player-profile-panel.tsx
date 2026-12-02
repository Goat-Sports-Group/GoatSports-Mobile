import { useCallback } from 'react';
import { Copy, Title } from './feature-ui';
import { Card } from './ui';
import { ModalPanel } from './modal-panel';
import { RemoteState, useRemote } from './remote-data';
import { useApplication } from '../providers/application-provider';
export function PlayerProfilePanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { users, clientFeatures } = useApplication();
  const remote = useRemote(
    useCallback(
      async () => ({
        user: await users.getUserById(id),
        sports: await clientFeatures.getSportProfilesOf(id),
      }),
      [users, clientFeatures, id],
    ),
  );
  return (
    <ModalPanel visible title="Hồ sơ người chơi" onClose={onClose}>
      <RemoteState remote={remote}>
        {remote.data ? (
          <>
            <Title>{remote.data.user.fullName || remote.data.user.username}</Title>
            <Copy>@{remote.data.user.username}</Copy>
            {remote.data.sports.map((s) => (
              <Card key={s.profileId}>
                <Title>{s.sportType}</Title>
                <Copy>
                  {s.skillLevel} · ELO {s.eloRating} · {s.matchCount} trận
                </Copy>
                <Copy>
                  {s.preferredPositions?.join(', ')} · {s.playStyle}
                </Copy>
                <Copy>{s.city}</Copy>
              </Card>
            ))}
          </>
        ) : null}
      </RemoteState>
    </ModalPanel>
  );
}
