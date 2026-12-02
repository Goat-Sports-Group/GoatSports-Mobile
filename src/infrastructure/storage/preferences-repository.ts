import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { PreferencesRepository, ThemePreference } from '@/application/preferences';
const KEY = 'goat.theme';
export class DevicePreferencesRepository implements PreferencesRepository {
  async loadTheme(): Promise<ThemePreference> {
    try {
      const value =
        Platform.OS === 'web'
          ? globalThis.localStorage?.getItem(KEY)
          : await SecureStore.getItemAsync(KEY);
      return value === 'dark' || value === 'light' ? value : 'system';
    } catch {
      return 'system';
    }
  }
  async saveTheme(value: ThemePreference): Promise<void> {
    try {
      if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, value);
      else await SecureStore.setItemAsync(KEY, value);
    } catch {
      /* The selected appearance still applies when device storage is unavailable. */
    }
  }
}
