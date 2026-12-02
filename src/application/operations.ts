import type { SportType } from './community';

export interface PeriodicReport {
  reportId: string;
  periodType: string;
  periodStart: string;
  periodEnd: string;
  totalRevenue: number;
  bookingCount: number;
  paidBookingCount: number;
  revenueChangePercentage: number | null;
  bookingCountChangePercentage: number | null;
  generatedAt: string;
}
export interface AssistantCard {
  kind: 'VENUE' | 'SLOTS' | 'TOURNAMENT' | 'BOOKING' | 'CLUB' | 'WEB' | 'PLAN' | 'SESSION';
  title: string;
  subtitle?: string | null;
  details: string[];
  link?: string | null;
}
export interface AssistantReply {
  answer: string;
  suggestedActions: string[];
  cards?: AssistantCard[];
  sources?: { title: string; heading?: string | null }[];
  question?: string;
}
export interface VenueRecommendation {
  venueId: string;
  venueName: string;
  sportTypes: string[];
  address: string;
  distanceKm: number;
  rating: number;
  minPrice?: number;
  maxPrice?: number;
  score: number;
  matchReason: string;
  suggestedCourts: string[];
}
export interface FailedLoginBurst {
  account: string;
  attempts: number;
  firstAt: string;
  lastAt: string;
  lastIp: string | null;
}
export interface OperationsRepository
  extends
    AdminFinanceRepository,
    AdminCommunityRepository,
    BroadcastRepository,
    SystemMonitorRepository,
    AssistantKnowledgeRepository,
    ReportExportRepository {
  bookingExport(filter: object, format: ReportExportFormat): Promise<ReportExport>;
  periodicReports(periodType: string): Promise<PeriodicReport[]>;
  generatePeriodicReport(periodType: string): Promise<PeriodicReport>;
  periodicFile(id: string, format: 'pdf' | 'xlsx' | 'csv'): Promise<Uint8Array>;
  forecast(venueId: string): Promise<VenueDemandForecast>;
  personalization(): Promise<{ enabled: boolean }>;
  setPersonalization(enabled: boolean): Promise<{ enabled: boolean }>;
  recommendations(
    lat: number,
    lng: number,
    sport: string,
    radius: number,
  ): Promise<VenueRecommendation[]>;
  assistant(message: string, conversationId: string): Promise<AssistantReply>;
  feedback(question: string, answer: string, conversationId: string): Promise<void>;
  failedLogins(): Promise<FailedLoginBurst[]>;
  resolveFailedLogins(account: string): Promise<void>;
  userStats(fromDate: string, toDate: string): Promise<PlatformUserStats>;
  bookingStats(fromDate: string, toDate: string): Promise<PlatformBookingStats>;
  communityStats(): Promise<CommunityStats>;
  socialStats(fromDate: string, toDate: string): Promise<SocialActivityStats>;
  summaries(ids: string[]): Promise<{ userId: string; fullName: string; email: string }[]>;
  findPeople(keyword: string): Promise<string[]>;
}

export type ReportExportFormat = 'xlsx' | 'pdf';

export interface SocialTotals {
  posts: number;
  shares: number;
  comments: number;
  likes: number;
  saves: number;
  activeUsers: number;
  postingUsers: number;
  playerCalls: number;
  playerCallsFilled: number;
}
export interface SocialActivityStats {
  fromDate: string;
  toDate: string;
  totals: SocialTotals;
  previous: SocialTotals;
  byDay: {
    date: string;
    posts: number;
    comments: number;
    likes: number;
    shares: number;
    activeUsers: number;
  }[];
  bySport: { sport: string; posts: number; interactions: number }[];
  trendingTags: { tag: string; posts: number; authors: number; previousPosts: number }[];
  heatmap: { dayOfWeek: number; hour: number; count: number }[];
  topPosts: {
    postId: string;
    authorId: string;
    excerpt: string;
    sport: string | null;
    publishedAt: string;
    likes: number;
    comments: number;
    shares: number;
  }[];
  topMembers: { userId: string; posts: number; comments: number; reactions: number }[];
}
export type ReportExportStatus = 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED';

