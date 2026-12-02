import { useEffect, useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ChatMessage } from '@/application';
import { AppIcon, type AppIconName } from './app-icon';
import { Avatar } from './ui';
import { PostMedia } from './post-media';
import { useApplication } from '../providers/application-provider';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';

export function ChatIconButton({
  label,
  icon,
  onPress,
  disabled = false,
  loading = false,
  filled = false,
}: {
  label: string;
  icon: AppIconName;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  filled?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const color = filled ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        filled && styles.sendButton,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} size="small" />
      ) : (
        <AppIcon name={icon} color={color} size={22} />
      )}
    </Pressable>
  );
}

export function ChatScaffold({
  title,
  subtitle,
  onBack,
  action,
  footer,
  children,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  onBack: () => void;
  action?: ReactNode;
  footer: ReactNode;
}>) {
  const styles = useThemedStyles(createStyles);
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.header}>
          <ChatIconButton label="Quay lại" icon="back" onPress={onBack} />
          <Avatar name={title} size={42} />
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {action}
        </View>
        <View style={styles.body}>{children}</View>
        {footer}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

function ChatImage({ storageKey, compact = false }: { storageKey: string; compact?: boolean }) {
  const { ownerApplications } = useApplication();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let active = true;
    setUrl('');
    setFailed(false);
    void ownerApplications
      .resolveFileUrl(storageKey)
      .then((value) => {
        if (active) {
          setUrl(value);
          setFailed(!value);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt, ownerApplications, storageKey]);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={failed ? 'Tải lại ảnh' : 'Xem ảnh đính kèm'}
        onPress={() => (failed ? setAttempt((v) => v + 1) : url && setVisible(true))}
        style={[styles.image, compact && styles.thumbnail]}
      >
        {failed ? (
          <AppIcon name="refresh" color={colors.textMuted} />
        ) : url ? (
          <Image
            source={{ uri: url }}
            style={styles.imageFill}
            resizeMode="cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </Pressable>
      {visible ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setVisible(false)}>
          <SafeAreaView style={styles.imageViewer}>
            <View style={styles.viewerToolbar}>
              <ChatIconButton label="Đóng ảnh" icon="close" onPress={() => setVisible(false)} />
            </View>
            <Image
              source={{ uri: url }}
              style={styles.fullImage}
              resizeMode="contain"
              accessibilityLabel="Ảnh đính kèm"
            />
          </SafeAreaView>
        </Modal>
      ) : null}
    </>
  );
}

