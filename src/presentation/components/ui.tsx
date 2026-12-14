import {
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon, type AppIconName } from './app-icon';
import { ThemeToggle } from './theme-controls';
import { publicImageUrl } from '../utils/public-image';
import { statusLabel } from '../utils/labels';
import { fonts, radius, shadow, useThemedStyles, type ThemeColors, useTheme } from '../theme/theme';

export function Screen({
  children,
  scroll = true,
  contentStyle,
  scrollRef,
  footer,
}: PropsWithChildren<{
  scroll?: boolean;
  contentStyle?: ViewStyle;
  scrollRef?: RefObject<ScrollView | null>;
  footer?: ReactNode;
}>) {
  const styles = useStyles();

  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 400,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <Animated.View
        style={[
          styles.flex,
          {
            opacity: entrance,
            transform: [
              { translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
            ],
          },
        ]}
      >
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.screenContent, contentStyle]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.screenContent, styles.flex, contentStyle]}>{children}</View>
        )}
        {footer}
      </Animated.View>
    </SafeAreaView>
  );
}

export function PageHeader({
  title,
  subtitle,
  onBack,
  action,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={onBack}
          hitSlop={8}
          style={styles.iconButton}
        >
          <AppIcon name="back" color={colors.text} />
        </Pressable>
      ) : null}
      <View style={styles.headerCopy}>
        <Text style={styles.eyebrow}>GOAT SPORTS</Text>
        <Text style={styles.pageTitle}>{title}</Text>
        {subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ThemeToggle />
        {action}
      </View>
    </View>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const styles = useStyles();

  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  icon,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  icon?: AppIconName;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  const inactive = Boolean(disabled || loading);
  const foreground =
    variant === 'secondary' || variant === 'ghost'
      ? colors.primary
      : variant === 'danger'
        ? colors.onDanger
        : colors.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'danger' && styles.buttonDanger,
        variant === 'ghost' && styles.buttonGhost,
        inactive && styles.buttonDisabled,
        pressed && styles.buttonPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <>
          {icon ? <AppIcon name={icon} size={19} color={foreground} /> : null}
          <Text
            style={[
              styles.buttonText,
              (variant === 'secondary' || variant === 'ghost') && styles.buttonSecondaryText,
              { color: foreground },
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function FormField({
  label,
  icon,
  helper,
  error,
  secureTextEntry,
  ...inputProps
}: TextInputProps & { label: string; icon?: AppIconName; helper?: string; error?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();

  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPassword = Boolean(secureTextEntry);

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputWrap, error && styles.inputError]}>
        {icon ? <AppIcon name={icon} size={19} color={colors.textMuted} /> : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          {...inputProps}
          secureTextEntry={isPassword && !passwordVisible}
          style={[styles.input, inputProps.multiline && styles.multilineInput, inputProps.style]}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
            accessibilityState={{ expanded: passwordVisible }}
            hitSlop={10}
            onPress={() => setPasswordVisible((visible) => !visible)}
            style={styles.passwordToggle}
          >
            <AppIcon
              name={passwordVisible ? 'visibilityOff' : 'visibility'}
              size={21}
              color={colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helperText}>{helper}</Text>
      ) : null}
    </View>
  );
}

export function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}) {
  const styles = useStyles();

  return (
    <View
      style={[
        styles.badge,
        tone === 'success' && styles.badgeSuccess,
        tone === 'warning' && styles.badgeWarning,
        tone === 'danger' && styles.badgeDanger,
        tone === 'info' && styles.badgeInfo,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          tone === 'success' && styles.badgeSuccessText,
          tone === 'warning' && styles.badgeWarningText,
          tone === 'danger' && styles.badgeDangerText,
          tone === 'info' && styles.badgeInfoText,
        ]}
      >
        {statusLabel(label)}
      </Text>
    </View>
  );
}

export function Avatar({
  uri,
  name,
  size = 48,
}: {
  uri?: string | null;
  name: string;
  size?: number;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [failedUri, setFailedUri] = useState<string | null>(null);

  if (uri && failedUri !== uri)
    return (
      <Image
        source={{ uri: publicImageUrl(uri) }}
        onError={() => setFailedUri(uri)}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surfaceMuted,
        }}
      />
    );
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  return (
    <View style={[styles.avatarFallback, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: Math.max(12, size * 0.29) }]}>
        {initials || 'GS'}
      </Text>
    </View>
  );
}