/** Một lần xuất báo cáo chạy nền (report-service, dựng bằng Jasper), giữ 7 ngày. */
export interface ReportExport {
  exportId: string;
  /** ADMIN_BOOKINGS, FINANCE_REFUNDS, FINANCE_PAYOUTS. */
  reportType: string;
  format: ReportExportFormat;
  status: ReportExportStatus;
  filterSummary: string;
  rowCount: number | null;
  fileName: string | null;
  fileSize: number | null;
  failureReason: string | null;
  createdAt: string;
  completedAt: string | null;
  expiresAt: string;
}

/**
 * Báo cáo đã xuất của người đang đăng nhập (mọi loại dùng chung). Mỗi trang tự gửi yêu cầu xuất qua repository của
 * nó (đơn đặt sân, tài chính), còn xem danh sách / tải file thì qua đây.
 */
export interface ReportExportRepository {
  exports(types: readonly string[]): Promise<ReportExport[]>;
  exportFile(exportId: string): Promise<Uint8Array>;
}

export type PaymentStatus =
  | 'CREATED'
  | 'PENDING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';
export type PaymentPurpose = 'BOOKING_DEPOSIT' | 'BOOKING_REMAINING' | 'TOURNAMENT_FEE';
export type RefundStatus =
  | 'CREATED'
  | 'AWAITING_CLAIM'
  | 'AWAITING_BANK_ACCOUNT'
  | 'PENDING'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'MANUAL_REVIEW';
export type PayoutStatus =
  'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'MANUAL_REVIEW';
export type PayoutKind = 'OWNER_WITHDRAWAL' | 'REFUND';

export interface FinanceSummary {
  from: string;
  to: string;
  collected: number;
  platformFee: number;
  paymentCount: number;
  refunded: number;
  paidOutToOwners: number;
  /** Tính tại thời điểm xem (không theo kỳ). */
  /** Hàng đợi việc (mọi lúc, không theo kỳ): khoản hoàn chi lỗi + chờ chủ sân hoàn tay. */
  refundsNeedingAttention: number;
  /** Khoản hoàn đang lỗi: số trên nút "Chi lại tất cả". */
  failedRefunds: number;
  /** Khoản hoàn chờ người nhận quá 7 ngày. */
  staleRefunds: number;
}

