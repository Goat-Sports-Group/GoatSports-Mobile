import type { Notification, AuditLog, OwnerApplication, Permission, Role, User } from '@/domain';
import type { AccountAppealRequest } from './account-appeals';
import type { GeocodingResult } from './home-location';
import type {
  CreateUserRequest,
  ForgotPasswordRequest,
  LoginRequest,
  MediaAsset,
  PageQuery,
  PageResult,
  PresignedUrl,
  RegisterRequest,
  RoleCreateRequest,
  RoleUpdateRequest,
  UpdateUserRequest,
  VerificationRequest,
  WeatherInfo,
  VenuePage,
  VenueSearchQuery,
  CreateBookingRequest,
} from './dto';

export interface AuthRepository {
  submitAccountAppeal(request: AccountAppealRequest): Promise<void>;
  login(request: LoginRequest): Promise<User>;
  register(request: RegisterRequest): Promise<User>;
  verify(request: VerificationRequest): Promise<void>;
  forgotPassword(request: ForgotPasswordRequest): Promise<void>;
  resendVerificationCode(email: string): Promise<void>;
  refresh(): Promise<User>;
  getCurrentUser(): Promise<User>;
  logout(): Promise<void>;
  getPublicKey(): Promise<string>;
  getGoogleLoginUrl(): string | null;
  getGoogleCallbackUrl(): string | null;
}

export interface PasswordCipher {
  encrypt(plainText: string, publicKey: string): string;
}

export interface UserRepository {
  getDeletionBlockers(): Promise<string[]>;
  sendDeletionCode(): Promise<void>;
  requestDeletion(code: string): Promise<string>;
  changeStatus(id: string, status: 'ACTIVE' | 'BLOCKED'): Promise<void>;
  getUsers(query: PageQuery): Promise<PageResult<User>>;
  getUserById(userId: string): Promise<User>;
  createUser(request: CreateUserRequest): Promise<User>;
  updateUser(userId: string, request: UpdateUserRequest): Promise<User>;
  assignRole(userId: string, roleId: string): Promise<User>;
  updatePassword(userId: string, newPassword: string, confirmPassword: string): Promise<void>;
  verifyUser(userId: string, verified: boolean): Promise<void>;
  updateAvatar(userId: string, objectKey: string): Promise<void>;
  getAvatarUrl(avatarKey: string): string;
}

export interface RoleRepository {
  getRoles(query: PageQuery): Promise<PageResult<Role>>;
  getRoleById(roleId: string): Promise<Role>;
  createRole(request: RoleCreateRequest): Promise<Role>;
  updateRole(request: RoleUpdateRequest): Promise<Role>;
  deleteRole(roleId: string): Promise<void>;
  setRoleActive(roleId: string, active: boolean): Promise<Role>;
}

export interface PermissionRepository {
  getPermissions(query: PageQuery): Promise<PageResult<Permission>>;
  create(request: Pick<Permission, 'name' | 'apiPath' | 'method' | 'module'>): Promise<Permission>;
  update(request: Permission): Promise<Permission>;
  delete(id: string): Promise<void>;
}

export interface OwnerApplicationRepository {
  getApplications(query: PageQuery): Promise<PageResult<OwnerApplication>>;
  getApplicationById(applicationId: string): Promise<OwnerApplication>;
  markViewed(applicationId: string): Promise<void>;
  approve(applicationId: string): Promise<void>;
  reject(applicationId: string, reason: string): Promise<void>;
  resolveFileUrl(fileUrlOrKey: string): Promise<string>;
}

export interface NotificationRepository {
  getSince(after: string, afterId?: string): Promise<{ items: Notification[]; hasMore: boolean }>;
  getNotificationPage(query: PageQuery): Promise<PageResult<Notification>>;
  getNotifications(query: PageQuery): Promise<Notification[]>;
  getUnreadCount(): Promise<number>;
  markAsRead(notificationId: string): Promise<Notification>;
  markAllAsRead(): Promise<void>;
  deleteNotification(notificationId: string): Promise<void>;
}

export interface NotificationRealtime {
  onConnected(listener: () => void): () => void;
  onSessionRevoked(listener: (reason: string) => void): () => void;
  connect(userId?: string, admin?: boolean): void;
  disconnect(): void;
  subscribe(listener: (notification: Notification) => void): () => void;
}

export interface AuditLogRepository {
  getStats(from: string, to: string): Promise<import('./dto').AuditLogServerStats>;
  getLogs(query: PageQuery): Promise<PageResult<AuditLog>>;
}

export interface WeatherRepository {
  getCurrentWeather(): Promise<WeatherInfo>;
}

export interface StorageRepository {
  getPresignedUrl(asset: MediaAsset, folder: string): Promise<PresignedUrl>;
  upload(uploadUrl: string, asset: MediaAsset): Promise<void>;
}

export interface MediaPicker {
  captureImage(): Promise<MediaAsset | null>;
  pickImage(options?: { crop?: boolean }): Promise<MediaAsset | null>;
  pickVideo(): Promise<MediaAsset | null>;
}

export interface VenueRepository {
  searchLocations(query: string): Promise<GeocodingResult[]>;
  reverseGeocode(latitude: number, longitude: number): Promise<GeocodingResult>;
  search(query: VenueSearchQuery): Promise<VenuePage>;
  getById(venueId: string): Promise<import('@/domain').Venue>;
  getCourtSlots(courtId: string, date: string): Promise<import('@/domain').TimeSlot[]>;
  getReviews(
    venueId: string,
    page?: number,
    size?: number,
  ): Promise<import('@/domain').PublicVenueReview[]>;
  getReviewPage(
    venueId: string,
    page?: number,
    size?: number,
  ): Promise<import('./dto').VenueReviewPage>;
}

export interface BookingRepository {
  create(request: CreateBookingRequest): Promise<import('@/domain').Booking>;
  getById(bookingId: string): Promise<import('@/domain').Booking>;
  getMyHistory(
    status: string | undefined,
    page: number,
    size: number,
  ): Promise<PageResult<import('@/domain').Booking>>;
  cancel(bookingId: string, reason: string): Promise<import('@/domain').BookingCancellation>;
  getAdminHistory(query: {
    venueId?: string;
    venueCourtId?: string;
    status?: string;
    query?: string;
    fromDate?: string;
    toDate?: string;
    page: number;
    size: number;
  }): Promise<PageResult<import('./owner/owner-booking').OwnerBooking>>;
  getAdminBooking(id: string): Promise<import('./owner/owner-booking').OwnerBooking>;
}
