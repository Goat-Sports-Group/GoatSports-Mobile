import { useCallback, useRef, useState, type PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getErrorMessage, type SkillLevel, type SportType } from '@/application';
import { useToast } from '../providers/toast-provider';
import { fonts, useThemedStyles, type ThemeColors } from '../theme/theme';

export const sportOptions: { value: SportType; label: string }[] = [
  { value: 'FOOTBALL', label: 'Bóng đá' },
  { value: 'BADMINTON', label: 'Cầu lông' },
  { value: 'TENNIS', label: 'Tennis' },
  { value: 'BASKETBALL', label: 'Bóng rổ' },
  { value: 'PICKLEBALL', label: 'Pickleball' },
  { value: 'VOLLEYBALL', label: 'Bóng chuyền' },
];
export const skillOptions: { value: SkillLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Mới chơi' },
  { value: 'INTERMEDIATE', label: 'Trung bình' },
  { value: 'ADVANCED', label: 'Khá' },
  { value: 'PRO', label: 'Chuyên nghiệp' },
];
export const dayOptions = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
].map((value, i) => ({ value, label: i === 6 ? 'Chủ nhật' : `Thứ ${i + 2}` }));
const createFeatureStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: { gap: 12 },
    title: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
    text: {
      fontFamily: fonts.regular,
      fontSize: 13,
      lineHeight: 21,
      color: colors.text,
    },
    muted: {
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 19,
      color: colors.textMuted,
    },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    price: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.primary },
  });
export function useFeatureStyles() {
  return useThemedStyles(createFeatureStyles);
}
export function Title({ children }: PropsWithChildren) {
  const featureStyles = useFeatureStyles();

  return <Text style={featureStyles.title}>{children}</Text>;
}
export function Copy({ children }: PropsWithChildren) {
  const featureStyles = useFeatureStyles();

  return <Text style={featureStyles.text}>{children}</Text>;
}
export function Rows({ children }: PropsWithChildren) {
  const featureStyles = useFeatureStyles();

  return <View style={featureStyles.row}>{children}</View>;
}
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function useAction() {
  const [busy, setBusy] = useState(false);
  const pending = useRef(0);
  const { showToast } = useToast();
  const run = useCallback(
    async (action: () => Promise<unknown>, message?: string) => {
      pending.current += 1;
      setBusy(true);
      try {
        await action();
        if (message) showToast(message, 'success');
      } catch (e) {
        showToast(getErrorMessage(e), 'error');
      } finally {
        pending.current -= 1;
        setBusy(pending.current > 0);
      }
    },
    [showToast],
  );
  return { busy, run };
}
