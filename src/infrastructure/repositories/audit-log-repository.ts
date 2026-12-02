import type { AuditLog, AuditLogRepository, PageQuery, PageResult } from '@/application';
import type { HttpClient } from '../http/http-client';

const LOGS_PATH = '/audit-service/api/v1/logs';

export class HttpAuditLogRepository implements AuditLogRepository {
  constructor(private readonly http: HttpClient) {}
  getStats(from: string, to: string) {
    return this.http.get<import('@/application').AuditLogServerStats>(`${LOGS_PATH}/stats`, {
      from,
      to,
    });
  }

  getLogs(query: PageQuery): Promise<PageResult<AuditLog>> {
    return this.http.get<PageResult<AuditLog>>(LOGS_PATH, query);
  }
}
