import {
  accountStatusFrom,
  afterLoginDestination,
  blockedStatusFromQuery,
  getErrorMessage,
  type AccountStatusError,
} from '@/application';
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { AuthScaffold } from '../../components/auth-scaffold';
import { AccountStatusPanel } from '../../components/account-status-panel';
import { FormField, PrimaryButton } from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, useThemedStyles, type ThemeColors } from '../../theme/theme';

WebBrowser.maybeCompleteAuthSession();

export function LoginScreen({
  onAuthenticated,
  onRegister,
  onForgotPassword,
}: {
  onAuthenticated: () => void;
  onRegister: () => void;
  onForgotPassword: () => void;
}) {
  const styles = useStyles();

  const { session, auth } = useApplication();
  const { showToast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [accountStatus, setAccountStatus] = useState<AccountStatusError | null>(null);
  const params = useLocalSearchParams<{
    account?: string;
    appealToken?: string;
    email?: string;
    fullName?: string;
    codeSent?: string;
    redirect?: string;
  }>();
  const { account, appealToken, email, fullName, codeSent } = params;
  useEffect(() => {
    const status = blockedStatusFromQuery({ account, appealToken, email, fullName, codeSent });
    if (status) {
      setAccountStatus(status);
      router.setParams({
        account: undefined,
        appealToken: undefined,
        email: undefined,
        fullName: undefined,
        codeSent: undefined,
      });
    }
  }, [account, appealToken, email, fullName, codeSent]);

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const user = await session.login(username, password);
      showToast(
        user.accountRestored
          ? 'Đã hủy yêu cầu xóa tài khoản. Tài khoản của bạn hoạt động bình thường.'
          : `Chào mừng ${user.fullName || user.username} đã quay trở lại!`,
        'success',
      );
      if (params.redirect)
        router.replace(afterLoginDestination(user, params.redirect) as import('expo-router').Href);
      else onAuthenticated();
    } catch (error) {
      const status = accountStatusFrom(error);
      if (status) {
        setPassword('');
        setAccountStatus(status);
      } else
        showToast(
          getErrorMessage(error, 'Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản.'),
          'error',
        );
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    if (loading) return;
    const url = auth.getGoogleLoginUrl();
    if (!url) {
      showToast('Đăng nhập Google chưa được cấu hình cho môi trường này.', 'info');
      return;
    }
    setLoading(true);
    try {
      const result = await WebBrowser.openAuthSessionAsync(url, auth.getGoogleCallbackUrl());
      if (result.type !== 'success') return;
      const callbackParams: Record<string, string> = {};
      new URL(result.url).searchParams.forEach((value, key) => {
        callbackParams[key] = value;
      });
      const blocked = blockedStatusFromQuery(callbackParams);
      if (blocked) {
        setAccountStatus(blocked);
        return;
      }
      await session.reload();
      if (session.snapshot.user) {
        if (params.redirect)
          router.replace(
            afterLoginDestination(
              session.snapshot.user,
              params.redirect,
            ) as import('expo-router').Href,
          );
        else onAuthenticated();
      } else
        showToast(
          'Đăng nhập Google hoàn tất nhưng ứng dụng chưa nhận được phiên đăng nhập.',
          'info',
        );
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể đăng nhập với Google.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScaffold title="Đăng nhập" subtitle="Đặt sân, tìm đồng đội và kết nối cùng GOAT Sports">
      <PrimaryButton
        label="Đăng nhập với Google"
        onPress={loginWithGoogle}
        variant="secondary"
        disabled={loading}
      />
      {accountStatus ? (
        <AccountStatusPanel
          status={accountStatus}
          redirect={params.redirect}
          onClose={() => setAccountStatus(null)}
        />
      ) : null}
      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>HOẶC DÙNG TÀI KHOẢN</Text>
        <View style={styles.divider} />
      </View>
      <FormField
        label="Email hoặc tên đăng nhập"
        icon="person"
        value={username}
        onChangeText={setUsername}
        placeholder="Nhập email hoặc tên đăng nhập"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
      />
      <FormField
        label="Mật khẩu"
        icon="lock"
        value={password}
        onChangeText={setPassword}
        placeholder="Nhập mật khẩu"
        secureTextEntry
        autoCapitalize="none"
        onSubmitEditing={submit}
      />
      <Pressable onPress={onForgotPassword} hitSlop={8} style={styles.forgotLink}>
        <Text style={styles.linkText}>Quên mật khẩu?</Text>
      </Pressable>
      <PrimaryButton
        label="Đăng nhập"
        onPress={submit}
        loading={loading}
        disabled={!username.trim() || !password}
      />
      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Chưa có tài khoản? </Text>
        <Pressable onPress={onRegister} hitSlop={8}>
          <Text style={styles.linkText}>Đăng ký ngay</Text>
        </Pressable>
      </View>
      <PrimaryButton
        label="Liên hệ hỗ trợ"
        variant="ghost"
        onPress={() => router.push('/support')}
      />
    </AuthScaffold>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    divider: { flex: 1, height: 1, backgroundColor: colors.border },
    dividerText: {
      color: colors.textMuted,
      fontFamily: fonts.bold,
      fontSize: 9,
      letterSpacing: 0.7,
    },
    forgotLink: { alignSelf: 'flex-end', marginTop: -4 },
    linkText: { color: colors.primary, fontFamily: fonts.bold, fontSize: 13 },
    footerRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 2,
    },
    footerText: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
