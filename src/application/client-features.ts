import type { Booking, PublicVenueReview } from '@/domain';
import type { SkillLevel, SportType } from './community';

export interface Payment {
  paymentId: string;
  referenceId: string;
  amount: number;
  status: string;
  expiresAt?: string;
  failureReason?: string;
}
export interface PaymentAttempt {
  attemptId: string;
  paymentId: string;
  checkoutUrl?: string;
  deeplink?: string;
  qrCodeContent?: string;
  status: string;
}
export interface PaymentCheckout {
  payment: Payment;
  attempt: PaymentAttempt;
}
export interface Bank {
  bin: string;
  name: string;
  shortName: string;
  code: string;
}
export interface BankAccount {
  bankAccountId: string;
  bankBin: string;
  accountNumberLast4: string;
  accountName: string;
  status: string;
  isDefault: boolean;
}
export interface BankAccountRequest {
  bankBin: string;
  accountNumber: string;
  accountName: string;
}
export interface Refund {
  refundId: string;
  amount: number;
  status: string;
  claimable: boolean;
  reason?: string;
  failureReason?: string;
  description?: string;
  createdAt?: string;
}
export interface PayoutBalance {
  earned: number;
  refunded: number;
  withdrawn: number;
  onHold: number;
  available: number;
  holdDays: number;
  minimumWithdrawal: number;
}
export interface Withdrawal {
  settlementId: string;
  amount: number;
  status: string;
  failureReason?: string;
  requestedAt: string;
}
export interface PayoutEarning {
  paymentId: string;
  purpose: 'BOOKING_DEPOSIT' | 'BOOKING_REMAINING' | 'TOURNAMENT_FEE';
  referenceType: string;
  referenceId: string;
  amount: number;
  status: string;
  paidAt: string;
  onHold: boolean;
}
export interface SportAvailability {
  availabilityId?: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  timezone: string;
  active: boolean;
}
export interface SportProfileRequest {
  sportType: SportType;
  skillLevel: SkillLevel;
  preferredPositions: string[];
  playStyle?: string;
  city: string;
  latitude: number;
  longitude: number;
  playRadiusKm: number;
  availabilities: SportAvailability[];
  discoverable: boolean;
}
export interface SportProfile extends SportProfileRequest {
  profileId: string;
  eloRating: number;
  winRate: number;
  matchCount: number;
}
export interface SportHistory {
  resultId: string;
  title?: string;
  opponentName?: string;
  outcome: string;
  oldElo: number;
  newElo: number;
  delta: number;
  playedAt: string;
}
export interface SavedVenue {
  venueId: string;
  followedAt?: string;
}
export interface FavoriteStatus {
  venueId: string;
  followed: boolean;
  followerCount?: number;
}
export interface EncryptedPayload {
  encryptedKey: string;
  iv: string;
  encryptedData: string;
}
export interface PayloadCipher {
  encrypt(payload: object, publicKey: string): Promise<EncryptedPayload>;
}
export interface FileExporter {
  preview(bytes: Uint8Array, name: string, mimeType: string): Promise<void>;
  save(bytes: Uint8Array, name: string, mimeType: string): Promise<void>;
}
export interface ClientFeatureRepository {
  createDeposit(booking: Booking, idempotencyKey: string): Promise<Payment>;
  createAttempt(paymentId: string): Promise<PaymentAttempt>;
  getPayment(paymentId: string): Promise<Payment>;
  cancelPayment(paymentId: string): Promise<Payment>;
  review(bookingId: string, rating: number, content: string): Promise<PublicVenueReview>;
  getSavedVenues(): Promise<SavedVenue[]>;
  favoriteStatus(venueId: string): Promise<FavoriteStatus>;
  favorite(venueId: string, save: boolean): Promise<FavoriteStatus>;
  getBanks(): Promise<Bank[]>;
  getBankAccounts(): Promise<BankAccount[]>;
  getBankPublicKey(): Promise<string>;
  linkBankAccount(payload: EncryptedPayload): Promise<BankAccount>;
  changeBankAccount(action: 'default' | 'disable', payload: EncryptedPayload): Promise<void>;
  getRefunds(): Promise<Refund[]>;
  claimRefund(id: string): Promise<Refund>;
  getBalance(): Promise<PayoutBalance>;
  getWithdrawals(): Promise<Withdrawal[]>;
  getEarnings(): Promise<PayoutEarning[]>;
  withdraw(amount: number): Promise<Withdrawal>;
  getSportProfiles(): Promise<SportProfile[]>;
  getSportProfilesOf(userId: string): Promise<SportProfile[]>;
  saveSportProfile(payload: SportProfileRequest, id?: string): Promise<SportProfile>;
  deleteSportProfile(id: string): Promise<void>;
  sportHistory(sport: string): Promise<SportHistory[]>;
  changePassword(
    newPassword: string,
    confirmPassword: string,
    currentPassword?: string,
  ): Promise<void>;
}
