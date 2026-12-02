import { getErrorMessage, passwordStrength } from '@/application';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthScaffold } from '../../components/auth-scaffold';
import { FormField, PrimaryButton } from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors } from '../../theme/theme';

export function ForgotPasswordScreen({
  onLogin,
  onVerification,
}: {
  onLogin: () => void;
  onVerification: (email: string) => void;
}) {
  const styles = useStyles();

  const { auth } = useApplication();
  const { showToast } = useToast();
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const strength = useMemo(() => passwordStrength(form.password), [form.password]);
  const update = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setLoading(true);
    try {
      await auth.forgotPassword(form);
      showToast('Mã xác thực 6 chữ số đã được gửi tới email của bạn.', 'success');
      onVerification(form.email.trim());
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScaffold title="Khôi phục" subtitle="Đặt mật khẩu mới và xác nhận qua email">
      <FormField
        label="Email tài khoản"
        icon="mail"
        value={form.email}
        onChangeText={update('email')}
        placeholder="example@gmail.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <FormField
        label="Mật khẩu mới"
        icon="lockReset"
        value={form.password}
        onChangeText={update('password')}
        placeholder="Nhập mật khẩu mới"
        secureTextEntry
      />
      <View style={styles.strengthRow}>
        {[1, 2, 3, 4].map((step) => (
          <View
            key={step}
            style={[styles.strengthBar, strength >= step && styles.strengthActive]}
          />
        ))}
      </View>
      <FormField
        label="Xác nhận mật khẩu"
        icon="lock"
        value={form.confirmPassword}
        onChangeText={update('confirmPassword')}
        placeholder="Nhập lại mật khẩu"
        secureTextEntry
      />
      <PrimaryButton label="Gửi mã xác thực" onPress={submit} loading={loading} />
      <Pressable onPress={onLogin} style={styles.backLink}>
        <Text style={styles.linkText}>Quay lại đăng nhập</Text>
      </Pressable>
    </AuthScaffold>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    strengthRow: { flexDirection: 'row', gap: 6, marginTop: -7 },
    strengthBar: { flex: 1, height: 4, borderRadius: radius.pill, backgroundColor: colors.border },
    strengthActive: { backgroundColor: colors.primary },
    backLink: { alignItems: 'center', paddingVertical: 5 },
    linkText: { color: colors.primary, fontFamily: fonts.bold, fontSize: 13 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
