import { createContext, useContext, useMemo } from 'react';
import type { ThemePreference } from '@/application';

export const colors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  primary: '#059669',
  primaryDark: '#047857',
  primarySoft: '#F0FDF4',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#E2E8F0',
  white: '#FFFFFF',
  onPrimary: '#FFFFFF',
  onDanger: '#FFFFFF',
  gold: '#D6A72E',
  warning: '#B76A00',
  warningSoft: '#FFF0D1',
  danger: '#C23D4A',
  dangerSoft: '#FDE8EB',
  info: '#2076A8',
  infoSoft: '#E4F3FC',
  overlay: 'rgba(7, 28, 19, 0.48)',
} as const;

export type ThemeColors = { [Key in keyof typeof colors]: string };
export const darkColors: ThemeColors = {
  background: '#0D1714',
  surface: '#14241E',
  surfaceMuted: '#20362B',
  primary: '#34D399',
  primaryDark: '#6EE7B7',
  primarySoft: '#153E2D',
  onPrimary: '#06281C',
  onDanger: '#421520',
  text: '#EFF7F2',
  textMuted: '#AAC0B3',
  border: '#334D3F',
  white: '#FFFFFF',
  gold: '#E9BE59',
  warning: '#F2C56B',
  warningSoft: '#40331D',
  danger: '#FB9DA9',
  dangerSoft: '#46242C',
  info: '#90C9F7',
  infoSoft: '#1C3549',
  overlay: 'rgba(0, 0, 0, 0.7)',
};
export const ThemeContext = createContext<{
  colors: ThemeColors;
  mode: 'light' | 'dark';
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => void;
}>({ colors, mode: 'light', preference: 'system', setPreference: () => {} });
export const useTheme = () => useContext(ThemeContext);
export function useThemedStyles<T>(factory: (palette: ThemeColors) => T): T {
  const { colors: palette } = useTheme();
  return useMemo(() => factory(palette), [factory, palette]);
}

export const fonts = {
  regular: 'BeVietnamPro-Regular',
  semibold: 'BeVietnamPro-SemiBold',
  bold: 'BeVietnamPro-Bold',
  extrabold: 'BeVietnamPro-ExtraBold',
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 24,
  xl: 28,
  pill: 999,
} as const;

export const shadow = {
  shadowColor: '#0F172A',
  shadowOffset: { width: 0, height: 12 },
  shadowOpacity: 0.06,
  shadowRadius: 24,
  elevation: 2,
} as const;
