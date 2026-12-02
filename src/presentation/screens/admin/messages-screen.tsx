import { useRouter } from 'expo-router';
import { ChatListScreen } from '../client/chat-screen';
export function AdminMessagesScreen() {
  const router = useRouter();
  return (
    <ChatListScreen
      mode="admin"
      onBack={() => router.back()}
      onRoom={(id) => router.push({ pathname: '/messages/[id]', params: { id } })}
    />
  );
}
export function OwnerMessagesScreen() {
  const router = useRouter();
  return (
    <ChatListScreen
      mode="owner"
      onBack={() => router.back()}
      onRoom={(id) => router.push({ pathname: '/owner/messages/[id]', params: { id } })}
    />
  );
}
