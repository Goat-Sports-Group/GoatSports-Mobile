import { ApplicationError, type PasswordCipher } from '@/application';
import './secure-random-polyfill';
import RsaEncryptor from 'jsencrypt';

export class RsaPasswordCipher implements PasswordCipher {
  encrypt(plainText: string, publicKey: string): string {
    if (!plainText) return '';
    const formattedKey = publicKey.includes('BEGIN PUBLIC KEY')
      ? publicKey
      : `-----BEGIN PUBLIC KEY-----\n${publicKey}\n-----END PUBLIC KEY-----`;
    const encryptor = new RsaEncryptor();
    encryptor.setPublicKey(formattedKey);
    const encrypted = encryptor.encrypt(plainText);
    if (!encrypted) throw new ApplicationError('Không thể mã hóa mật khẩu bằng khóa của máy chủ.');
    return encrypted;
  }
}
