import { useRouter } from 'expo-router';
import { useApplication, useSession } from '../providers/application-provider';
import { useAction } from './feature-ui';
import { PrimaryButton } from './ui';
import { VenueAction } from './venue-action';

export function BusinessChatButton({
  ownerId,
  subjectType,
  subjectId,
  compact = false,
  returnTo,
}: {
  ownerId?: string | null;
  subjectType: 'VENUE' | 'TOURNAMENT' | 'BOOKING';
  subjectId: string;
  compact?: boolean;
  returnTo?: string;
}) {
  const router = useRouter();
  const { community } = useApplication();
  const { user } = useSession();
  const { busy, run } = useAction();
  if (!ownerId || ownerId === user?.userId) return null;
  const onPress = () => {
    if (!user) {
      if (returnTo) router.push({ pathname: '/login', params: { redirect: returnTo } });
      else router.push('/login');
      return;
    }
    void run(async () => {
      const room = await community.businessRoom(user.userId, { ownerId, subjectType, subjectId });
      router.push({ pathname: '/player/chat/[id]', params: { id: room.roomId } });
    });
  };
  if (compact)
    return (
      <VenueAction label="Nhắn tin" icon="chat-bubble-outline" busy={busy} onPress={onPress} />
    );
  return <PrimaryButton label="Nhắn tin" variant="secondary" loading={busy} onPress={onPress} />;
}
