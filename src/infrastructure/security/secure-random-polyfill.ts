import { getRandomValues } from 'expo-crypto';
import { Platform } from 'react-native';

type GlobalWithBrowserAliases = typeof globalThis & {
  crypto?: Crypto;
  self?: typeof globalThis;
  window?: typeof globalThis;
};

const root = globalThis as GlobalWithBrowserAliases;

if (Platform.OS !== 'web') {
  if (!root.crypto?.getRandomValues) {
    Object.defineProperty(root, 'crypto', {
      configurable: true,
      value: { getRandomValues },
    });
  }
  if (!root.self) Object.defineProperty(root, 'self', { configurable: true, value: root });
  if (!root.window) Object.defineProperty(root, 'window', { configurable: true, value: root });
}
