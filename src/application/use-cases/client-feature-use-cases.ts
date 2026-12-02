import { BookingStatus, isStrongPassword } from '@/domain';
import type { Booking } from '@/domain';
import { ApplicationError } from '../errors';
import type {
  BankAccountRequest,
  ClientFeatureRepository,
  FileExporter,
  PayloadCipher,
  SportProfileRequest,
} from '../client-features';
import type { PasswordSecurityService } from '../password-security-service';

export class ClientFeatureUseCases {
  constructor(
    private readonly repo: ClientFeatureRepository,
    private readonly cipher: PayloadCipher,
    private readonly files: FileExporter,
    private readonly passwords: PasswordSecurityService,
  ) {}
  async checkout(booking: Booking, key: string) {
    if (booking.status !== BookingStatus.PENDING_PAYMENT)
      throw new ApplicationError('Đơn này không còn chờ thanh toán cọc.');
    if (!Number.isFinite(booking.depositAmount) || booking.depositAmount <= 0)
      throw new ApplicationError('Số tiền cọc không hợp lệ.');
    if (booking.holdExpiresAt && new Date(booking.holdExpiresAt).getTime() <= Date.now())
      throw new ApplicationError('Thời gian giữ sân đã hết.');
    const payment = await this.repo.createDeposit(booking, key);
    const attempt =
      payment.status === 'SUCCEEDED' ? null : await this.repo.createAttempt(payment.paymentId);
    return { payment, attempt };
  }
  getPayment(id: string) {
    return this.repo.getPayment(id);
  }
  cancelPayment(id: string) {
    return this.repo.cancelPayment(id);
  }
  review(id: string, rating: number, content: string) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
      throw new ApplicationError('Chọn từ 1 đến 5 sao.');
    return this.repo.review(id, rating, content.trim());
  }
  getSavedVenues() {
    return this.repo.getSavedVenues();
  }
  favoriteStatus(id: string) {
    return this.repo.favoriteStatus(id);
  }
  favorite(id: string, save: boolean) {
    return this.repo.favorite(id, save);
  }
  getBanks() {
    return this.repo.getBanks();
  }
  getBankAccounts() {
    return this.repo.getBankAccounts();
  }
  async linkBankAccount(request: BankAccountRequest) {
    if (
      !request.bankBin ||
      !/^\d{5,30}$/.test(request.accountNumber) ||
      !request.accountName.trim()
    )
      throw new ApplicationError('Nhập ngân hàng, số tài khoản và tên chủ tài khoản hợp lệ.');
    return this.repo.linkBankAccount(
      await this.cipher.encrypt(
        { ...request, accountName: request.accountName.trim().toUpperCase() },
        await this.repo.getBankPublicKey(),
      ),
    );
  }
  async changeBankAccount(action: 'default' | 'disable', bankAccountId: string) {
    return this.repo.changeBankAccount(
      action,
      await this.cipher.encrypt({ bankAccountId }, await this.repo.getBankPublicKey()),
    );
  }
  getRefunds() {
    return this.repo.getRefunds();
  }
  claimRefund(id: string) {
    return this.repo.claimRefund(id);
  }
  getBalance() {
    return this.repo.getBalance();
  }
  getWithdrawals() {
    return this.repo.getWithdrawals();
  }
  getEarnings() {
    return this.repo.getEarnings();
  }
  async withdraw(amount: number) {
    if (!Number.isSafeInteger(amount) || amount <= 0)
      throw new ApplicationError('Nhập số tiền nguyên dương.');
    const [balance, accounts] = await Promise.all([
      this.repo.getBalance(),
      this.repo.getBankAccounts(),
    ]);
    if (amount < balance.minimumWithdrawal || amount > balance.available)
      throw new ApplicationError(
        'Số tiền phải đạt mức rút tối thiểu và không vượt số dư khả dụng.',
      );
    if (!accounts.some((account) => account.isDefault && account.status === 'VERIFIED'))
      throw new ApplicationError('Cần tài khoản mặc định đã xác minh để rút tiền.');
    return this.repo.withdraw(amount);
  }
  getSportProfiles() {
    return this.repo.getSportProfiles();
  }
  getSportProfilesOf(userId: string) {
    return this.repo.getSportProfilesOf(userId);
  }
  saveSportProfile(request: SportProfileRequest, id?: string) {
    if (
      !request.city.trim() ||
      !Number.isFinite(request.latitude) ||
      Math.abs(request.latitude) > 90 ||
      !Number.isFinite(request.longitude) ||
      Math.abs(request.longitude) > 180 ||
      !Number.isFinite(request.playRadiusKm) ||
      request.playRadiusKm <= 0
    )
      throw new ApplicationError('Nhập thành phố, tọa độ và bán kính hợp lệ.');
    for (const slot of request.availabilities)
      if (
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime.slice(0, 5)) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.endTime.slice(0, 5)) ||
        slot.startTime >= slot.endTime
      )
        throw new ApplicationError('Giờ bắt đầu phải trước giờ kết thúc (HH:mm).');
    return this.repo.saveSportProfile(request, id);
  }
  deleteSportProfile(id: string) {
    return this.repo.deleteSportProfile(id);
  }
  sportHistory(sport: string) {
    return this.repo.sportHistory(sport);
  }
  async changePassword(password: string, confirmation: string, current?: string) {
    if (!isStrongPassword(password) || password !== confirmation)
      throw new ApplicationError('Mật khẩu phải đủ mạnh và xác nhận khớp.');
    const [next, confirm, old] = await this.passwords.encryptMany([
      password,
      confirmation,
      ...(current === undefined ? [] : [current]),
    ]);
    return this.repo.changePassword(next, confirm, old);
  }
  saveQr(bytes: Uint8Array, name: string) {
    return this.files.save(bytes, `${name.replace(/[^a-zA-Z0-9_-]/g, '')}.png`, 'image/png');
  }
}
