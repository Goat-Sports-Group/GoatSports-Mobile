import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import type { ThemePreference } from '@/application';
import { useApplication } from './application-provider';
import { colors, darkColors, ThemeContext } from '../theme/theme';

export function ThemeProvider({ children }: PropsWithChildren) {
  const { preferences } = useApplication();
  const scheme = useColorScheme();
  const [preference, setValue] = useState<ThemePreference>('system');
  const touched = useRef(false);
  useEffect(() => {
    let active = true;
    void preferences.loadTheme().then((value) => {
      if (active && !touched.current) setValue(value);
    });
    return () => {
      active = false;
    };
  }, [preferences]);
  const setPreference = useCallback(
    (value: ThemePreference) => {
      touched.current = true;
      setValue(value);
      void preferences.saveTheme(value);
    },
    [preferences],
  );
  const mode = preference === 'system' ? (scheme === 'dark' ? 'dark' : 'light') : preference;
  const palette = mode === 'dark' ? darkColors : colors;
  useEffect(() => {
    if (Platform.OS !== 'web')
      Appearance.setColorScheme(preference === 'system' ? null : preference);
  }, [preference]);
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.background).catch(() => undefined);
    if (typeof document !== 'undefined') {
      document.documentElement.style.colorScheme = mode;
      document.body.style.backgroundColor = palette.background;
    }
  }, [mode, palette]);
  const value = useMemo(
    () => ({ colors: palette, mode, preference, setPreference }),
    [palette, mode, preference, setPreference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
