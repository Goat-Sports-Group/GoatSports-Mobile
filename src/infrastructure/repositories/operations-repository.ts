import type {
  OperationsRepository,
  FinanceSummary,
  FinancePage,
  FinancePayment,
  FinanceRefund,
  FinanceRefundDetail,
  FinancePayout,
  BulkRetryResult,
  PaymentFilter,
  RefundQuery,
  PayoutQuery,
  FinanceExportRequest,
  ReportExport,
  AdminClub,
  AdminTournament,
  AdminClubMember,
  CommunityFilter,
  ClubState,
  AdminTournamentStatus,
  Broadcast,
  BroadcastAudience,
  SendBroadcastRequest,
  SystemHealth,
  AiStatus,
  ServiceTrends,
  ServiceIncident,
  InfrastructureStatus,
  BackgroundJob,
  KnowledgeGapPage,
  KnowledgeGapStatus,
  KnowledgeGap,
  KnowledgeGapAnswerResult,
  AssistantFaq,
  VenueDemandForecast,
  PeriodicReport,
  AssistantReply,
  VenueRecommendation,
  FailedLoginBurst,
} from '@/application/operations';
import type { HttpClient } from '../http/http-client';

const FINANCE = '/payment-service/api/v1/admin/finance';
const EXPORTS = '/report-service/api/v1/reports/exports';
const COMMUNITY = '/club-service/api/v1/admin';
const BROADCAST = '/notification-service/api/v1/admin/broadcasts';
const SYSTEM = '/audit-service/api/v1/admin/system';
const AI = '/ai-service/api/v1/ai';
const KNOWLEDGE = `${AI}/assistant-admin`;
const PERIODIC = '/report-service/api/v1/reports/owner/periodic';
const id = encodeURIComponent;

