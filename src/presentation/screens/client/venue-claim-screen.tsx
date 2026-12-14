import { useCallback } from 'react';
import { isBackOfficeRole, workspaceHome } from '@/application';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApplication, useSession } from '../../providers/application-provider';
import { RemoteState, useRemote } from '../../components/remote-data';
import { Card, PageHeader, PrimaryButton, Screen } from '../../components/ui';
import { Copy, Title } from '../../components/feature-ui';
import { ExternalVenueCard, ExternalVenueDemandPanel } from '../../components/external-venues';

export function VenueClaimScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { externalVenues } = useApplication();
  const { user } = useSession();
  const router = useRouter();
  const remote = useRemote(
    useCallback(() => externalVenues.workspace.get(id), [externalVenues, id]),
  );
  const redirect = `/owner/applications?claim=${encodeURIComponent(id)}`;
  return (
    <Screen>
      <PageHeader
        title="Sân thể thao"
        onBack={() =>
          router.canGoBack()
            ? router.back()
            : router.replace(user ? workspaceHome(user) : '/player/venues')
        }
      />
      <RemoteState remote={remote}>
        {remote.data ? (
          <>
            <ExternalVenueCard
              venue={remote.data}
              showPlayerActions={!user || user.role?.name === 'PLAYER'}
            >
              <ExternalVenueDemandPanel venue={remote.data} />
            </ExternalVenueCard>
            {!remote.data.claimedVenueId && !isBackOfficeRole(user?.role?.name) ? (
              <Card>
                <Title>Bạn là chủ sân này?</Title>
                <Copy>
                  Nhận quản lý sân để mở đặt sân online, thu cọc và quản lý lịch. Hồ sơ sẽ được điền
                  sẵn thông tin sân và gửi quản trị viên duyệt.
                </Copy>
                {user?.role?.name === 'VENUE_OWNER' || user?.role?.name === 'PLAYER' ? (
                  <PrimaryButton
                    label="Nhận quản lý sân này"
                    onPress={() =>
                      router.push({
                        pathname:
                          user.role.name === 'VENUE_OWNER'
                            ? '/owner/applications'
                            : '/player/owner-application',
                        params: { claim: id },
                      })
                    }
                  />
                ) : (
                  <>
                    <PrimaryButton
                      label="Đăng ký làm chủ sân"
                      onPress={() =>
                        router.push({
                          pathname: '/register',
                          params: { accountType: 'VENUE_OWNER', redirect },
                        })
                      }
                    />
                    <PrimaryButton
                      label="Đăng nhập tài khoản chủ sân"
                      variant="secondary"
                      onPress={() => router.push({ pathname: '/login', params: { redirect } })}
                    />
                  </>
                )}
              </Card>
            ) : null}
          </>
        ) : null}
      </RemoteState>
    </Screen>
  );
}
