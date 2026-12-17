import type { Gender, AuditLog, OwnerApplicationStatus, Permission, Role, User } from '@/domain';

export interface PageQuery {
  page: number;
  size: number;
  filter?: string;
}

export interface PageResult<T> {
  meta: {
    page: number;
    pageSize: number;
    pages: number;
    total: number;
  };
  result: T[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  accountType: 'PLAYER' | 'VENUE_OWNER';
  username: string;
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface VerificationRequest {
  email: string;
  verificationCode: string;
}

export interface ForgotPasswordRequest {
  email: string;
  password: string;
  confirmPassword: string;
}

export interface CreateUserRequest {
  username: string;
  fullName: string;
  email: string;
  gender: Gender | string;
  password: string;
}

export interface UpdateUserRequest {
  username: string;
  fullName: string;
  phone?: string;
  country?: string;
  gender: Gender | string;
}

export interface RoleCreateRequest {
  name: string;
  description?: string;
}

export interface RoleUpdateRequest {
  roleId: string;
  name: string;
  description?: string;
  active: boolean;
  permissionIds: string[];
}

export interface UserFilters {
  keyword?: string;
  status?: string;
  email?: string;
  fullName?: string;
  fromDate?: string;
  toDate?: string;
}

export interface OwnerApplicationFilters {
  status?: OwnerApplicationStatus | 'ALL';
  search?: string;
}

export interface MediaAsset {
  uri: string;
  fileName: string;
  mimeType: string;
  width?: number;
  height?: number;
  fileSize?: number;
}

export interface PresignedUrl {
  uploadUrl: string;
  objectKey: string;
}

export interface DashboardSnapshot {
  totalUsers: number;
  pendingApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
  approvalRate: number;
  trends: {
    totalUsers: DashboardTrend;
    pendingApplications: DashboardTrend;
    approvedApplications: DashboardTrend;
    rejectedApplications: DashboardTrend;
  };
  weather: WeatherInfo;
  districtBreakdown: DistrictBreakdownItem[];
  unlocatedVenueCount: number;
  venueMarkers: VenueMapMarker[];
  recentUsers: User[];
  recentApplications: import('@/domain').OwnerApplication[];
  upcomingSurveys: import('@/domain').OwnerApplication[];
}

export interface DashboardTrend {
  text: string;
  positive: boolean;
}

export interface WeatherInfo {
  temperature: number;
  condition: 'clear' | 'cloudy' | 'fog' | 'rain' | 'storm';
  description: string;
}

export interface DistrictBreakdownItem {
  name: string;
  count: number;
}

export interface VenueMapMarker {
  applicationId: string;
  latitude: number;
  longitude: number;
  businessName: string;
  ownerName: string;
  addressText: string;
  status: OwnerApplicationStatus;
  isFallback: boolean;
}

export interface RoleDraft extends Pick<Role, 'name' | 'description' | 'active'> {
  permissions?: Permission[];
}

export interface AuditLogFilters {
  description?: string;
  action?: string;
  fromDate?: string;
  toDate?: string;
}
export interface AuditLogServerStats {
  totalRequests: number;
  errorRequests: number;
  status2xx: number;
  status3xx: number;
  status4xx: number;
  status5xx: number;
  activeUsers: number;
  actions: string[];
  hourly: number[];
}

export interface AuditLogTrafficPoint {
  label: string;
  value: number;
}

export interface AuditLogStats {
  totalRequests: number;
  errorRate: number;
  activeUsers: number;
  activeActions: number;
  statusDistribution: {
    status2xx: number;
    status3xx: number;
    status4xx: number;
    status5xx: number;
  };
  trafficTrend: AuditLogTrafficPoint[];
}

export interface AuditLogOverview {
  stats: AuditLogStats;
  actions: string[];
  logs: AuditLog[];
}

export interface VenueSearchQuery {
  keyword?: string;
  sportType?: string;
  district?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  northLatitude?: number;
  southLatitude?: number;
  eastLongitude?: number;
  westLongitude?: number;
  ids?: string[];
  page?: number;
  size?: number;
}

export interface VenuePage {
  items: import('@/domain').Venue[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateBookingRequest {
  venueCourtId: string;
  playDate: string;
  startTime: string;
  endTime: string;
  matchmakingSessionId?: string;
}

export interface VenueReviewPage {
  items: import('@/domain').PublicVenueReview[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
