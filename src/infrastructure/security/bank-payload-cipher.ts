import './secure-random-polyfill';
import { gcm } from '@noble/ciphers/aes';
import { getRandomBytes } from 'expo-crypto';
import { RsaPasswordCipher } from './rsa-password-cipher';
import type { PayloadCipher } from '@/application';

function base64(bytes: Uint8Array): string {
  return globalThis.btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
}
// JSON.stringify escapes lone surrogates; percent encoding works on Hermes
// without assuming the browser TextEncoder global exists.
function jsonBytes(payload: object): Uint8Array {
  const encoded = encodeURIComponent(JSON.stringify(payload));
  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i++) {
    if (encoded[i] === '%') {
      bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else bytes.push(encoded.charCodeAt(i));
  }
  return Uint8Array.from(bytes);
}
export class BankPayloadCipher implements PayloadCipher {
  async encrypt(payload: object, publicKey: string) {
    const key = getRandomBytes(32);
    const iv = getRandomBytes(12);
    try {
      const data = gcm(key, iv).encrypt(jsonBytes(payload));
      return {
        encryptedKey: new RsaPasswordCipher().encrypt(base64(key), publicKey),
        iv: base64(iv),
        encryptedData: base64(data),
      };
    } finally {
      key.fill(0);
    }
  }
}
