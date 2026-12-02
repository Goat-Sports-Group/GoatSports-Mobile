import { useCallback } from 'react';
import { Linking } from 'react-native';
import { useApplication } from '../providers/application-provider';
import { RemoteState, useRemote } from './remote-data';
import { Card, PrimaryButton } from './ui';
import { Copy, Title } from './feature-ui';
export function ExternalClaimReview({ applicationId }: { applicationId: string }) {
  const { externalVenues } = useApplication();
  const remote = useRemote(
    useCallback(
      () => externalVenues.workspace.claimReview(applicationId),
      [externalVenues, applicationId],
    ),
  );
  const review = remote.data;
  return (
    <RemoteState remote={remote}>
      {review ? (
        <Card>
          <Title>Nhận quản lý sân có sẵn: {review.venue.name}</Title>
          <Copy>
            {review.venue.address} · {review.region}
          </Copy>
          <Copy>
            {review.wantCount} muốn đặt online · {review.matchCount} kèo đã chơi
          </Copy>
          <Copy>
            {review.distanceMeters == null
              ? 'Hồ sơ chưa có tọa độ để đối chiếu.'
              : `Vị trí hồ sơ cách sân ${review.distanceMeters < 1000 ? `${Math.round(review.distanceMeters)} m` : `${(review.distanceMeters / 1000).toFixed(1)} km`}.`}
          </Copy>
          {review.farAway ? (
            <Copy>Cảnh báo: địa chỉ hồ sơ cách sân trên 300 m. Kiểm tra kỹ trước khi duyệt.</Copy>
          ) : null}
          {review.otherPendingClaims ? (
            <Copy>Có {review.otherPendingClaims} hồ sơ khác cũng đang nhận sân này.</Copy>
          ) : null}
          {review.venue.claimedVenueId ? (
            <Copy>Sân đã có cơ sở quản lý trên GOAT Sports.</Copy>
          ) : null}
          <PrimaryButton
            label="Xem vị trí sân được nhận"
            variant="secondary"
            onPress={() =>
              void Linking.openURL(
                `https://www.google.com/maps/dir/?api=1&destination=${review.venue.latitude},${review.venue.longitude}`,
              )
            }
          />
        </Card>
      ) : null}
    </RemoteState>
  );
}
