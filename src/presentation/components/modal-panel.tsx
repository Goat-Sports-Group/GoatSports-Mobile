import type { PropsWithChildren, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppIcon } from './app-icon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, radius, shadow, useThemedStyles, type ThemeColors, useTheme } from '../theme/theme';

export function ModalPanel({
  visible,
  title,
  subtitle,
  onClose,
  children,
  footer,
  closeDisabled = false,
  contentKey,
}: PropsWithChildren<{
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: ReactNode;
  closeDisabled?: boolean;
  contentKey?: string;
}>) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!closeDisabled) onClose();
      }}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} disabled={closeDisabled} onPress={onClose} />
        <View style={[styles.panel, { paddingBottom: insets.bottom }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.copy}>
              <Text style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              accessibilityState={{ disabled: closeDisabled }}
              disabled={closeDisabled}
              onPress={onClose}
              hitSlop={8}
              style={styles.closeButton}
            >
              <AppIcon name="close" color={colors.textMuted} size={22} />
            </Pressable>
          </View>
          <ScrollView
            key={contentKey}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end' },
    backdrop: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: colors.overlay,
    },
    panel: {
      maxHeight: '91%',
      minHeight: 280,
      backgroundColor: colors.background,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingTop: 9,
      ...shadow,
    },
    handle: {
      width: 42,
      height: 4,
      borderRadius: 4,
      alignSelf: 'center',
      backgroundColor: '#C7D2CC',
      marginBottom: 12,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingHorizontal: 20,
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    copy: { flex: 1, paddingRight: 10 },
    title: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 20 },
    subtitle: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 3,
    },
    closeButton: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: { padding: 20, gap: 14, paddingBottom: 30 },
    footer: {
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
