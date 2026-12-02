import { useCallback, useState } from 'react';
import { Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, EmptyState, FormField, PrimaryButton, SegmentedControl } from './ui';
import { Copy, Title, useAction } from './feature-ui';
import { ConfirmAction, Pager, RemoteState, useRemote } from './remote-data';
import { ModalPanel } from './modal-panel';
import { useApplication, useSession } from '../providers/application-provider';

export function ClubGallery({
  id,
  canUpload,
  admin,
}: {
  id: string;
  canUpload: boolean;
  admin: boolean;
}) {
  const { social } = useApplication();
  const { user } = useSession();
  const { busy, run } = useAction();
  const [page, setPage] = useState(0);
  const remote = useRemote(
    useCallback(() => social.workspace.clubPhotos(id, page), [id, page, social]),
  );
  return (
    <>
      {canUpload ? (
        <PrimaryButton
          label="Thêm ảnh vào album"
          loading={busy}
          onPress={() =>
            void run(async () => {
              const photo = await social.attachImage('clubs/gallery');
              if (photo) {
                await social.workspace.addClubPhotos(id, [photo.storageKey]);
                await remote.reload();
              }
            })
          }
        />
      ) : null}
      <RemoteState remote={remote}>
        {!remote.data?.items.length ? (
          <EmptyState title="Album chưa có ảnh" />
        ) : (
          remote.data.items.map((p) => (
            <Card key={p.photoId}>
              <Image
                source={{ uri: p.imageUrl }}
                style={{ width: '100%', height: 240, borderRadius: 12 }}
                resizeMode="contain"
                accessibilityLabel="Ảnh câu lạc bộ"
              />
              {admin || p.uploadedByUserId === user?.userId ? (
                <ConfirmAction
                  label="Xóa ảnh"
                  danger
                  description="Gỡ ảnh này khỏi album câu lạc bộ?"
                  action={async () => {
                    await social.workspace.deleteClubPhoto(id, p.photoId);
                    await remote.reload();
                  }}
                />
              ) : null}
            </Card>
          ))
        )}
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
export function ClubHistory({ id, canShare }: { id: string; canShare: boolean }) {
  const { social } = useApplication();
  const router = useRouter();
  const { busy, run } = useAction();
  const [page, setPage] = useState(0);
  const [tournamentId, setTournamentId] = useState('');
  const [shareId, setShareId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const tournaments = useRemote(
    useCallback(() => social.workspace.clubTournaments(id), [id, social]),
  );
  const matches = useRemote(
    useCallback(
      () => social.workspace.clubMatches(id, page, tournamentId || undefined),
      [id, page, social, tournamentId],
    ),
  );
  return (
    <>
      <Title>Giải đã tham gia</Title>
      <RemoteState remote={tournaments}>
        {!tournaments.data?.length ? (
          <EmptyState title="Chưa tham gia giải" />
        ) : (
          tournaments.data.map((t) => (
            <Card key={t.tournamentId}>
              <Title>
                {t.champion ? '🏆 ' : ''}
                {t.name}
              </Title>
              <Copy>
                {t.teamName} · {t.status} · {t.startDate} — {t.endDate}
              </Copy>
              <Copy>
                {t.played} trận · Thắng {t.won} · Hòa {t.drawn} · Thua {t.lost} · Hạng{' '}
                {t.rank ?? '—'}
              </Copy>
              <PrimaryButton
                label="Xem giải"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/player/tournaments/[id]',
                    params: { id: t.tournamentId },
                  })
                }
              />
              {canShare ? (
                <PrimaryButton
                  label="Chia sẻ thành tích"
                  variant="ghost"
                  onPress={() => {
                    setShareId(t.tournamentId);
                    setTitle(t.name);
                    setContent('');
                  }}
                />
              ) : null}
            </Card>
          ))
        )}
        <SegmentedControl
          value={tournamentId}
          onChange={(v) => {
            setTournamentId(v);
            setPage(0);
          }}
          options={[
            { value: '', label: 'Mọi trận' },
            ...(tournaments.data?.map((t) => ({ value: t.tournamentId, label: t.name })) ?? []),
          ]}
        />
      </RemoteState>
      <Title>Lịch sử thi đấu</Title>
      <RemoteState remote={matches}>
        {!matches.data?.items.length ? (
          <EmptyState title="Chưa có trận đấu" />
        ) : (
          matches.data.items.map((m) => (
            <Card key={m.matchId}>
              <Title>
                {m.opponentName} · {m.clubScore}–{m.opponentScore}
              </Title>
              <Copy>
                {m.result === 'WIN' ? 'Thắng' : m.result === 'LOSS' ? 'Thua' : 'Hòa'} ·{' '}
                {m.friendly ? 'Giao hữu' : m.tournamentName} · {m.playedAt}
              </Copy>
              {m.eloChange == null ? null : <Copy>Thay đổi ELO: {m.eloChange}</Copy>}
            </Card>
          ))
        )}
        <Pager
          page={page}
          total={matches.data?.total ?? 0}
          onChange={setPage}
          loading={matches.loading}
        />
      </RemoteState>
      <ModalPanel
        title="Chia sẻ thành tích CLB"
        visible={!!shareId}
        onClose={() => {
          if (!busy) setShareId('');
        }}
      >
        <FormField label="Tiêu đề" value={title} onChangeText={setTitle} />
        <FormField label="Nội dung" value={content} onChangeText={setContent} multiline />
        <PrimaryButton
          label="Chia sẻ lên bảng tin"
          disabled={!title.trim()}
          loading={busy}
          onPress={() =>
            void run(async () => {
              await social.workspace.shareClubTournament(
                id,
                shareId,
                title.trim(),
                content.trim() || null,
              );
              setShareId('');
            }, 'Đã chia sẻ thành tích.')
          }
        />
      </ModalPanel>
    </>
  );
}
