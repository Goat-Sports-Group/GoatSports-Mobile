export enum UserStatus {
  ACTIVE = 'ACTIVE',
  ACTIVATED = 'ACTIVATED',
  INACTIVE = 'INACTIVE',
  PENDING = 'PENDING',
  BLOCKED = 'BLOCKED',
  PENDING_DELETION = 'PENDING_DELETION',
  DELETED = 'DELETED',
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

export enum OwnerApplicationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export enum BusinessType {
  INDIVIDUAL = 'INDIVIDUAL',
  COMPANY = 'COMPANY',
}

export enum DocumentType {
  ID_CARD = 'ID_CARD',
  ID_CARD_FRONT = 'ID_CARD_FRONT',
  ID_CARD_BACK = 'ID_CARD_BACK',
  BUSINESS_LICENSE = 'BUSINESS_LICENSE',
  VENUE_IMAGE = 'VENUE_IMAGE',
}

export enum NotificationStatus {
  UNREAD = 'UNREAD',
  READ = 'READ',
}

export enum NotificationType {
  OWNER_APPLICATION = 'OWNER_APPLICATION',
  SYSTEM = 'SYSTEM',
  USER = 'USER',
  BOOKING = 'BOOKING',
  PAYMENT = 'PAYMENT',
  REFUND = 'REFUND',
  REVIEW = 'REVIEW',
  CHECK_IN = 'CHECK_IN',
  MESSAGE = 'MESSAGE',
  CLUB = 'CLUB',
  TOURNAMENT = 'TOURNAMENT',
  CONTENT_MODERATION = 'CONTENT_MODERATION',
  REPORT_EXPORT = 'REPORT_EXPORT',
  VENUE = 'VENUE',
}

export interface Permission {
  permissionId: string;
  name: string;
  apiPath: string;
  method: string;
  module: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Role {
  roleId: string;
  name: string;
  description?: string;
  active: boolean;
  permissions?: Permission[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UserRole {
  roleId: string;
  name: string;
}

export interface User {
  accountRestored?: boolean;
  userId: string;
  email: string;
  username: string;
  fullName: string;
  avatarUrl?: string;
  status: string;
  gender?: string;
  authProviders?: string[];
  hasPassword?: boolean;
  phone?: string;
  country?: string;
  role: UserRole;
  permissions?: string[];
  createdAt: string;
  updatedAt: string;
  keycloakId?: string;
  authProvider?: string;
}

export interface OwnerApplicationAddress {
  addressId: string;
  address: string;
  ward: string;
  district: string;
  city: string;
  province: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface OwnerApplicationDocument {
  ownerApplicationDocumentId: string;
  documentType: DocumentType;
  fileUrl: string;
}

export interface OwnerApplication {
  claimedExternalVenueId?: string | null;
  ownerApplicationId: string;
  userId: string;
  fullName: string;
  phone: string;
  email: string;
  businessName: string;
  businessType: BusinessType;
  taxCode: string;
  identityNumber: string;
  status: OwnerApplicationStatus;
  rejectReason?: string;
  reviewerId?: string;
  reviewedAt?: string;
  createdAt?: string;
  address: OwnerApplicationAddress;
  documents: OwnerApplicationDocument[];
}

export interface Notification {
  notificationId: string;
  receiverId: string;
  title: string;
  content: string;
  type: NotificationType;
  status: NotificationStatus;
  referenceId?: string;
  referenceType?: string | null;
  createdAt: string;
  readAt?: string;
}

export interface AuditLog {
  sourceService?: string | null;
  eventType?: string | null;
  correlationId?: string | null;
  resourceType?: string | null;
  resourceId?: string | null;
  httpMethod?: string | null;
  requestUri?: string | null;
  userAgent?: string | null;
  logId: string;
  userId: string;
  action: string;
  description: string;
  ipAddress: string;
  statusCode: number;
  timestamp: string;
  errorMessage?: string;
}

export enum BookingStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  CONFIRMED = 'CONFIRMED',
  CHECKED_IN = 'CHECKED_IN',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REFUND_PENDING = 'REFUND_PENDING',
  REFUNDED = 'REFUNDED',
  EXPIRED = 'EXPIRED',
  NO_SHOW = 'NO_SHOW',
}

export enum TimeSlotStatus {
  AVAILABLE = 'AVAILABLE',
  LOCKED = 'LOCKED',
  BOOKED = 'BOOKED',
  MAINTENANCE = 'MAINTENANCE',
  TOURNAMENT = 'TOURNAMENT',
}

export interface VenueCourt {
  venueCourtId: string;
  venueId?: string;
  sportType: string;
  name: string;
  capacity: number;
  surfaceType?: string;
  indoor?: boolean;
  active: boolean;
  availabilityStatus?: string | null;
}

export interface VenueFacilityLayoutItem {
  id: string;
  type:
    | 'COURT'
    | 'RECEPTION'
    | 'ENTRANCE'
    | 'PARKING'
    | 'LOCKER'
    | 'WC'
    | 'WAITING'
    | 'CAFE'
    | 'STORAGE'
    | 'CUSTOM';
  courtId?: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zoneId?: string;
}

export interface VenueFacilityLayoutZone {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface VenueFacilityLayout {
  version: number;
  venueId: string;
  items: VenueFacilityLayoutItem[];
  zones: VenueFacilityLayoutZone[];
  updatedAt?: string;
}
export interface VenueCancellationPolicy {
  fullRefundHoursBefore: number;
  partialRefundHoursBefore: number;
  partialRefundPercentage: number;
  noRefundHoursBefore: number;
}
export interface PublicVenueReview {
  reviewId: string;
  rating: number;
  content?: string;
  createdAt: string;
}

export interface Venue {
  venueId: string;
  ownerId?: string;
  name: string;
  description?: string;
  openTime: string;
  closeTime: string;
  active: boolean;
  minPrice: number;
  maxPrice: number;
  averageRating: number;
  totalReviews: number;
  phone?: string;
  email?: string;
  address: string;
  ward?: string;
  district?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  imageUrls: string[];
  amenities: string[];
  sportTypes?: string[];
  totalCourts?: number;
  distanceKm?: number | null;
  courts?: VenueCourt[];
  facilityLayout?: VenueFacilityLayout | null;
  cancellationPolicy?: VenueCancellationPolicy | null;
}

export interface TimeSlot {
  timeSlotId: string;
  venueCourtId: string;
  date: string;
  startTime: string;
  endTime: string;
  pricePerHour: number;
  status: TimeSlotStatus;
  tournamentId?: string;
}

export interface BookingCancellation {
  cancellationId: string;
  bookingId: string;
  reason: string;
  refundPercentage: number;
  refundAmount: number;
  status: string;
  reviewMode: 'AUTOMATIC' | 'OWNER_REVIEW';
  createdAt: string;
  refundId?: string;
  processedAt?: string;
  decisionReason?: string;
  refundFailureReason?: string;
}

export interface Booking {
  bookingId: string;
  userId?: string;
  venueCourtId: string;
  venueId?: string;
  playDate: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  totalPrice: number;
  depositAmount: number;
  remainingAmount: number;
  qrCode?: string;
  bookingCode: string;
  note?: string;
  checkedInAt?: string;
  holdExpiresAt?: string;
  depositPaymentId?: string;
  remainingPaymentId?: string;
  cancellationPolicy?: VenueCancellationPolicy;
  lateRefundPaymentId?: string;
  lateRefundAmount?: number;
  lateRefundAt?: string;
  createdAt: string;
  venueName?: string;
  courtName?: string;
  customerName?: string;
  customerPhone?: string;
  cancellation?: BookingCancellation;
  review?: PublicVenueReview | null;
}
