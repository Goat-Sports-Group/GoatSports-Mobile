import type {
  Bank,
  BankAccount,
  ClientFeatureRepository,
  EncryptedPayload,
  FavoriteStatus,
  Payment,
  PaymentAttempt,
  PayoutBalance,
  PublicVenueReview,
  Refund,
  SavedVenue,
  SportHistory,
  SportProfile,
  SportProfileRequest,
  Withdrawal,
  Booking,
} from '@/application';
import type { HttpClient } from '../http/http-client';
const PAYMENT = '/payment-service/api/v1';
const SPORTS = '/auth-service/api/v1/users/me/sport-profiles';
const FAVORITES = '/social-service/api/v1/social/follows/venues';

export class HttpClientFeatureRepository implements ClientFeatureRepository {
  constructor(private readonly http: HttpClient) {}
  createDeposit(booking: Booking, key: string) {
    return this.http.post<Payment>(
      `${PAYMENT}/payments`,
      {
        referenceType: 'BOOKING',
        referenceId: booking.bookingId,
        purpose: 'BOOKING_DEPOSIT',
        amount: booking.depositAmount,
        currency: 'VND',
        description: `Cọc sân ${booking.bookingCode}`,
        expiresAt: booking.holdExpiresAt,
      },
      { 'Idempotency-Key': key },
    );
  }
  createAttempt(id: string) {
    return this.http.post<PaymentAttempt>(`${PAYMENT}/payments/${id}/attempts`, {
      method: 'BANK_TRANSFER',
      locale: 'vn',
    });
  }
  getPayment(id: string) {
    return this.http.get<Payment>(`${PAYMENT}/payments/${id}`);
  }
  cancelPayment(id: string) {
    return this.http.post<Payment>(`${PAYMENT}/payments/${id}/cancel`, {});
  }
  review(bookingId: string, rating: number, content: string) {
    return this.http.post<PublicVenueReview>('/venue-service/api/v1/player/reviews', {
      bookingId,
      rating,
      content,
    });
  }
  getSavedVenues() {
    return this.http.get<SavedVenue[]>(`${FAVORITES}/me`);
  }
  favoriteStatus(id: string) {
    return this.http.get<FavoriteStatus>(`${FAVORITES}/${id}`);
  }
  favorite(id: string, save: boolean) {
    return save
      ? this.http.post<FavoriteStatus>(`${FAVORITES}/${id}`, null)
      : this.http.delete<FavoriteStatus>(`${FAVORITES}/${id}`);
  }
  getBanks() {
    return this.http.get<Bank[]>(`${PAYMENT}/banks`);
  }
  getBankAccounts() {
    return this.http.get<BankAccount[]>(`${PAYMENT}/bank-accounts/me`);
  }
  async getBankPublicKey() {
    return (await this.http.get<{ publicKey: string }>(`${PAYMENT}/bank-accounts/public-key`))
      .publicKey;
  }
  linkBankAccount(payload: EncryptedPayload) {
    return this.http.post<BankAccount>(`${PAYMENT}/bank-accounts`, payload);
  }
  async changeBankAccount(action: 'default' | 'disable', payload: EncryptedPayload) {
    await this.http.patch(`${PAYMENT}/bank-accounts/${action}`, payload);
  }
  getRefunds() {
    return this.http.get<Refund[]>(`${PAYMENT}/refunds/me`);
  }
  claimRefund(id: string) {
    return this.http.post<Refund>(`${PAYMENT}/refunds/${id}/claim`, {});
  }
  getBalance() {
    return this.http.get<PayoutBalance>(`${PAYMENT}/payouts/me/balance`);
  }
  getWithdrawals() {
    return this.http.get<Withdrawal[]>(`${PAYMENT}/payouts/me`);
  }
  getEarnings() {
    return this.http.get<import('@/application').PayoutEarning[]>(`${PAYMENT}/payouts/me/earnings`);
  }
  withdraw(amount: number) {
    return this.http.post<Withdrawal>(`${PAYMENT}/payouts/me/withdraw`, { amount });
  }
  getSportProfiles() {
    return this.http.get<SportProfile[]>(SPORTS);
  }
  getSportProfilesOf(userId: string) {
    return this.http.get<SportProfile[]>(
      `/auth-service/api/v1/users/${encodeURIComponent(userId)}/sport-profiles`,
    );
  }
  saveSportProfile(payload: SportProfileRequest, id?: string) {
    return id
      ? this.http.put<SportProfile>(`${SPORTS}/${id}`, payload)
      : this.http.post<SportProfile>(SPORTS, payload);
  }
  deleteSportProfile(id: string) {
    return this.http.delete<void>(`${SPORTS}/${id}`);
  }
  sportHistory(sport: string) {
    return this.http.get<SportHistory[]>(`${SPORTS}/${sport}/history`);
  }
  changePassword(newPassword: string, confirmPassword: string, currentPassword?: string) {
    return currentPassword === undefined
      ? this.http.post<void>('/auth-service/api/v1/users/password', {
          newPassword,
          confirmPassword,
        })
      : this.http.put<void>('/auth-service/api/v1/users/password', {
          currentPassword,
          newPassword,
          confirmPassword,
        });
  }
}
