import { getErrorMessage } from '@/application';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AuthScaffold } from '../../components/auth-scaffold';
import { FormField, PrimaryButton } from '../../components/ui';
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors } from '../../theme/theme';

export function VerifyScreen({
  initialEmail,
  onLogin,
}: {
  initialEmail?: string;
  onLogin: () => void;
}) {
  const styles = useStyles();

  const { auth } = useApplication();
  const { showToast } = useToast();
  const [email, setEmail] = useState(initialEmail ?? '');
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(60);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const submit = async () => {
    setLoading(true);
    try {
      await auth.verify({ email, verificationCode: otp });
      showToast('Tài khoản đã được xác thực thành công.', 'success');
      onLogin();
    } catch (error) {
      showToast(getErrorMessage(error, 'Mã xác thực không chính xác hoặc đã hết hạn.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      await auth.resendVerificationCode(email);
      setOtp('');
      setCountdown(60);
      showToast('Đã gửi lại mã xác thực mới tới email của bạn.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể gửi lại mã xác thực.'), 'error');
    }
  };

  return (
    <AuthScaffold title="Xác thực OTP" subtitle="Nhập mã 6 chữ số đã được gửi tới email">
      <FormField
        label="Email"
        icon="mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        editable={!initialEmail}
      />
      <Text style={styles.otpLabel}>MÃ XÁC THỰC</Text>
      <Pressable onPress={() => inputRef.current?.focus()} style={styles.otpRow}>
        {Array.from({ length: 6 }).map((_, index) => (
          <View key={index} style={[styles.otpCell, otp.length === index && styles.otpCellActive]}>
            <Text style={styles.otpText}>{otp[index] ?? ''}</Text>
          </View>
        ))}
        <TextInput
          ref={inputRef}
          value={otp}
          onChangeText={(value) => setOtp(value.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          maxLength={6}
          style={styles.hiddenInput}
          autoFocus
        />
      </Pressable>
      <PrimaryButton
        label="Xác thực"
        onPress={submit}
        loading={loading}
        disabled={otp.length !== 6 || !email.trim()}
      />
      <View style={styles.resendRow}>
        <Text style={styles.mutedText}>Không nhận được mã? </Text>
        {countdown > 0 ? (
          <Text style={styles.mutedStrong}>Gửi lại sau {countdown}s</Text>
        ) : (
          <Pressable onPress={resend}>
            <Text style={styles.linkText}>Gửi lại mã</Text>
          </Pressable>
        )}
      </View>
      <Pressable onPress={onLogin} style={styles.backLink}>
        <Text style={styles.linkText}>Quay lại đăng nhập</Text>
      </Pressable>
    </AuthScaffold>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    otpLabel: { color: colors.text, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.4 },
    otpRow: { position: 'relative', flexDirection: 'row', justifyContent: 'space-between', gap: 7 },
    otpCell: {
      flex: 1,
      aspectRatio: 0.88,
      maxHeight: 58,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    otpCellActive: { borderColor: colors.primary, borderWidth: 2 },
    otpText: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 20 },
    hiddenInput: { position: 'absolute', opacity: 0, width: 1, height: 1 },
    resendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    mutedText: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12 },
    mutedStrong: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 12 },
    linkText: { color: colors.primary, fontFamily: fonts.bold, fontSize: 12 },
    backLink: { alignItems: 'center', paddingVertical: 5 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
