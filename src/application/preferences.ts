export type ThemePreference = 'system' | 'light' | 'dark';
export interface PreferencesRepository {
  loadTheme(): Promise<ThemePreference>;
  saveTheme(value: ThemePreference): Promise<void>;
}
