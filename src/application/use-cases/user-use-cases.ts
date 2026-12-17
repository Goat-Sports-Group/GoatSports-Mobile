import { EMAIL_PATTERN, isStrongPassword } from '@/domain';
import type { User } from '@/domain';
import type {
  CreateUserRequest,
  MediaAsset,
  PageResult,
  UpdateUserRequest,
  UserFilters,
} from '../dto';
import { ApplicationError } from '../errors';
import type { MediaPicker, StorageRepository, UserRepository } from '../ports';
import type { PasswordSecurityService } from '../password-security-service';

function escapeRsql(value: string): string {
  return value.replace(/'/g, "\\'");
}

export class UserUseCases {
  constructor(
    private readonly users: UserRepository,
    private readonly storage: StorageRepository,
    private readonly mediaPicker: MediaPicker,
    private readonly passwordSecurity: PasswordSecurityService,
  ) {}

  getUsers(page: number, size: number, filters: UserFilters = {}): Promise<PageResult<User>> {
    const parts: string[] = [];
    if (filters.keyword?.trim()) {
      const value = escapeRsql(filters.keyword.trim());
      parts.push(
        `(${['fullName', 'email', 'username'].map((field) => `${field} ~~ '*${value}*'`).join(' or ')})`,
      );
    }
    if (filters.status) parts.push(`status : '${escapeRsql(filters.status)}'`);
    if (filters.email?.trim()) parts.push(`email ~~ '*${escapeRsql(filters.email.trim())}*'`);
    if (filters.fullName?.trim())
      parts.push(`fullName ~~ '*${escapeRsql(filters.fullName.trim())}*'`);
    if (filters.fromDate) parts.push(`createdAt >= '${filters.fromDate}T00:00:00'`);
    if (filters.toDate) parts.push(`createdAt <= '${filters.toDate}T23:59:59'`);
    return this.users.getUsers({ page, size, filter: parts.join(' and ') });
  }

  getUserById(userId: string): Promise<User> {
    return this.users.getUserById(userId);
  }
  getDeletionBlockers() {
    return this.users.getDeletionBlockers();
  }
  sendDeletionCode() {
    return this.users.sendDeletionCode();
  }
  requestDeletion(code: string, confirmation: string) {
    if (
      !/^\d{6}$/.test(code.trim()) ||
      confirmation.normalize('NFC').trim().toUpperCase() !== 'XÓA'
    )
      throw new ApplicationError('Nhập mã email 6 chữ số và gõ XÓA để xác nhận.');
    return this.users.requestDeletion(code.trim());
  }
  changeStatus(userId: string, status: 'ACTIVE' | 'BLOCKED') {
    return this.users.changeStatus(userId, status);
  }

  async createUser(request: CreateUserRequest): Promise<User> {
    const payload = {
      ...request,
      username: request.username.trim(),
      fullName: request.fullName.trim(),
      email: request.email.trim(),
    };
    if (!payload.username || !payload.fullName)
      throw new ApplicationError('Tên đăng nhập và họ tên không được để trống.');
    if (!EMAIL_PATTERN.test(payload.email)) throw new ApplicationError('Email không hợp lệ.');
    if (!isStrongPassword(payload.password)) {
      throw new ApplicationError(
        'Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.',
      );
    }
    const password = await this.passwordSecurity.encrypt(payload.password);
    return this.users.createUser({ ...payload, password });
  }

  updateUser(userId: string, request: UpdateUserRequest): Promise<User> {
    const payload = {
      ...request,
      username: request.username.trim(),
      fullName: request.fullName.trim(),
      phone: request.phone?.trim(),
      country: request.country?.trim(),
    };
    if (!payload.username || !payload.fullName)
      throw new ApplicationError('Tên đăng nhập và họ tên không được để trống.');
    return this.users.updateUser(userId, payload);
  }

  assignRole(userId: string, roleId: string): Promise<User> {
    if (!roleId) throw new ApplicationError('Vui lòng chọn vai trò.');
    return this.users.assignRole(userId, roleId);
  }

  async updatePassword(userId: string, password: string, confirmPassword: string): Promise<void> {
    if (!isStrongPassword(password)) {
      throw new ApplicationError(
        'Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.',
      );
    }
    if (password !== confirmPassword) throw new ApplicationError('Mật khẩu xác nhận không khớp.');
    const [encryptedPassword, encryptedConfirmation] = await this.passwordSecurity.encryptMany([
      password,
      confirmPassword,
    ]);
    return this.users.updatePassword(userId, encryptedPassword, encryptedConfirmation);
  }

  verifyUser(userId: string, verified: boolean): Promise<void> {
    return this.users.verifyUser(userId, verified);
  }

  async pickAvatar(): Promise<MediaAsset | null> {
    return this.mediaPicker.pickImage();
  }

  async uploadAvatar(userId: string, asset: MediaAsset): Promise<void> {
    const presigned = await this.storage.getPresignedUrl(asset, 'avatars');
    await this.storage.upload(presigned.uploadUrl, asset);
    await this.users.updateAvatar(userId, presigned.objectKey);
  }

  getAvatarUrl(user: Pick<User, 'avatarUrl'>): string | null {
    if (!user.avatarUrl) return null;
    if (/^https?:\/\//.test(user.avatarUrl) || user.avatarUrl.startsWith('data:'))
      return user.avatarUrl;
    return this.users.getAvatarUrl(user.avatarUrl);
  }
}