export function ChatComposer({
  value,
  onChangeText,
  onSend,
  onPickImage,
  onCaptureImage,
  attachments = [],
  onRemoveAttachment,
  disabled = false,
  sending = false,
  uploading = false,
  maxLength = 2000,
  placeholder = 'Nhắn tin...',
  onBlur,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onPickImage?: () => void;
  onCaptureImage?: () => void;
  attachments?: NonNullable<ChatMessage['attachments']>;
  onRemoveAttachment?: (index: number) => void;
  disabled?: boolean;
  sending?: boolean;
  uploading?: boolean;
  maxLength?: number;
  placeholder?: string;
  onBlur?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [height, setHeight] = useState(44);
  useEffect(() => {
    if (!value) setHeight(44);
  }, [value]);
  const busy = disabled || sending || uploading;
  return (
    <View style={styles.composer}>
      {attachments.length || uploading ? (
        <ScrollView
          horizontal
          style={styles.trayScroll}
          contentContainerStyle={styles.tray}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel="Ảnh chờ gửi"
        >
          {attachments.map((attachment, index) => (
            <View key={`${attachment.storageKey}-${index}`} style={styles.draftImage}>
              <ChatImage storageKey={attachment.storageKey} compact />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Bỏ ảnh ${index + 1}`}
                disabled={busy}
                onPress={() => onRemoveAttachment?.(index)}
                style={styles.removeImage}
              >
                <AppIcon name="close" size={22} color={colors.text} />
              </Pressable>
            </View>
          ))}
          {uploading ? (
            <View style={styles.thumbnail}>
              <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải ảnh lên" />
            </View>
          ) : null}
          <Text style={styles.counter}>{attachments.length}/10</Text>
        </ScrollView>
      ) : null}
      <View style={styles.composerRow}>
        {onPickImage ? (
          <ChatIconButton
            label="Thêm ảnh"
            icon="image"
            disabled={busy || attachments.length >= 10}
            onPress={onPickImage}
          />
        ) : null}
        {onCaptureImage ? (
          <ChatIconButton
            label="Chụp ảnh"
            icon="camera"
            disabled={busy || attachments.length >= 10}
            onPress={onCaptureImage}
          />
        ) : null}
        <TextInput
          accessibilityLabel="Nội dung tin nhắn"
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
          editable={!busy}
          multiline
          maxLength={maxLength}
          scrollEnabled={height >= 120}
          onContentSizeChange={(event) =>
            setHeight(Math.max(44, Math.min(120, event.nativeEvent.contentSize.height)))
          }
          style={[styles.input, { height }]}
        />
        <ChatIconButton
          label="Gửi tin nhắn"
          icon="send"
          filled
          loading={sending}
          disabled={busy || (!value.trim() && !attachments.length)}
          onPress={onSend}
        />
      </View>
      {value.length >= maxLength - 100 ? (
        <Text style={styles.limit}>
          {value.length}/{maxLength}
        </Text>
      ) : null}
    </View>
  );
}

export function ChatDateDivider({ date, unread = false }: { date?: string; unread?: boolean }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.divider}>
      <Text style={[styles.dividerText, unread && styles.unreadText]}>
        {unread
          ? 'Tin nhắn chưa đọc'
          : date
            ? new Date(date).toLocaleDateString('vi-VN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })
            : ''}
      </Text>
    </View>
  );
}

export function ChatMessageItem({
  message,
  mine,
  showSender,
}: {
  message: ChatMessage;
  mine: boolean;
  showSender: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const read =
    message.status === 'READ' || message.receipts?.some((receipt) => receipt.status === 'READ');
  return (
    <View style={[styles.messageRow, mine && styles.myMessageRow]}>
      <View style={styles.messageContent}>
        {showSender ? (
          <Text style={styles.sender}>{message.senderName || 'Người dùng GOAT'}</Text>
        ) : null}
        <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
          {message.deleted || message.content ? (
            <Text
              selectable
              style={[
                styles.messageText,
                mine && styles.myMessageText,
                message.deleted && styles.deleted,
              ]}
            >
              {message.deleted ? 'Tin nhắn đã bị xóa' : message.content}
            </Text>
          ) : null}
          {!message.deleted
            ? message.attachments?.map((attachment, index) =>
                attachment.type === 'IMAGE' ? (
                  <ChatImage
                    key={`${attachment.storageKey}-${index}`}
                    storageKey={attachment.storageKey}
                  />
                ) : (
                  <PostMedia
                    key={`${attachment.storageKey}-${index}`}
                    attachments={[{ ...attachment, displayOrder: index }]}
                  />
                ),
              )
            : null}
        </View>
        <Text style={[styles.messageTime, mine && styles.myMessageTime]}>
          {new Date(message.createdAt).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
          {mine
            ? ` · ${read ? 'Đã đọc' : message.status === 'DELIVERED' ? 'Đã nhận' : 'Đã gửi'}`
            : ''}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 8,
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    headerCopy: { flex: 1, minWidth: 0 },
    headerTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 16, lineHeight: 23 },
    headerSubtitle: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 11,
      lineHeight: 17,
    },
    body: { flex: 1, minHeight: 0, backgroundColor: colors.background },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    sendButton: { backgroundColor: colors.primary },
    disabled: { opacity: 0.4 },
    pressed: { opacity: 0.65 },
    composer: {
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      paddingHorizontal: 8,
      paddingVertical: 10,
    },
    composerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
    input: {
      flex: 1,
      minWidth: 0,
      minHeight: 44,
      maxHeight: 120,
      marginRight: 6,
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      color: colors.text,
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 21,
      textAlignVertical: 'top',
    },
    trayScroll: { flexGrow: 0 },
    tray: { paddingHorizontal: 4, paddingTop: 4, paddingBottom: 10, gap: 8, alignItems: 'center' },
    draftImage: { paddingTop: 4, paddingRight: 4 },
    thumbnail: {
      width: 72,
      height: 72,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceMuted,
    },
    removeImage: {
      position: 'absolute',
      top: 0,
      right: 0,
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    counter: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 11,
      paddingHorizontal: 4,
    },
    limit: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      textAlign: 'right',
      paddingTop: 4,
      paddingRight: 52,
    },
    divider: { alignItems: 'center', marginVertical: 14 },
    dividerText: {
      color: colors.textMuted,
      backgroundColor: colors.surfaceMuted,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 5,
      fontFamily: fonts.semibold,
      fontSize: 10,
    },
    unreadText: { color: colors.primary, backgroundColor: colors.primarySoft },
    messageRow: {
      flexDirection: 'row',
      justifyContent: 'flex-start',
      paddingHorizontal: 14,
      paddingVertical: 4,
    },
    myMessageRow: { justifyContent: 'flex-end' },
    messageContent: { maxWidth: '84%', gap: 4 },
    sender: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 11,
      marginLeft: 10,
      marginBottom: 2,
    },
    bubble: {
      borderRadius: 18,
      paddingHorizontal: 14,
      paddingVertical: 10,
      gap: 8,
      overflow: 'hidden',
    },
    mine: { backgroundColor: colors.primary, borderBottomRightRadius: 5 },
    theirs: {
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      borderBottomLeftRadius: 5,
    },
    messageText: {
      color: colors.text,
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 22,
      flexShrink: 1,
    },
    myMessageText: { color: colors.onPrimary },
    deleted: { fontStyle: 'italic', opacity: 0.7 },
    messageTime: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 10,
      lineHeight: 15,
      marginHorizontal: 4,
      marginBottom: 3,
    },
    myMessageTime: { textAlign: 'right' },
    image: {
      width: 220,
      maxWidth: '100%',
      height: 180,
      borderRadius: 10,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    imageFill: { width: '100%', height: '100%' },
    imageViewer: { flex: 1, backgroundColor: colors.background },
    viewerToolbar: { alignItems: 'flex-end', paddingHorizontal: 12, paddingVertical: 8 },
    fullImage: { flex: 1, width: '100%' },
  });
