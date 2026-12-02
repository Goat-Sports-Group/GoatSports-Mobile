import type {
  ContentAppeal,
  ContentReport,
  PlatformRepository,
  ModerationAction,
  SupportRequest,
} from '@/application/platform-features';
import type { OwnerVenueOverview } from '@/application/owner/venue-owner-dashboard';
import type { OwnerReview, OwnerReviewStatus } from '@/application/owner/owner-review';
import type { PageResult, AccountAppeal, AccountAppealStatus } from '@/application';
import type { HttpClient } from '../http/http-client';

const VENUE = '/venue-service/api/v1/admin';
const SOCIAL = '/social-service/api/v1/admin/social';
const ACCOUNT_APPEALS = '/auth-service/api/v1/admin/account-appeals';
export class HttpPlatformRepository implements PlatformRepository {
  constructor(private readonly http: HttpClient) {}

  async accountAppeals(
    status: AccountAppealStatus | null,
    page: number,
  ): Promise<PageResult<AccountAppeal>> {
    const data = await this.http.get<{
      meta: { total: number; pages: number };
      result: AccountAppeal[];
    }>(ACCOUNT_APPEALS, { status, page: page + 1, size: 20 });
    return {
      result: data.result ?? [],
      meta: { total: data.meta?.total ?? 0, page, pageSize: 20, pages: data.meta?.pages ?? 0 },
    };
  }
  async unreadAccountAppeals() {
    const data = await this.http.get<{ count: number }>(`${ACCOUNT_APPEALS}/unread-count`);
    return data.count ?? 0;
  }
  openAccountAppeal(id: string) {
    return this.http.get<AccountAppeal>(`${ACCOUNT_APPEALS}/${encodeURIComponent(id)}`);
  }
  replyAccountAppeal(id: string, message: string, resolve: boolean) {
    return this.http.post<AccountAppeal>(`${ACCOUNT_APPEALS}/${encodeURIComponent(id)}/reply`, {
      message,
      resolve,
    });
  }
  changeAccountAppealStatus(id: string, status: 'READ' | 'RESOLVED') {
    return this.http.put<AccountAppeal>(`${ACCOUNT_APPEALS}/${encodeURIComponent(id)}/status`, {
      status,
    });
  }
  target(type: Parameters<PlatformRepository['target']>[0], id: string) {
    return this.http.get<import('@/application').ModerationTarget>(
      `${SOCIAL}/targets/${type}/${encodeURIComponent(id)}`,
    );
  }
  async support(request: SupportRequest) {
    await this.http.post('/auth-service/api/v1/support/requests', request);
  }
  venues(query: Parameters<PlatformRepository['venues']>[0]) {
    return this.http.get<{ items: OwnerVenueOverview[]; total: number }>(`${VENUE}/venues`, query);
  }
  suspend(id: string, reason: string) {
    return this.http.post<OwnerVenueOverview>(`${VENUE}/venues/${id}/suspension`, { reason });
  }
  reinstate(id: string) {
    return this.http.delete<OwnerVenueOverview>(`${VENUE}/venues/${id}/suspension`);
  }
  reviews(query: Parameters<PlatformRepository['reviews']>[0]) {
    return this.http.get<PageResult<OwnerReview>>(`${VENUE}/reviews`, query);
  }
  moderateReview(id: string, status: OwnerReviewStatus) {
    return this.http.patch<Pick<OwnerReview, 'reviewId' | 'status'>>(
      `${VENUE}/reviews/${id}/status`,
      { status },
    );
  }
  private async queue<T>(path: string, page: number, status?: string) {
    const result = await this.http.get<{
      content?: T[];
      totalPages?: number;
      page?: { totalPages?: number };
    }>(`${SOCIAL}/${path}`, { page: page + 1, size: 20, status: status ? [status] : undefined });
    return {
      items: result.content ?? [],
      pages: result.page?.totalPages ?? result.totalPages ?? 0,
    };
  }
  reports(page: number, status?: string) {
    return this.queue<ContentReport>('reports', page, status);
  }
  appeals(page: number, status?: string) {
    return this.queue<ContentAppeal>('appeals', page, status);
  }
  act(id: string, actionType: ModerationAction, reason: string) {
    return this.http.patch<ContentReport>(`${SOCIAL}/reports/${id}/action`, { actionType, reason });
  }
  reviewAppeal(id: string, decision: 'APPROVED' | 'REJECTED') {
    return this.http.patch<ContentAppeal>(`${SOCIAL}/appeals/${id}`, { decision });
  }
}
