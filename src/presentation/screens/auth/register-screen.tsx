import { getErrorMessage, passwordStrength } from '@/application';
import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthScaffold } from '../../components/auth-scaffold';
import { FormField, PrimaryButton, SegmentedControl } from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors } from '../../theme/theme';

export function RegisterScreen({
  onLogin,
  onVerification,
}: {
  onLogin: () => void;
  onVerification: (email: string) => void;
}) {
  const styles = useStyles();

  const { auth } = useApplication();
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ accountType?: string }>();
  const [accountType, setAccountType] = useState<'PLAYER' | 'VENUE_OWNER'>('PLAYER');
  useEffect(() => {
    setAccountType(params.accountType === 'VENUE_OWNER' ? 'VENUE_OWNER' : 'PLAYER');
  }, [params.accountType]);
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const strength = useMemo(() => passwordStrength(form.password), [form.password]);
  const update = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await auth.register({ ...form, accountType });
      showToast(
        `Đăng ký tài khoản ${form.username.trim()} thành công. Vui lòng xác thực email.`,
        'success',
      );
      onVerification(form.email.trim());
    } catch (error) {
      showToast(getErrorMessage(error, 'Đăng ký thất bại. Vui lòng thử lại.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScaffold title="Đăng ký" subtitle="Tạo tài khoản để tham gia hệ sinh thái thể thao GOAT">
      <SegmentedControl
        value={accountType}
        onChange={setAccountType}
        options={[
          { value: 'PLAYER', label: 'Người chơi' },
          { value: 'VENUE_OWNER', label: 'Chủ sân' },
        ]}
      />
      <FormField
        label="Tên đăng nhập"
        icon="person"
        value={form.username}
        onChangeText={update('username')}
        placeholder="Tối thiểu 3 ký tự"
        autoCapitalize="none"
      />
      <FormField
        label="Họ và tên"
        icon="person"
        value={form.fullName}
        onChangeText={update('fullName')}
        placeholder="Nguyễn Văn A"
      />
      <FormField
        label="Email"
        icon="mail"
        value={form.email}
        onChangeText={update('email')}
        placeholder="example@gmail.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <FormField
        label="Mật khẩu"
        icon="lock"
        value={form.password}
        onChangeText={update('password')}
        placeholder="Ít nhất 8 ký tự"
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
      <Text style={styles.helper}>Mật khẩu gồm chữ hoa, chữ thường, số và ký tự đặc biệt.</Text>
      <FormField
        label="Xác nhận mật khẩu"
        icon="lock"
        value={form.confirmPassword}
        onChangeText={update('confirmPassword')}
        placeholder="Nhập lại mật khẩu"
        secureTextEntry
      />
      <PrimaryButton label="Tạo tài khoản" onPress={submit} loading={loading} />
      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Đã có tài khoản? </Text>
        <Pressable onPress={onLogin} hitSlop={8}>
          <Text style={styles.linkText}>Đăng nhập</Text>
        </Pressable>
      </View>
    </AuthScaffold>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    strengthRow: { flexDirection: 'row', gap: 6, marginTop: -7 },
    strengthBar: { flex: 1, height: 4, borderRadius: radius.pill, backgroundColor: colors.border },
    strengthActive: { backgroundColor: colors.primary },
    helper: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      lineHeight: 15,
      marginTop: -8,
    },
    footerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    footerText: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13 },
    linkText: { color: colors.primary, fontFamily: fonts.bold, fontSize: 13 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
