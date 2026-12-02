import type {
  OwnerApplication,
  OwnerApplicationRepository,
  PageQuery,
  PageResult,
} from '@/application';
import type { HttpClient } from '../http/http-client';

const APPLICATIONS_PATH = '/venue-service/api/v1/admin/owner-applications';

export class HttpOwnerApplicationRepository implements OwnerApplicationRepository {
  constructor(private readonly http: HttpClient) {}

  getApplications(query: PageQuery): Promise<PageResult<OwnerApplication>> {
    return this.http.get<PageResult<OwnerApplication>>(APPLICATIONS_PATH, {
      ...query,
      page: query.page + 1,
    });
  }

  getApplicationById(applicationId: string): Promise<OwnerApplication> {
    return this.http.get<OwnerApplication>(`${APPLICATIONS_PATH}/${applicationId}`);
  }

  markViewed(applicationId: string): Promise<void> {
    return this.http.put<void>(
      `${APPLICATIONS_PATH}/${encodeURIComponent(applicationId)}/viewed`,
      {},
    );
  }

  approve(applicationId: string): Promise<void> {
    return this.http.post<void>(
      `${APPLICATIONS_PATH}/${encodeURIComponent(applicationId)}/approve`,
      {},
    );
  }

  reject(applicationId: string, reason: string): Promise<void> {
    return this.http.post<void>(
      `${APPLICATIONS_PATH}/${encodeURIComponent(applicationId)}/reject`,
      { rejectReason: reason },
    );
  }

  resolveFileUrl(fileUrlOrKey: string): Promise<string> {
    if (/^https?:\/\//.test(fileUrlOrKey) || fileUrlOrKey.startsWith('data:'))
      return Promise.resolve(fileUrlOrKey);
    return this.http.getText('/storage-service/api/v1/files', { key: fileUrlOrKey });
  }
}
