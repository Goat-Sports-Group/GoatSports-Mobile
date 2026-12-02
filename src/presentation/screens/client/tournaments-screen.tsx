import { useCallback, useEffect, useState } from 'react';
import type { Tournament, TeamInvitation } from '@/application';
import {
  Card,
  EmptyState,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
} from '../../components/ui';
import {
  Copy,
  useFeatureStyles,
  sportOptions,
  Title,
  useAction,
} from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { formatCurrency } from '../../utils/formatters';
import { useLocalSearchParams } from 'expo-router';
export function TournamentsScreen({
  onBack,
  onTournament,
}: {
  onBack: () => void;
  onTournament: (id: string) => void;
}) {
  const featureStyles = useFeatureStyles();

  const { social } = useApplication();
  const { user } = useSession();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { run, busy } = useAction();
  const [items, setItems] = useState<Tournament[]>([]);
  const [invites, setInvites] = useState<TeamInvitation[]>([]);
  const [tab, setTab] = useState(
    user && ['mine', 'invitations'].includes(params.tab || '') ? params.tab! : 'explore',
  );
  const [q, setQ] = useState('');
  const [sport, setSport] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const load = useCallback(
    async (target = 0) => {
      if (tab === 'invitations') {
        setInvites(await social.workspace.tournamentInvitations());
        return;
      }
      const r = await social.workspace.tournamentPage(
        target,
        q,
        sport || undefined,
        status || undefined,
        tab === 'mine',
      );
      setItems(r.items);
      setPage(r.page);
      setPages(r.pages);
    },
    [q, social, sport, status, tab],
  );
  useEffect(() => {
    void run(() => load());
  }, [load, run]);
  return (
    <Screen>
      <PageHeader title="Giải đấu" onBack={onBack} />
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'explore', label: 'Khám phá' },
          ...(user
            ? [
                { value: 'mine', label: 'Tôi tham gia' },
                { value: 'invitations', label: 'Lời mời đội' },
              ]
            : []),
        ]}
      />
      {tab !== 'invitations' ? (
        <>
          <FormField label="Tìm giải" value={q} onChangeText={setQ} />
          <SegmentedControl
            value={sport}
            options={[{ value: '', label: 'Mọi môn' }, ...sportOptions]}
            onChange={setSport}
          />
          <SegmentedControl
            value={status}
            options={[
              '',
              'PUBLISHED',
              'REGISTRATION_OPEN',
              'REGISTRATION_CLOSED',
              'IN_PROGRESS',
              'COMPLETED',
              'CANCELLED',
            ].map((value) => ({ value, label: value || 'Mọi trạng thái' }))}
            onChange={setStatus}
          />
        </>
      ) : null}
      <PrimaryButton
        label="Tải lại"
        loading={busy}
        variant="secondary"
        onPress={() => void run(() => load())}
      />
      {tab === 'invitations' ? (
        invites.length ? (
          invites.map((i) => (
            <Card key={`${i.tournamentId}-${i.registrationId}`} style={featureStyles.card}>
              <Title>{i.tournamentName}</Title>
              <Copy>Đội {i.teamName}</Copy>
              <PrimaryButton
                label="Chấp nhận lời mời"
                loading={busy}
                onPress={() =>
                  void run(async () => {
                    await social.workspace.respondTournamentInvitation(
                      i.tournamentId,
                      i.registrationId,
                      true,
                    );
                    await load();
                  })
                }
              />
              <PrimaryButton
                label="Từ chối"
                loading={busy}
                variant="secondary"
                onPress={() =>
                  void run(async () => {
                    await social.workspace.respondTournamentInvitation(
                      i.tournamentId,
                      i.registrationId,
                      false,
                    );
                    await load();
                  })
                }
              />
            </Card>
          ))
        ) : (
          <EmptyState title="Không có lời mời tham gia đội" />
        )
      ) : items.length ? (
        items.map((t) => (
          <Card key={t.tournamentId} style={featureStyles.card}>
            <Title>{t.name}</Title>
            <StatusBadge label={t.status} />
            <Copy>
              {t.sportType} · {t.startDate} · {t.currentParticipants}/{t.maxParticipants} suất
            </Copy>
            <Copy>
              Phí {formatCurrency(t.entryFee)} · Giải thưởng {formatCurrency(t.prizePool)}
            </Copy>
            <PrimaryButton
              label="Xem giải"
              variant="secondary"
              onPress={() => onTournament(t.tournamentId)}
            />
          </Card>
        ))
      ) : (
        <EmptyState title="Chưa có giải phù hợp" />
      )}
      {tab !== 'invitations' && pages > 1 ? (
        <>
          <Copy>
            Trang {page + 1}/{pages}
          </Copy>
          <PrimaryButton
            label="Trang trước"
            disabled={page === 0 || busy}
            variant="secondary"
            onPress={() => void run(() => load(page - 1))}
          />
          <PrimaryButton
            label="Trang sau"
            disabled={page + 1 >= pages || busy}
            variant="secondary"
            onPress={() => void run(() => load(page + 1))}
          />
        </>
      ) : null}
    </Screen>
  );
}
