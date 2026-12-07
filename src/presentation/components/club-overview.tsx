import { useCallback } from 'react';
import { Text, View } from 'react-native';
import type { Club, ClubActivity } from '@/application';
import { Card, EmptyState, StatusBadge } from './ui';
import { Copy, Title, sportOptions, useFeatureStyles } from './feature-ui';
import { CommunityAction, CommunityActions } from './community-navigation';
import { RemoteState, useRemote } from './remote-data';
import { useApplication } from '../providers/application-provider';
import { formatDate, formatDateTime } from '../utils/formatters';

export function ClubOverview({
  club,
  activities,
  onTab,
}: {
  club: Club;
  activities: ClubActivity[];
  onTab: (tab: string) => void;
}) {
  const { social } = useApplication();
  const styles = useFeatureStyles();
  const matches = useRemote(
    useCallback(() => social.workspace.clubMatches(club.clubId, 0), [club.clubId, social]),
  );
  const upcoming = activities.filter((a) => Date.parse(a.endAt) >= Date.now()).slice(0, 3);
  return (
    <>
      <Card style={{ gap: 12 }}>
        <Title>Giới thiệu</Title>
        <Copy>{club.description || 'CLB chưa cập nhật phần giới thiệu.'}</Copy>
        <Copy>
          Môn thể thao:{' '}
          {sportOptions.find((s) => s.value === club.sportType)?.label ?? club.sportType}
        </Copy>
        <Copy>Địa điểm: {club.location || club.city || 'Chưa cập nhật'}</Copy>
        <Copy>
          {club.privacy === 'PRIVATE' ? 'Riêng tư' : 'Công khai'} ·{' '}
          {club.approvalMode === 'AUTO' ? 'Tham gia trực tiếp' : 'Duyệt thành viên'}
        </Copy>
        {club.tags?.length ? <Text style={styles.muted}>{club.tags.join(' · ')}</Text> : null}
      </Card>
      <Card style={{ gap: 12 }}>
        <Title>Trận đấu gần đây</Title>
        <RemoteState remote={matches}>
          {matches.data?.items.length ? (
            matches.data.items.slice(0, 3).map((m) => (
              <View key={m.matchId} style={{ gap: 6 }}>
                <Copy>
                  {club.name} vs {m.opponentName}
                </Copy>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <Title>
                    {m.clubScore} – {m.opponentScore}
                  </Title>
                  <StatusBadge
                    label={m.result === 'WIN' ? 'Thắng' : m.result === 'LOSS' ? 'Thua' : 'Hòa'}
                    tone={
                      m.result === 'WIN' ? 'success' : m.result === 'LOSS' ? 'danger' : 'neutral'
                    }
                  />
                  <Text style={styles.muted}>{formatDate(m.playedAt)}</Text>
                </View>
              </View>
            ))
          ) : (
            <Copy>Chưa có trận đấu nào.</Copy>
          )}
        </RemoteState>
        <CommunityAction
          label="Xem lịch sử thi đấu"
          icon="trophy"
          onPress={() => onTab('history')}
        />
      </Card>
      <Card style={{ gap: 12 }}>
        <Title>Lịch hoạt động sắp tới</Title>
        {upcoming.length ? (
          upcoming.map((a) => (
            <View key={a.activityId} style={{ gap: 4 }}>
              <Copy>{a.title}</Copy>
              <Text style={styles.muted}>
                {formatDateTime(a.startAt)} – {formatDateTime(a.endAt)}
              </Text>
            </View>
          ))
        ) : (
          <EmptyState title="Chưa có lịch hoạt động sắp tới" icon="calendar" />
        )}
        <CommunityAction
          label="Xem lịch hoạt động"
          icon="calendar"
          onPress={() => onTab('activities')}
        />
      </Card>
      <CommunityActions>
        <CommunityAction
          label={`Thành viên (${club.memberCount})`}
          icon="users"
          onPress={() => onTab('members')}
        />
        <CommunityAction label="Thư viện ảnh" icon="image" onPress={() => onTab('gallery')} />
      </CommunityActions>
    </>
  );
}
