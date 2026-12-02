import { useEffect, useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from './app-icon';
import { fonts, useThemedStyles, type ThemeColors } from '../theme/theme';

export function AssistantMark({ size = 32 }: { size?: number }) {
  return (
    <Image
      source={require('@/assets/branding/goat.png')}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}

export function AssistantLauncher({
  onPress,
  expanded = false,
  bottom,
}: {
  onPress: () => void;
  expanded?: boolean;
  bottom: number;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={expanded ? 'Thu nhỏ trợ lý GOAT AI' : 'Mở trợ lý GOAT AI'}
      accessibilityHint="Mở khung trò chuyện với trợ lý thể thao"
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.launcher,
        { bottom },
        expanded && styles.launcherOpen,
        pressed && styles.pressed,
      ]}
    >
      <AssistantMark size={46} />
      <View style={styles.launcherPresence} />
    </Pressable>
  );
}

export function AssistantWindow({
  visible,
  bottomOffset,
  onMinimize,
  onClose,
  footer,
  children,
}: PropsWithChildren<{
  visible: boolean;
  bottomOffset: number;
  onMinimize: () => void;
  onClose: () => void;
  footer: ReactNode;
}>) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    if (!visible) {
      setKeyboardVisible(false);
      return;
    }
    const shown = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [visible]);
  const compact = height < 560 || keyboardVisible;
  const bottom = compact ? Math.max(insets.bottom, 8) : bottomOffset + 76;
  const minimize = () => {
    Keyboard.dismiss();
    onMinimize();
  };
  const close = () => {
    Keyboard.dismiss();
    onClose();
  };
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={minimize}
      supportedOrientations={['portrait', 'landscape']}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={minimize} />
        <View
          pointerEvents="box-none"
          style={[styles.windowPosition, { paddingTop: insets.top + 12, paddingBottom: bottom }]}
        >
          <View
            accessibilityViewIsModal
            accessibilityLabel="Cuộc trò chuyện với GOAT AI"
            style={[
              styles.window,
              {
                width: Math.min(382, width - 24),
                height: Math.min(600, height - insets.top - 12 - bottom),
              },
            ]}
          >
            <View style={styles.header}>
              <View style={styles.avatar}>
                <AssistantMark />
              </View>
              <View style={styles.identity}>
                <Text style={styles.title}>GOAT AI</Text>
                <View style={styles.presenceRow}>
                  <View style={styles.presence} />
                  <Text style={styles.online}>Trực tuyến</Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thu nhỏ trợ lý"
                onPress={minimize}
                style={styles.headerButton}
              >
                <View style={{ transform: [{ rotate: '90deg' }] }}>
                  <AppIcon name="chevronRight" size={24} color="#D6E1E7" />
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đóng trợ lý"
                onPress={close}
                style={styles.headerButton}
              >
                <AppIcon name="close" size={22} color="#D6E1E7" />
              </Pressable>
            </View>
            <View style={styles.disclosure}>
              <AppIcon name="verified" size={18} color={styles.disclosureText.color} />
              <Text style={styles.disclosureText}>
                Trả lời từ dữ liệu và dịch vụ của GOAT Sports
              </Text>
            </View>
            <View style={styles.body}>{children}</View>
            {footer}
          </View>
        </View>
        {!compact ? <AssistantLauncher expanded onPress={minimize} bottom={bottomOffset} /> : null}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    overlay: { flex: 1 },
    windowPosition: {
      flex: 1,
      alignItems: 'flex-end',
      justifyContent: 'flex-end',
      paddingRight: 12,
    },
    window: {
      maxHeight: '100%',
      flexShrink: 1,
      overflow: 'hidden',
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#092C38',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.25,
      shadowRadius: 24,
      elevation: 16,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 10,
      gap: 8,
      backgroundColor: '#0A2033',
      minHeight: 72,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFFFFF14',
      borderWidth: 1,
      borderColor: '#FFFFFF24',
    },
    identity: { flex: 1, gap: 4 },
    title: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 15 },
    presenceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    presence: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#25CF82' },
    online: { color: '#C7D7DF', fontFamily: fonts.regular, fontSize: 11 },
    headerButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 11,
    },
    disclosure: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      paddingHorizontal: 12,
      paddingVertical: 10,
      backgroundColor: colors.primarySoft,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    disclosureText: {
      flex: 1,
      color: colors.primaryDark,
      fontFamily: fonts.bold,
      fontSize: 10,
      lineHeight: 15,
    },
    body: { flex: 1, minHeight: 0, backgroundColor: colors.background },
    launcher: {
      position: 'absolute',
      right: 16,
      width: 64,
      height: 64,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0A2033',
      borderRadius: 32,
      borderWidth: 3,
      borderColor: colors.surface,
      shadowColor: '#0A2936',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 8,
      zIndex: 20,
    },
    launcherOpen: { backgroundColor: '#008363' },
    launcherPresence: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor: '#21C67A',
      borderWidth: 3,
      borderColor: colors.surface,
    },
    pressed: { transform: [{ scale: 0.96 }] },
  });
