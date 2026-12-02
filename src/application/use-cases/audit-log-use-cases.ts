import type { AuditLog } from '@/domain';
import type { AuditLogFilters, AuditLogOverview, PageResult } from '../dto';
import type { AuditLogRepository } from '../ports';

function escapeFilterValue(value?: string): string {
  return value?.trim().replace(/'/g, "\\'") ?? '';
}

function buildFilter(filters: AuditLogFilters): string | undefined {
  const parts: string[] = [];
  const description = escapeFilterValue(filters.description);
  const action = escapeFilterValue(filters.action).toUpperCase();
  if (description) parts.push(`description ~ '${description}'`);
  if (action) parts.push(`action = '${action}'`);
  if (filters.fromDate) parts.push(`timestamp >= '${filters.fromDate}T00:00:00'`);
  if (filters.toDate) parts.push(`timestamp <= '${filters.toDate}T23:59:59'`);
  return parts.length ? parts.join(' and ') : undefined;
}

export class AuditLogUseCases {
  constructor(private readonly repository: AuditLogRepository) {}

  getLogs(
    page: number,
    size: number,
    filters: AuditLogFilters = {},
  ): Promise<PageResult<AuditLog>> {
    return this.repository.getLogs({ page, size, filter: buildFilter(filters) });
  }

  async getOverview(): Promise<AuditLogOverview> {
    const now = new Date();
    const localDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const [response, server] = await Promise.all([
      this.repository.getLogs({ page: 0, size: 500 }),
      this.repository.getStats(`${localDay}T00:00:00`, `${localDay}T23:59:59`),
    ]);
    const logs = response.result ?? [];
    return {
      logs,
      stats: {
        totalRequests: server.totalRequests,
        errorRate: server.totalRequests ? (server.errorRequests / server.totalRequests) * 100 : 0,
        activeUsers: server.activeUsers,
        activeActions: server.actions.length,
        statusDistribution: {
          status2xx: server.status2xx,
          status3xx: server.status3xx,
          status4xx: server.status4xx,
          status5xx: server.status5xx,
        },
        trafficTrend: server.hourly.map((value, i) => ({
          label: `${String(i).padStart(2, '0')}:00`,
          value,
        })),
      },
      actions: server.actions,
    };
  }
}
