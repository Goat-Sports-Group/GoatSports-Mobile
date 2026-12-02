import { EMAIL_PATTERN, isStrongPassword } from '@/domain';
import type { User } from '@/domain';
import type { AccountAppealRequest } from '../account-appeals';
import type {
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  VerificationRequest,
} from '../dto';
import { ApplicationError } from '../errors';
import type { AuthRepository } from '../ports';
import type { PasswordSecurityService } from '../password-security-service';

export class AuthUseCases {
  constructor(
    private readonly repository: AuthRepository,
    private readonly passwordSecurity: PasswordSecurityService,
  ) {}

  submitAccountAppeal(request: AccountAppealRequest): Promise<void> {
    const subject = request.subject.trim();
    const message = request.message.trim();
    if (!request.appealToken.trim())
      throw new ApplicationError('Đăng nhập lại để nhận mã gửi khiếu nại.');
    if (!subject || subject.length > 150)
      throw new ApplicationError('Tiêu đề phải từ 1 đến 150 ký tự.');
    if (message.length < 10 || message.length > 4000)
      throw new ApplicationError('Nội dung phải từ 10 đến 4000 ký tự.');
    return this.repository.submitAccountAppeal({
      appealToken: request.appealToken,
      subject,
      message,
    });
  }

  async login(request: LoginRequest): Promise<User> {
    const username = request.username.trim();
    if (!username || !request.password) {
      throw new ApplicationError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
    }
    const password = await this.passwordSecurity.encrypt(request.password);
    return this.repository.login({ ...request, username, password });
  }

  async register(request: RegisterRequest): Promise<User> {
    const payload = {
      ...request,
      username: request.username.trim(),
      fullName: request.fullName.trim(),
      email: request.email.trim(),
    };
    if (!['PLAYER', 'VENUE_OWNER'].includes(payload.accountType))
      throw new ApplicationError('Chọn loại tài khoản người chơi hoặc chủ sân.');
    if (
      payload.username.length < 3 ||
      payload.username.length > 50 ||
      /\s/.test(payload.username)
    ) {
      throw new ApplicationError('Tên đăng nhập cần 3–50 ký tự, không có khoảng trắng.');
    }
    if (payload.fullName.length < 2 || payload.fullName.length > 100)
      throw new ApplicationError('Họ tên cần 2–100 ký tự.');
    if (!EMAIL_PATTERN.test(payload.email) || payload.email.length > 254)
      throw new ApplicationError('Email không hợp lệ.');
    this.ensurePassword(payload.password, payload.confirmPassword);
    const [password, confirmPassword] = await this.passwordSecurity.encryptMany([
      payload.password,
      payload.confirmPassword,
    ]);
    return this.repository.register({ ...payload, password, confirmPassword });
  }

  verify(request: VerificationRequest): Promise<void> {
    const email = request.email.trim();
    if (!EMAIL_PATTERN.test(email)) throw new ApplicationError('Email không hợp lệ.');
    if (!/^\d{6}$/.test(request.verificationCode)) {
      throw new ApplicationError('Mã xác thực phải gồm 6 chữ số.');
    }
    return this.repository.verify({ ...request, email });
  }

  async forgotPassword(request: ForgotPasswordRequest): Promise<void> {
    const email = request.email.trim();
    if (!EMAIL_PATTERN.test(email)) throw new ApplicationError('Email không hợp lệ.');
    this.ensurePassword(request.password, request.confirmPassword);
    const [password, confirmPassword] = await this.passwordSecurity.encryptMany([
      request.password,
      request.confirmPassword,
    ]);
    return this.repository.forgotPassword({ ...request, email, password, confirmPassword });
  }

  resendVerificationCode(email: string): Promise<void> {
    const normalizedEmail = email.trim();
    if (!EMAIL_PATTERN.test(normalizedEmail)) throw new ApplicationError('Email không hợp lệ.');
    return this.repository.resendVerificationCode(normalizedEmail);
  }

  refresh(): Promise<User> {
    return this.repository.refresh();
  }

  getCurrentUser(): Promise<User> {
    return this.repository.getCurrentUser();
  }

  logout(): Promise<void> {
    return this.repository.logout();
  }

  getGoogleLoginUrl(): string | null {
    return this.repository.getGoogleLoginUrl();
  }

  getGoogleCallbackUrl(): string | null {
    return this.repository.getGoogleCallbackUrl();
  }

  private ensurePassword(password: string, confirmPassword: string): void {
    if (!isStrongPassword(password)) {
      throw new ApplicationError(
        'Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.',
      );
    }
    if (password !== confirmPassword) throw new ApplicationError('Mật khẩu xác nhận không khớp.');
  }
}
