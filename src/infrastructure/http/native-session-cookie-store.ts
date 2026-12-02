import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const AUTH_COOKIE_NAMES = ['accessToken', 'refreshToken'] as const;
const STORAGE_PREFIX = 'goatsports.auth.cookie.';

type AuthCookieName = (typeof AUTH_COOKIE_NAMES)[number];

function storageKey(name: AuthCookieName): string {
  return `${STORAGE_PREFIX}${name}`;
}

function readCookieValue(setCookieHeader: string, name: AuthCookieName): string | null {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = setCookieHeader.match(new RegExp(`(?:^|,\\s*)${escapedName}=([^;,]*)`));
  return match ? match[1] : null;
}

/**
 * React Native's native cookie handling rejects the local backend cookies when
 * Android reaches the host through 10.0.2.2 while the backend sets
 * Domain=localhost. Keep only the two HttpOnly session cookies in encrypted
 * native storage and attach them explicitly to native API requests.
 */
export class NativeSessionCookieStore {
  private readonly cookies = new Map<AuthCookieName, string>();
  private loadPromise: Promise<void> | null = null;

  async getRequestHeader(): Promise<string | null> {
    if (Platform.OS === 'web') return null;
    await this.ensureLoaded();
    const values = AUTH_COOKIE_NAMES.flatMap((name) => {
      const value = this.cookies.get(name);
      return value ? [`${name}=${value}`] : [];
    });
    return values.length ? values.join('; ') : null;
  }

  async capture(headers: Headers): Promise<void> {
    if (Platform.OS === 'web') return;
    const setCookieHeader = headers.get('set-cookie');
    if (!setCookieHeader) return;

    await this.ensureLoaded();
    await Promise.all(AUTH_COOKIE_NAMES.map(async (name) => {
      const value = readCookieValue(setCookieHeader, name);
      if (value === null) return;
      if (!value) {
        this.cookies.delete(name);
        await this.deletePersisted(name);
        return;
      }
      this.cookies.set(name, value);
      await this.persist(name, value);
    }));
  }

  async clear(): Promise<void> {
    if (Platform.OS === 'web') return;
    this.cookies.clear();
    this.loadPromise = Promise.resolve();
    await Promise.all(AUTH_COOKIE_NAMES.map((name) => this.deletePersisted(name)));
  }

  private ensureLoaded(): Promise<void> {
    if (!this.loadPromise) this.loadPromise = this.load();
    return this.loadPromise;
  }

  private async load(): Promise<void> {
    try {
      const values = await Promise.all(
        AUTH_COOKIE_NAMES.map((name) => SecureStore.getItemAsync(storageKey(name))),
      );
      AUTH_COOKIE_NAMES.forEach((name, index) => {
        const value = values[index];
        if (value) this.cookies.set(name, value);
      });
    } catch {
      // A locked/unavailable keystore must not prevent the user from logging in.
    }
  }

  private async persist(name: AuthCookieName, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(storageKey(name), value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } catch {
      // Keep the session in memory when secure persistence is unavailable.
    }
  }

  private async deletePersisted(name: AuthCookieName): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(storageKey(name));
    } catch {
      // The in-memory value is already gone; stale native storage is harmless.
    }
  }
}