export class HttpOperationsRepository implements OperationsRepository {
  constructor(private readonly http: HttpClient) {}
  socialStats(fromDate: string, toDate: string) {
    return this.http.get<import('@/application/operations').SocialActivityStats>(
      '/social-service/api/v1/admin/stats/social',
      { fromDate, toDate },
    );
  }
  userStats(fromDate: string, toDate: string) {
    return this.http.get<import('@/application/operations').PlatformUserStats>(
      '/auth-service/api/v1/admin/stats/users',
      { fromDate, toDate },
    );
  }
  bookingStats(fromDate: string, toDate: string) {
    return this.http.get<import('@/application/operations').PlatformBookingStats>(
      '/venue-service/api/v1/admin/stats/bookings',
      { fromDate, toDate },
    );
  }
  communityStats() {
    return this.http.get<import('@/application/operations').CommunityStats>(
      '/club-service/api/v1/admin/stats/community',
    );
  }
  summaries(ids: string[]) {
    return ids.length
      ? this.http.post<{ userId: string; fullName: string; email: string }[]>(
          '/auth-service/api/v1/admin/users/summaries',
          { userIds: ids },
        )
      : Promise.resolve([]);
  }
  async findPeople(keyword: string) {
    if (!keyword.trim()) return [];
    const value = keyword.trim().replace(/'/g, "\\'");
    const result = await this.http
      .get<{ result?: { userId: string }[] }>('/auth-service/api/v1/admin/users', {
        page: 1,
        size: 50,
        filter: `fullName ~~ '*${value}*' or email ~~ '*${value}*'`,
      })
      .catch(() => ({ result: [] }));
    return result.result?.map((u) => u.userId) ?? [];
  }
  getSummary(from: string, to: string) {
    return this.http.get<FinanceSummary>(`${FINANCE}/summary`, { from, to });
  }
  getPayments(filter: PaymentFilter) {
    const { statuses, purposes, ...query } = filter;
    return this.http.get<FinancePage<FinancePayment>>(`${FINANCE}/payments`, {
      ...query,
      status: statuses?.join(','),
      purpose: purposes?.join(','),
    });
  }
  private financeQuery(query: RefundQuery | PayoutQuery) {
    const { statuses, keyword, people, ...rest } = query;
    return {
      ...rest,
      status: statuses.join(',') || undefined,
      q: keyword?.trim() || undefined,
      people: people?.join(',') || undefined,
    };
  }
  getRefunds(query: RefundQuery, page: number, size: number) {
    return this.http.get<FinancePage<FinanceRefund>>(`${FINANCE}/refunds`, {
      ...this.financeQuery(query),
      page,
      size,
    });
  }
  getRefund(refundId: string) {
    return this.http.get<FinanceRefundDetail>(`${FINANCE}/refunds/${id(refundId)}`);
  }
  getPayouts(query: PayoutQuery, page: number, size: number) {
    return this.http.get<FinancePage<FinancePayout>>(`${FINANCE}/payouts`, {
      ...this.financeQuery(query),
      page,
      size,
    });
  }
  retryFailedRefunds() {
    return this.http.post<BulkRetryResult>(`${FINANCE}/refunds/retry-failed`, null);
  }
  remindRefund(refundId: string) {
    return this.http.post<FinanceRefund>(`${FINANCE}/refunds/${id(refundId)}/remind`, null);
  }
  requestExport(request: FinanceExportRequest) {
    return this.http.post<ReportExport>(`${EXPORTS}/finance`, {
      kind: request.kind,
      format: request.format,
      scopeLabel: request.scopeLabel,
      filter: {
        payoutKind: request.kind === 'PAYOUTS' ? request.query.kind : null,
        statuses: request.query.statuses,
        keyword: request.query.keyword?.trim() || null,
        people: request.query.keyword?.trim() ? (request.query.people ?? []) : [],
        olderThanDays: request.kind === 'REFUNDS' ? (request.query.olderThanDays ?? null) : null,
        fromDate: request.from,
        toDate: request.to,
      },
    });
  }
  bookingExport(filter: object, format: 'xlsx' | 'pdf') {
    return this.http.post<ReportExport>(`${EXPORTS}/admin-bookings`, {
      format,
      filter,
      venueName: null,
      courtName: null,
    });
  }
  exports(types: readonly string[]) {
    return this.http.get<ReportExport[]>(EXPORTS, { type: types.join(',') });
  }
  exportFile(exportId: string) {
    return this.http.getBytes(`${EXPORTS}/${id(exportId)}/file`);
  }
  private async communityPage<T>(path: string, query: object) {
    const result = await this.http.get<{
      content?: T[];
      page?: { totalElements?: number };
      totalElements?: number;
    }>(path, query);
    return {
      items: result.content ?? [],
      total: result.page?.totalElements ?? result.totalElements ?? 0,
    };
  }
  getClubs(filter: CommunityFilter<ClubState>) {
    return this.communityPage<AdminClub>(`${COMMUNITY}/clubs`, filter);
  }
  getTournaments(filter: CommunityFilter<AdminTournamentStatus>) {
    const { state, ...query } = filter;
    return this.communityPage<AdminTournament>(`${COMMUNITY}/tournaments`, {
      ...query,
      status: state,
    });
  }
  getClubMembers(clubId: string, page: number, size: number) {
    return this.communityPage<AdminClubMember>(
      `/club-service/api/v1/clubs/${id(clubId)}/members/page`,
      { status: 'ACTIVE', page, size, sort: 'joinedAt,asc' },
    );
  }
  send(request: SendBroadcastRequest, key: string) {
    return this.http.post<Broadcast>(BROADCAST, request, { 'Idempotency-Key': key });
  }
  async broadcasts(page: number, size: number) {
    const result = await this.http.get<{ result?: Broadcast[]; meta?: { total: number } }>(
      BROADCAST,
      { page, size },
    );
    return { items: result.result ?? [], total: result.meta?.total ?? 0 };
  }
  countAudience(audience: BroadcastAudience) {
    return this.http.get<number>(`${BROADCAST}/audience-count`, { audience });
  }
  getServicesHealth() {
    return this.http.get<SystemHealth>(`${SYSTEM}/services`);
  }
  getAiStatus() {
    return this.http.get<AiStatus>(`${AI}/admin/status`);
  }
  getTrends(range: '1h' | '24h') {
    return this.http.get<ServiceTrends>(`${SYSTEM}/trends`, { range });
  }
  getIncidents(days: number) {
    return this.http.get<ServiceIncident[]>(`${SYSTEM}/incidents`, { days });
  }
  getInfrastructure() {
    return this.http.get<InfrastructureStatus>(`${SYSTEM}/infrastructure`);
  }
  getJobs() {
    return this.http.get<BackgroundJob[]>(`${SYSTEM}/jobs`);
  }
  getGaps(status: KnowledgeGapStatus, page: number, size: number) {
    return this.http.get<KnowledgeGapPage>(`${KNOWLEDGE}/gaps`, { status, page, size });
  }
  answerGap(gapId: string, question: string, answer: string) {
    return this.http.post<KnowledgeGapAnswerResult>(`${KNOWLEDGE}/gaps/${id(gapId)}/answer`, {
      question,
      answer,
    });
  }
  dismissGap(gapId: string) {
    return this.http.post<KnowledgeGap>(`${KNOWLEDGE}/gaps/${id(gapId)}/dismiss`, {});
  }
  draftGap(gapId: string) {
    return this.http.post<KnowledgeGap>(`${KNOWLEDGE}/gaps/${id(gapId)}/draft`, {});
  }
  getFaqs() {
    return this.http.get<AssistantFaq[]>(`${KNOWLEDGE}/faqs`);
  }
  deleteFaq(documentId: string) {
    return this.http.delete<void>(`${KNOWLEDGE}/faqs/${id(documentId)}`);
  }
  periodicReports(periodType: string) {
    return this.http.get<PeriodicReport[]>(PERIODIC, { periodType });
  }
  generatePeriodicReport(periodType: string) {
    return this.http.post<PeriodicReport>(`${PERIODIC}?periodType=${id(periodType)}`, null);
  }
  periodicFile(reportId: string, format: 'pdf' | 'xlsx' | 'csv') {
    return this.http.getBytes(`${PERIODIC}/${id(reportId)}/export`, { format });
  }
  forecast(venueId: string) {
    return this.http.get<VenueDemandForecast>(`${AI}/demand-forecast/venues/${id(venueId)}`);
  }
  personalization() {
    return this.http.get<{ enabled: boolean }>(`${AI}/personalization/settings`);
  }
  setPersonalization(enabled: boolean) {
    return this.http.put<{ enabled: boolean }>(`${AI}/personalization/settings`, { enabled });
  }
  recommendations(lat: number, lng: number, sport: string, radius: number) {
    return this.http.get<VenueRecommendation[]>(`${AI}/recommendations/venues`, {
      user_lat: lat,
      user_lng: lng,
      sport_type: sport,
      radius_km: radius,
      max_results: 8,
    });
  }
  assistant(message: string, conversationId: string) {
    return this.http.post<AssistantReply>(`${AI}/chatbot/query`, { message, conversationId });
  }
  feedback(question: string, answer: string, conversationId: string) {
    return this.http.post<void>(`${AI}/chatbot/feedback`, { question, answer, conversationId });
  }
  failedLogins() {
    return this.http.get<FailedLoginBurst[]>('/audit-service/api/v1/logs/alerts/failed-logins');
  }
  resolveFailedLogins(account: string) {
    return this.http.post<void>('/audit-service/api/v1/logs/alerts/failed-logins/resolve', {
      account,
    });
  }
}
