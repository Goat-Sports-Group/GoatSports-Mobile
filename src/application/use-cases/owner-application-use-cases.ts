import { OwnerApplicationStatus } from '@/domain';
import type { OwnerApplication } from '@/domain';
import type { OwnerApplicationFilters, PageResult } from '../dto';
import { ApplicationError } from '../errors';
import type { OwnerApplicationRepository } from '../ports';

export class OwnerApplicationUseCases {
  constructor(private readonly repository: OwnerApplicationRepository) {}

  getApplications(page: number, size: number, filters: OwnerApplicationFilters = {}): Promise<PageResult<OwnerApplication>> {
    const parts: string[] = [];
    if (filters.status && filters.status !== 'ALL') parts.push(`status : '${filters.status}'`);
    const search = filters.search?.trim().replace(/'/g, "\\'");
    if (search) {
      const fields = ['fullName', 'email', 'phone'];
      parts.push(`(${fields.map((field) => `${field} ~~ '*${search}*'`).join(' or ')})`);
    }
    return this.repository.getApplications({ page, size, filter: parts.join(' and ') });
  }

  getApplicationById(applicationId: string): Promise<OwnerApplication> {
    return this.repository.getApplicationById(applicationId);
  }

  markViewed(applicationId: string): Promise<void> {
    return this.repository.markViewed(applicationId);
  }

  approve(applicationId: string): Promise<void> {
    return this.repository.approve(applicationId);
  }

  reject(applicationId: string, reason: string): Promise<void> {
    const normalizedReason = reason.trim();
    if (!normalizedReason) throw new ApplicationError('Vui lòng nhập lý do từ chối.');
    return this.repository.reject(applicationId, normalizedReason);
  }

  resolveFileUrl(fileUrlOrKey: string): Promise<string> {
    return this.repository.resolveFileUrl(fileUrlOrKey);
  }

  sortPendingFirst(applications: OwnerApplication[]): OwnerApplication[] {
    return [...applications].sort((left, right) => {
      if (left.status === OwnerApplicationStatus.PENDING && right.status !== OwnerApplicationStatus.PENDING) return -1;
      if (left.status !== OwnerApplicationStatus.PENDING && right.status === OwnerApplicationStatus.PENDING) return 1;
      return 0;
    });
  }
}