export function LoadingState({ label = 'Đang tải dữ liệu...' }: { label?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.stateWrap}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.stateText}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  description,
  icon = 'document',
}: {
  title: string;
  description?: string;
  icon?: AppIconName;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <Card style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <AppIcon name={icon} color={colors.primary} size={28} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.emptyDescription}>{description}</Text> : null}
    </Card>
  );
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const styles = useStyles();

  return (
    <ScrollView
      horizontal
      style={styles.segmentScroll}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.segmentRow}
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    screenContent: { padding: 18, paddingBottom: 42, gap: 16 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72 },
    headerCopy: { flex: 1, minWidth: 0 },
    eyebrow: {
      fontFamily: fonts.bold,
      fontSize: 10,
      letterSpacing: 1.35,
      color: colors.primary,
      marginBottom: 3,
    },
    pageTitle: { fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 31, color: colors.text },
    pageSubtitle: {
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 18,
      color: colors.textMuted,
      marginTop: 3,
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadow,
    },
    card: {
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadow,
    },
    button: {
      minHeight: 52,
      borderRadius: radius.md,
      backgroundColor: colors.primary,
      paddingHorizontal: 18,
      paddingVertical: 13,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
    },
    buttonSecondary: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.border,
    },
    buttonDanger: { backgroundColor: colors.danger },
    buttonGhost: { backgroundColor: 'transparent' },
    buttonDisabled: { opacity: 0.5 },
    buttonPressed: { transform: [{ scale: 0.985 }], opacity: 0.9 },
    buttonText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 14,
      flexShrink: 1,
      textAlign: 'center',
    },
    buttonSecondaryText: { color: colors.primaryDark },
    fieldWrap: { gap: 7 },
    fieldLabel: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.text,
      textTransform: 'uppercase',
      letterSpacing: 0.35,
    },
    inputWrap: {
      minHeight: 52,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    inputError: { borderColor: colors.danger },
    input: {
      flex: 1,
      minHeight: 50,
      paddingVertical: 0,
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 14,
    },
    passwordToggle: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
    multilineInput: { minHeight: 100, textAlignVertical: 'top', paddingVertical: 12 },
    helperText: {
      fontFamily: fonts.regular,
      fontSize: 11,
      lineHeight: 16,
      color: colors.textMuted,
    },
    errorText: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16, color: colors.danger },
    badge: {
      alignSelf: 'flex-start',
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
      backgroundColor: colors.surfaceMuted,
    },
    badgeText: {
      fontFamily: fonts.bold,
      fontSize: 10,
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    badgeSuccess: { backgroundColor: colors.primarySoft },
    badgeSuccessText: { color: colors.primaryDark },
    badgeWarning: { backgroundColor: colors.warningSoft },
    badgeWarningText: { color: colors.warning },
    badgeDanger: { backgroundColor: colors.dangerSoft },
    badgeDangerText: { color: colors.danger },
    badgeInfo: { backgroundColor: colors.infoSoft },
    badgeInfoText: { color: colors.info },
    avatarFallback: {
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { color: colors.onPrimary, fontFamily: fonts.extrabold },
    stateWrap: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 12 },
    stateText: { color: colors.textMuted, fontFamily: fonts.semibold, fontSize: 13 },
    emptyCard: { alignItems: 'center', paddingVertical: 30 },
    emptyIcon: {
      width: 58,
      height: 58,
      borderRadius: 20,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    emptyTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 15, textAlign: 'center' },
    emptyDescription: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 18,
      textAlign: 'center',
      marginTop: 5,
    },
    segmentScroll: { flexGrow: 0, flexShrink: 0 },
    segmentRow: { gap: 8, paddingRight: 12 },
    segment: {
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      paddingVertical: 11,
      minHeight: 44,
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    segmentActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    segmentText: { color: colors.textMuted, fontFamily: fonts.semibold, fontSize: 12 },
    segmentTextActive: { color: colors.onPrimary },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
