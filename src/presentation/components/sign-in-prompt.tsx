import { useRouter, usePathname, useLocalSearchParams } from 'expo-router';
import { playerReturnPath } from '@/application';
import { Copy } from './feature-ui';
import { Card, PrimaryButton } from './ui';
export function SignInPrompt({
  message = 'Đăng nhập để tham gia và quản lý hoạt động của bạn.',
  redirect,
}: {
  message?: string;
  redirect?: string;
}) {
  const router = useRouter();
  const path = usePathname();
  const params = useLocalSearchParams();
  return (
    <Card style={{ gap: 12 }}>
      <Copy>{message}</Copy>
      <PrimaryButton
        label="Đăng nhập"
        onPress={() =>
          router.push({
            pathname: '/login',
            params: { redirect: redirect ?? playerReturnPath(path, params) },
          })
        }
      />
      <PrimaryButton
        label="Tạo tài khoản"
        variant="secondary"
        onPress={() => router.push('/register')}
      />
    </Card>
  );
}
