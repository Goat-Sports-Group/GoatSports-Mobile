import { afterLoginDestination, blockedStatusFromQuery, getErrorMessage } from '@/application';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { AuthScaffold } from '../../components/auth-scaffold';
import { PrimaryButton } from '../../components/ui';
import { Copy } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';

WebBrowser.maybeCompleteAuthSession();
export function AuthCallbackScreen() {
  const { session } = useApplication();
  const router = useRouter();
  const params = useLocalSearchParams<{
    account?: string;
    appealToken?: string;
    email?: string;
    fullName?: string;
    codeSent?: string;
    redirect?: string;
  }>();
  const initial = useRef(params).current;
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const checking = useRef(false);
  const complete = useCallback(async () => {
    if (checking.current) return;
    checking.current = true;
    setBusy(true);
    setError(null);
    try {
      const blocked = blockedStatusFromQuery(initial);
      if (blocked) {
        router.replace({
          pathname: '/login',
          params: {
            account: blocked.code === 'ACCOUNT_BLOCKED' ? 'blocked' : 'inactive',
            email: blocked.email,
            fullName: blocked.code === 'ACCOUNT_BLOCKED' ? blocked.fullName : undefined,
            appealToken: blocked.code === 'ACCOUNT_BLOCKED' ? blocked.appealToken : undefined,
            codeSent: blocked.code === 'ACCOUNT_INACTIVE' ? String(blocked.codeSent) : undefined,
            redirect: initial.redirect,
          },
        });
        return;
      }
      await session.reload();
      if (!session.snapshot.user)
        throw new Error('Chưa nhận được phiên đăng nhập Google. Vui lòng về đăng nhập và thử lại.');
      router.replace(afterLoginDestination(session.snapshot.user, initial.redirect) as Href);
    } catch (cause) {
      setError(getErrorMessage(cause, 'Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.'));
    } finally {
      checking.current = false;
      setBusy(false);
    }
  }, [initial, router, session]);
  useEffect(() => {
    void complete();
  }, [complete]);
  return (
    <AuthScaffold
      title={error ? 'Chưa thể đăng nhập' : 'Đang hoàn tất đăng nhập'}
      subtitle="Google"
    >
      <Copy>{error || 'Ứng dụng đang kiểm tra phiên đăng nhập.'}</Copy>
      <PrimaryButton label="Kiểm tra lại phiên" loading={busy} onPress={() => void complete()} />
      <PrimaryButton
        label="Về đăng nhập"
        variant="secondary"
        onPress={() => router.replace('/login')}
      />
    </AuthScaffold>
  );
}