export interface FinancePayment {
  paymentId: string;
  payerId: string;
  payeeId: string | null;
  purpose: PaymentPurpose;
  referenceType: 'BOOKING' | 'TOURNAMENT_REGISTRATION';
  referenceId: string;
  amount: number;
  platformFee: number | null;
  status: PaymentStatus;
  description: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface FinanceRefund {
  refundId: string;
  paymentId: string;
  payerId: string;
  purpose: PaymentPurpose;
  referenceType: 'BOOKING' | 'TOURNAMENT_REGISTRATION';
  referenceId: string;
  amount: number;
  status: RefundStatus;
  reason: string;
  failureReason: string | null;
  retryCount: number;
  createdAt: string;
  updatedAt: string | null;
  refundedAt: string | null;
  /** Mã giao dịch payOS, hoặc mã chuyển khoản chủ sân nhập khi hoàn tay. */
  providerRefundId: string | null;
  paymentDescription: string | null;
  lastRemindedAt: string | null;
  /** Đang chờ người chơi / chủ sân: gửi nhắc được. */
  remindable: boolean;
}

export interface FinanceRefundDetail {
  refund: FinanceRefund;
  /** Lượt chi payOS gắn với khoản hoàn (null nếu chưa chi lần nào). */
  payout: FinancePayout | null;
}

export interface BulkRetryResult {
  attempted: number;
  succeeded: number;
  processing: number;
  failed: number;
}

export interface FinancePayout {
  payoutId: string;
  kind: PayoutKind;
  payeeId: string;
  amount: number;
  status: PayoutStatus;
  destinationBankBin: string | null;
  destinationAccountMasked: string | null;
  destinationAccountName: string | null;
  failureCode: string | null;
  failureReason: string | null;
  requestedAt: string | null;
  completedAt: string | null;
  referenceId: string | null;
  providerPayoutId: string | null;
}

export interface FinancePage<T> {
  items: T[];
  total: number;
}

export interface PaymentFilter {
  statuses?: PaymentStatus[];
  purposes?: PaymentPurpose[];
  from: string;
  to: string;
  page: number;
  size: number;
}

/** {@code keyword} khớp lý do / mã đặt sân / tên chủ tài khoản; {@code people} là mã người dùng khớp tên/email. */
export interface RefundQuery {
  statuses: RefundStatus[];
  /** Kỳ theo ngày tạo (yyyy-MM-dd); bỏ trống = mọi lúc. */
  from?: string;
  to?: string;
  keyword?: string;
  people?: string[];
  olderThanDays?: number;
}

export interface PayoutQuery {
  kind: PayoutKind;
  statuses: PayoutStatus[];
  /** Kỳ theo ngày yêu cầu chi (yyyy-MM-dd); bỏ trống = mọi lúc. */
  from?: string;
  to?: string;
  keyword?: string;
  people?: string[];
}

export type FinanceExportRequest =
  | {
      kind: 'REFUNDS';
      query: RefundQuery;
      from: string;
      to: string;
      format: ReportExportFormat;
      scopeLabel: string;
    }
  | {
      kind: 'PAYOUTS';
      query: PayoutQuery;
      from: string;
      to: string;
      format: ReportExportFormat;
      scopeLabel: string;
    };

/** Tài chính toàn sàn (payment-service, phía admin). */
export interface AdminFinanceRepository {
  getSummary(from: string, to: string): Promise<FinanceSummary>;
  getPayments(filter: PaymentFilter): Promise<FinancePage<FinancePayment>>;
  getRefunds(query: RefundQuery, page: number, size: number): Promise<FinancePage<FinanceRefund>>;
  getRefund(refundId: string): Promise<FinanceRefundDetail>;
  getPayouts(query: PayoutQuery, page: number, size: number): Promise<FinancePage<FinancePayout>>;
  /** Dự phòng sự cố phía nền tảng; từng khoản lỗi thì người chơi tự bấm "Thử lại". */
  retryFailedRefunds(): Promise<BulkRetryResult>;
  /** Tối đa một lần / 24 giờ mỗi khoản (backend chặn). */
  remindRefund(refundId: string): Promise<FinanceRefund>;
  /**
   * Tạo job xuất báo cáo ở report-service (Jasper; Excel danh sách hoặc PDF xem trước) theo bộ lọc đang xem, trong kỳ
   * [from, to]. `scopeLabel` chỉ để in lên báo cáo. Danh sách / tải: REPORT_EXPORT_REPOSITORY_TOKEN.
   */
  requestExport(request: FinanceExportRequest): Promise<ReportExport>;
}

export type ClubState = 'ACTIVE' | 'DISBANDED';
export type AdminTournamentStatus =
  | 'PUBLISHED'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface AdminClub {
  clubId: string;
  name: string;
  sportType: SportType;
  city: string | null;
  logoUrl: string | null;
  ownerId: string;
  privacy: 'PUBLIC' | 'PRIVATE';
  disbanded: boolean;
  disbandedAt: string | null;
  eloRating: number | null;
  matchCount: number | null;
  createdAt: string | null;
  memberCount: number;
}

export interface AdminTournament {
  tournamentId: string;
  name: string;
  sportType: SportType;
  format: 'SINGLE_ELIMINATION' | 'ROUND_ROBIN';
  /** Trạng thái hiển thị (mở/đóng đăng ký suy ra từ ngày). */
  status: AdminTournamentStatus;
  organizerId: string;
  venueId: string | null;
  maxParticipants: number | null;
  currentParticipants: number;
  entryFee: number | null;
  prizePool: number | null;
  registrationOpenDate: string | null;
  registrationCloseDate: string | null;
  startDate: string | null;
  endDate: string | null;
  createdAt: string | null;
}

export type ClubRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface AdminClubMember {
  membershipId: string;
  userId: string;
  role: ClubRole;
  joinedAt: string | null;
}

export interface CommunityFilter<S> {
  state?: S;
  sportType?: SportType;
  keyword?: string;
  page: number;
  size: number;
}

export interface CommunityPage<T> {
  items: T[];
  total: number;
}

/** CLB và giải đấu toàn sàn (club-service, phía admin, chỉ xem). */
export interface AdminCommunityRepository {
  getClubs(filter: CommunityFilter<ClubState>): Promise<CommunityPage<AdminClub>>;
  getTournaments(
    filter: CommunityFilter<AdminTournamentStatus>,
  ): Promise<CommunityPage<AdminTournament>>;
  /** Thành viên đang hoạt động của một CLB, theo thứ tự tham gia. */
  getClubMembers(
    clubId: string,
    page: number,
    size: number,
  ): Promise<CommunityPage<AdminClubMember>>;
}

export type BroadcastAudience = 'ALL' | 'PLAYER' | 'VENUE_OWNER';
export type BroadcastStatus = 'SENDING' | 'SENT' | 'FAILED';

export interface Broadcast {
  broadcastId: string;
  title: string;
  content: string;
  audience: BroadcastAudience;
  status: BroadcastStatus;
  sentBy: string;
  deliveredCount: number;
  failureReason: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface SendBroadcastRequest {
  title: string;
  content: string;
  audience: BroadcastAudience;
}

export interface BroadcastPage {
  items: Broadcast[];
  total: number;
}

/** Thông báo hệ thống do admin gửi (notification-service gửi theo lô ở nền). */
export interface BroadcastRepository {
  /** {@code idempotencyKey}: một khóa cho mỗi lần soạn; bấm lại / mạng chập chờn không gửi hai lần. */
  send(request: SendBroadcastRequest, idempotencyKey: string): Promise<Broadcast>;
  broadcasts(page: number, size: number): Promise<BroadcastPage>;
  /** Số tài khoản đang hoạt động sẽ nhận. */
  countAudience(audience: BroadcastAudience): Promise<number>;
}

export type ServiceHealthStatus = 'UP' | 'DEGRADED' | 'DOWN' | 'UNKNOWN';

/** Số liệu Prometheus, cửa sổ 5 phút; null = chưa có dữ liệu (không phải 0). */
export interface ServiceHealth {
  service: string;
  status: ServiceHealthStatus;
  requestsPerSecond: number | null;
  /** 0–1 */
  errorRate: number | null;
  p95LatencyMs: number | null;
  /** JVM: 0–1 CPU của máy; ai-service (Python): số lõi đang dùng. */
  cpuUsage: number | null;
  memoryUsedBytes: number | null;
  uptimeSeconds: number | null;
}

export interface SystemHealth {
  checkedAt: string;
  /** false: không đọc được Prometheus — khác với "service ngừng". */
  metricsAvailable: boolean;
  grafanaUrl: string | null;
  services: ServiceHealth[];
}

export interface AiModelVersion {
  modelName: string;
  version: string;
  trainedAt: string | null;
  metrics: Record<string, number>;
  status: string;
}

export interface AiCapabilityOverview {
  capability: string;
  algorithm: string;
  storage: string;
  /** READY | DEGRADED */
  status: string;
  detail: string;
  activeModel: AiModelVersion | null;
}

export interface AiDependency {
  name: string;
  status: 'UP' | 'DOWN';
  latencyMs: number | null;
  detail: string | null;
}

export interface AiStatus {
  checkedAt: string;
  dependencies: AiDependency[];
  capabilities: AiCapabilityOverview[];
}

/** Request/giây theo thời gian; điểm i ứng với start + i * stepSeconds, null = không có số liệu. */
export interface ServiceTrends {
  range: '1h' | '24h';
  start: string;
  stepSeconds: number;
  requestsPerSecond: Record<string, (number | null)[]>;
}

/** Một lần dịch vụ ngừng / suy giảm; endedAt null = còn đang diễn ra. */
export interface ServiceIncident {
  id: string;
  service: string;
  status: 'DOWN' | 'DEGRADED';
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  /** Đã báo admin qua chuông (ngừng quá 2 phút). */
  alerted: boolean;
}

export interface InfrastructureStatus {
  checkedAt: string;
  checks: {
    name: string;
    status: 'UP' | 'DOWN';
    latencyMs: number | null;
    detail: string | null;
  }[];
  /** lag = số message đã vào topic mà group chưa xử lý. */
  consumers: { groupId: string; state: string; members: number; topics: string[]; lag: number }[];
}

export interface BackgroundJob {
  service: string;
  job: string | null;
  label: string | null;
  pending: number;
  running: number;
  failedLast24h: number;
  oldestPendingAt: string | null;
  /** false = không gọi được service sở hữu job. */
  available: boolean;
  error: string | null;
}

/** Giám sát hệ thống (admin): microservice qua audit-service/Prometheus, năng lực AI qua ai-service. */
export interface SystemMonitorRepository {
  getServicesHealth(): Promise<SystemHealth>;
  getAiStatus(): Promise<AiStatus>;
  getTrends(range: '1h' | '24h'): Promise<ServiceTrends>;
  getIncidents(days: number): Promise<ServiceIncident[]>;
  getInfrastructure(): Promise<InfrastructureStatus>;
  getJobs(): Promise<BackgroundJob[]>;
}

/** OPEN: chờ admin; ANSWERED: đã thành tài liệu FAQ; DISMISSED: bỏ qua (lạc đề / cần tính năng mới). */
export type KnowledgeGapStatus = 'OPEN' | 'ANSWERED' | 'DISMISSED';

/** Lý do trợ lý chưa trả lời được (mã từ ai-service). */
export type KnowledgeGapReason =
  'no_documents_no_tools' | 'refused' | 'llm_unavailable' | 'not_helpful';

/** Một câu (hoặc nhóm câu gần như trùng) trợ lý GOAT AI chưa trả lời được. */
export interface KnowledgeGap {
  gapId: string;
  question: string;
  /** Các cách hỏi đã gặp (tối đa 5). */
  samples: string[];
  count: number;
  reasons: Partial<Record<KnowledgeGapReason, number>>;
  /** Câu trả lời người dùng đã báo "Chưa hữu ích" (tối đa 3). */
  badAnswers: string[];
  firstAskedAt: string;
  lastAskedAt: string;
  status: KnowledgeGapStatus;
  answer: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  /** Câu trả lời trợ lý tự soạn (null khi chưa soạn hoặc câu cần dữ liệu thật / lạc đề). */
  draftAnswer: string | null;
  draftBasis: DraftBasis | null;
  /** Vì sao không soạn được (khi NONE), hoặc ghi chú của AI. */
  draftNote: string | null;
  /** Đoạn tài liệu / bài Wikipedia nháp dựa vào. */
  draftSources: string[];
  draftedAt: string | null;
  autoLearned: boolean;
}

/**
 * SYSTEM: chỉ từ tài liệu GoatSports (được tự nạp); EXTERNAL: từ Wikipedia (chờ duyệt); MODEL: hiểu biết chung của AI,
 * chưa có nguồn (chờ duyệt, kiểm kỹ); NONE: không nên viết cứng (dữ liệu thật, chính sách chưa có, lạc đề).
 */
export type DraftBasis = 'SYSTEM' | 'EXTERNAL' | 'MODEL' | 'NONE';

export interface KnowledgeGapPage {
  items: KnowledgeGap[];
  total: number;
}

export interface KnowledgeGapAnswerResult {
  gap: KnowledgeGap;
  /** Hỏi lại ngay câu gốc thì trợ lý đã tìm thấy câu trả lời mới. */
  answerable: boolean;
}

/** Câu trả lời bổ sung admin đã thêm vào kiến thức của trợ lý. */
export interface AssistantFaq {
  documentId: string;
  question: string;
  answer: string | null;
  updatedAt: string;
  resolvedBy: string | null;
  gapId: string | null;
  askedCount: number;
  /** Trợ lý tự học (tự nạp bản nháp dựa trên tài liệu hệ thống), không phải admin trả lời. */
  autoLearned: boolean;
}

/** Kiến thức của trợ lý GOAT AI (ai-service, chỉ ADMIN): câu chưa trả lời được và câu trả lời bổ sung. */
export interface AssistantKnowledgeRepository {
  /** page bắt đầu từ 0. */
  getGaps(status: KnowledgeGapStatus, page: number, size: number): Promise<KnowledgeGapPage>;
  answerGap(gapId: string, question: string, answer: string): Promise<KnowledgeGapAnswerResult>;
  dismissGap(gapId: string): Promise<KnowledgeGap>;
  /** Nhờ trợ lý soạn (lại) câu trả lời; 503 khi LLM không dùng được. */
  draftGap(gapId: string): Promise<KnowledgeGap>;
  getFaqs(): Promise<AssistantFaq[]>;
  deleteFaq(documentId: string): Promise<void>;
}

/** Một giờ dự báo: tỉ lệ lấp đầy (0–1) ở mức quantile 10% / 50% / 90% (ai-service, Chronos-Bolt). */
export interface DemandForecastHour {
  /** Giờ địa phương, không có múi giờ: "2026-10-10T19:00:00". */
  start: string;
  lower: number;
  median: number;
  upper: number;
  /** Ngoài 64 giờ đầu: dự báo chạy nối, khoảng tin cậy kém chắc chắn hơn. */
  extended: boolean;
}

/** Dự báo lại tuần vừa qua rồi so với thực tế và với cách đoán "giống tuần trước". */
export interface DemandBacktest {
  hours: number;
  modelMae: number;
  baselineMae: number;
  coverage: number;
}

export interface VenueDemandForecast {
  forecastId: string;
  venueId: string;
  modelName: string;
  modelRevision: string;
  generatedAt: string;
  forecastStart: string;
  courtCount: number;
  openTime: string | null;
  closeTime: string | null;
  historyHours: number;
  /** Số giờ có lượt đặt: toàn lịch sử và 14 ngày gần nhất. */
  bookedHours: number;
  recentBookedHours: number;
  hours: DemandForecastHour[];
  backtest: DemandBacktest | null;
}

/** Số liệu toàn nền tảng cho dashboard admin (auth / venue / club service). */
export interface PlatformUserStats {
  fromDate: string;
  toDate: string;
  total: number;
  byRole: Record<string, number>;
  byStatus: Record<string, number>;
  newUsers: number;
  newByDay: { date: string; count: number }[];
}

export interface PlatformBookingStats {
  fromDate: string;
  toDate: string;
  activeVenues: number;
  activeCourts: number;
  bookings: number;
  /** Tổng giá trị đơn đã giữ chỗ và đã trả tiền (đã xác nhận, đã nhận sân, hoàn tất). */
  gmv: number;
  bookingsByStatus: Record<string, number>;
  byDay: { date: string; bookings: number; gmv: number }[];
  topVenues: { venueId: string; name: string; bookings: number; gmv: number }[];
}

export interface CommunityStats {
  activeClubs: number;
  disbandedClubs: number;
  tournaments: number;
  /** Theo trạng thái hiển thị của giải (mở / đóng đăng ký suy ra từ ngày). */
  tournamentsByStatus: Record<string, number>;
}
