import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { getErrorMessage } from '@/application';
import { useRouter } from 'expo-router';
import type { AssistantCard, AssistantReply } from '@/application/operations';
import { Card, PrimaryButton, StatusBadge } from '../../components/ui';
import { ChatComposer, ChatIconButton, ChatScaffold } from '../../components/chat-ui';
import { Copy, Title, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { AssistantMark, AssistantWindow } from '../../components/assistant-window';
import { SignInPrompt } from '../../components/sign-in-prompt';
import { assistantDestination } from '../../utils/assistant-links';
import { fonts, useThemedStyles, type ThemeColors } from '../../theme/theme';

interface Turn {
  question: string;
  reply: AssistantReply;
  feedback: boolean;
}
export function AssistantScreen({
  floating = false,
  visible = true,
  bottomOffset = 16,
  onMinimize = () => {},
  onClose = () => {},
}: {
  floating?: boolean;
  visible?: boolean;
  bottomOffset?: number;
  onMinimize?: () => void;
  onClose?: () => void;
} = {}) {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const scroll = useRef<ScrollView>(null);
  const nearBottom = useRef(true);
  const asking = useRef(false);
  const [replyPending, setReplyPending] = useState(false);
  const { operations } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const conversation = useRef(randomUUID());
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [failure, setFailure] = useState<{ question: string; message: string } | null>(null);
  useEffect(() => {
    if (visible) nearBottom.current = true;
  }, [visible]);
  const ask = async (message: string) => {
    if (!message.trim() || busy || asking.current || !user) return;
    asking.current = true;
    nearBottom.current = true;
    setReplyPending(true);
    setFailure(null);
    setPendingQuestion(message.trim());
    await run(async () => {
      try {
        const reply = await operations.ask(message.trim(), conversation.current);
        setTurns((previous) => [...previous, { question: message.trim(), reply, feedback: false }]);
        setInput('');
      } catch (error) {
        setFailure({ question: message.trim(), message: getErrorMessage(error) });
      }
    });
    asking.current = false;
    setReplyPending(false);
    setPendingQuestion('');
  };
  const open = (card: AssistantCard) => {
    const link = card.link || '';
    if (/^https?:\/\//i.test(link)) {
      void run(() => Linking.openURL(link));
      return;
    }
    const destination = assistantDestination(link);
    if (destination) {
      onMinimize();
      router.push(destination);
    }
  };
  const reset = () => {
    conversation.current = randomUUID();
    setTurns([]);
    setInput('');
    setFailure(null);
  };
  const footer =
    floating && !user ? (
      <SignInPrompt message="Đăng nhập để trò chuyện với GOAT AI." redirect="/player/assistant" />
    ) : (
      <ChatComposer
        value={input}
        onChangeText={setInput}
        onSend={() => void ask(input)}
        disabled={busy}
        sending={replyPending}
        placeholder="Hỏi GOAT AI bất kỳ điều gì..."
      />
    );
  const messages = (
    <ScrollView
      ref={scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      scrollEventThrottle={32}
      accessibilityLabel="Tin nhắn với GOAT AI"
      onScroll={({ nativeEvent }) => {
        nearBottom.current =
          nativeEvent.contentSize.height -
            nativeEvent.layoutMeasurement.height -
            nativeEvent.contentOffset.y <
          100;
      }}
      onContentSizeChange={() => {
        if (nearBottom.current) scroll.current?.scrollToEnd({ animated: true });
      }}
    >
      {!turns.length ? (
        <View style={styles.answerRow}>
          <View style={styles.miniAvatar}>
            <AssistantMark size={24} />
          </View>
          <Card style={[styles.reply, styles.answer]}>
            <Copy>
              Xin chào! Mình là GOAT AI. Mình tìm được sân, giá và giờ còn trống, giải đang mở đăng
              ký, CLB của bạn, tình trạng đơn đặt sân, và giải đáp chính sách đặt sân, hủy sân.
            </Copy>
            <View style={styles.suggestions}>
              {[
                'Lập lịch tập cho mình',
                'Giải đang mở đăng ký',
                'Đơn đặt sân của tôi',
                'Chính sách hủy sân',
              ].map((message) => (
                <Pressable
                  key={message}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy || !user }}
                  disabled={busy || !user}
                  onPress={() => void ask(message)}
                  style={styles.suggestion}
                >
                  <Text style={styles.suggestionText}>{message}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        </View>
      ) : null}
      {turns.map((turn, index) => (
        <View key={index} style={styles.turn}>
          <View style={styles.question}>
            <Text selectable style={styles.questionText}>
              {turn.question}
            </Text>
          </View>
          <View style={styles.answerRow}>
            <View style={styles.miniAvatar}>
              <AssistantMark size={24} />
            </View>
            <Card style={[styles.reply, styles.answer]}>
              <Copy>{turn.reply.answer}</Copy>
              {turn.reply.sources?.map((s, i) =>
                turn.reply.answer.includes(`[Nguồn ${i + 1}]`) ? (
                  <Copy key={i}>
                    [Nguồn {i + 1}] {s.title}
                    {s.heading ? ` · ${s.heading}` : ''}
                  </Copy>
                ) : null,
              )}
              {turn.reply.cards?.map((card, i) => (
                <Card key={i} style={styles.reply}>
                  {card.kind === 'PLAN' || card.kind === 'SESSION' ? (
                    <StatusBadge
                      label={card.kind === 'PLAN' ? 'Kế hoạch tập luyện' : 'Buổi tập'}
                      tone="info"
                    />
                  ) : null}
                  <Title>{card.title}</Title>
                  {card.subtitle ? <Copy>{card.subtitle}</Copy> : null}
                  {card.details?.map((d, j) => (
                    <Copy key={j}>{d}</Copy>
                  ))}
                  {card.link &&
                  (/^https?:\/\//i.test(card.link) || assistantDestination(card.link)) ? (
                    <PrimaryButton
                      label={
                        card.kind === 'WEB'
                          ? 'Đọc nguồn'
                          : card.kind === 'PLAN' || card.kind === 'SESSION'
                            ? 'Tìm sân phù hợp'
                            : 'Xem chi tiết'
                      }
                      variant="secondary"
                      onPress={() => open(card)}
                    />
                  ) : null}
                </Card>
              ))}
              {turn.reply.suggestedActions?.map((s, i) => (
                <PrimaryButton
                  key={i}
                  label={s}
                  variant="ghost"
                  disabled={busy}
                  onPress={() => void ask(s)}
                />
              ))}
              <PrimaryButton
                label={turn.feedback ? 'Đã gửi phản hồi' : 'Chưa hữu ích'}
                disabled={busy || turn.feedback}
                variant="secondary"
                onPress={() =>
                  void run(async () => {
                    await operations.workspace.feedback(
                      turn.reply.question || turn.question,
                      turn.reply.answer,
                      conversation.current,
                    );
                    setTurns((previous) =>
                      previous.map((t, i) => (i === index ? { ...t, feedback: true } : t)),
                    );
                  }, 'Đã gửi phản hồi để bổ sung kiến thức.')
                }
              />
            </Card>
          </View>
        </View>
      ))}
      {replyPending ? (
        <View style={styles.turn}>
          <View style={styles.question}>
            <Text style={styles.questionText}>{pendingQuestion}</Text>
          </View>
          <Text style={styles.pending} accessibilityLiveRegion="polite">
            GOAT AI đang trả lời...
          </Text>
        </View>
      ) : null}
      {failure ? (
        <Card style={styles.reply}>
          <Title>Chưa gửi được câu hỏi</Title>
          <Copy>{failure.message}</Copy>
          <PrimaryButton
            label="Thử lại câu hỏi"
            variant="secondary"
            disabled={busy}
            onPress={() => void ask(failure.question)}
          />
        </Card>
      ) : null}
      {floating && turns.length ? (
        <PrimaryButton
          label="Cuộc trò chuyện mới"
          icon="edit"
          variant="ghost"
          disabled={busy}
          onPress={reset}
        />
      ) : null}
    </ScrollView>
  );
  if (floating)
    return (
      <AssistantWindow
        visible={visible}
        bottomOffset={bottomOffset}
        onMinimize={onMinimize}
        onClose={() => {
          setInput('');
          onClose();
        }}
        footer={footer}
      >
        {messages}
      </AssistantWindow>
    );
  return (
    <ChatScaffold
      title="GOAT AI"
      subtitle="Trợ lý thể thao của bạn"
      onBack={() => router.back()}
      action={
        <ChatIconButton label="Cuộc trò chuyện mới" icon="edit" disabled={busy} onPress={reset} />
      }
      footer={footer}
    >
      {messages}
    </ChatScaffold>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    content: { padding: 12, paddingBottom: 20, gap: 16 },
    turn: { gap: 12 },
    question: {
      alignSelf: 'flex-end',
      maxWidth: '86%',
      borderRadius: 18,
      borderBottomRightRadius: 5,
      padding: 14,
      backgroundColor: '#12334B',
    },
    questionText: {
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 22,
      color: '#FFFFFF',
    },
    reply: { gap: 10, borderRadius: 16, borderTopLeftRadius: 5, padding: 12 },
    answer: { flex: 1, minWidth: 0 },
    answerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
    miniAvatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0A2033',
      marginTop: 2,
    },
    suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    suggestion: {
      flexGrow: 1,
      flexBasis: '45%',
      minHeight: 44,
      justifyContent: 'center',
      padding: 8,
      backgroundColor: colors.primarySoft,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 9,
    },
    suggestionText: {
      fontFamily: fonts.bold,
      fontSize: 10,
      lineHeight: 15,
      color: colors.primaryDark,
    },
    pending: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  });
