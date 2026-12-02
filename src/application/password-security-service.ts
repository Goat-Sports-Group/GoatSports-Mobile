import { ApplicationError } from './errors';
import type { AuthRepository, PasswordCipher } from './ports';

export class PasswordSecurityService {
  private publicKeyPromise: Promise<string> | null = null;

  constructor(
    private readonly authRepository: AuthRepository,
    private readonly cipher: PasswordCipher,
  ) {}

  async encrypt(plainText: string): Promise<string> {
    const [encrypted] = await this.encryptMany([plainText]);
    return encrypted;
  }

  async encryptMany(values: string[]): Promise<string[]> {
    const publicKey = await this.getPublicKey();
    return values.map((value) => this.cipher.encrypt(value, publicKey));
  }

  private async getPublicKey(): Promise<string> {
    if (!this.publicKeyPromise) {
      this.publicKeyPromise = this.authRepository.getPublicKey().then((key) => {
        if (!key?.trim()) throw new ApplicationError('Máy chủ không trả về khóa bảo mật hợp lệ.');
        return key;
      }).catch((error) => {
        this.publicKeyPromise = null;
        throw error;
      });
    }
    return this.publicKeyPromise;
  }
}
