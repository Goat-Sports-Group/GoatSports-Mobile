import type { OwnerVenueOverview } from './owner/venue-owner-dashboard';
import type { OwnerReview, OwnerReviewStatus } from './owner/owner-review';
import type { PageResult } from './dto';
import type { AccountAppeal, AccountAppealStatus } from './account-appeals';

export type SupportTopic = 'BOOKING' | 'REFUND' | 'CLUB_TOURNAMENT' | 'ACCOUNT' | 'FEEDBACK';
export interface SupportRequest {
  fullName: string;
  email: string;
  topic: SupportTopic;
  subject: string;
  message: string;
}
export type ModerationAction =
  | 'HIDE_CONTENT'
  | 'REMOVE_CONTENT'
  | 'RESTORE_CONTENT'
  | 'WARNING'
  | 'DISMISS_REPORT'
  | 'SUSPEND_USER'
  | 'SUSPEND_VENUE';
export interface ContentReport {
  reportId: string;
  reporterId: string;
  targetType: 'POST' | 'COMMENT' | 'USER' | 'VENUE' | 'MESSAGE' | 'REVIEW';
  ai?: AiVerdict | null;
  targetId: string;
  reason: string;
  evidence: string[];
  status: 'PENDING' | 'REVIEWING' | 'RESOLVED' | 'REJECTED';
  createdAt: string;
  actions: { actionId: string; actionType: ModerationAction; reason: string; actionAt: string }[];
}
export interface ContentAppeal {
  appealId: string;
  actionId: string;
  appellantId: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  actionType?: ModerationAction | null;
  targetType?: string | null;
  targetId?: string | null;
}
export interface PlatformRepository {
  accountAppeals(
    status: AccountAppealStatus | null,
    page: number,
  ): Promise<PageResult<AccountAppeal>>;
  unreadAccountAppeals(): Promise<number>;
  openAccountAppeal(id: string): Promise<AccountAppeal>;
  replyAccountAppeal(id: string, message: string, resolve: boolean): Promise<AccountAppeal>;
  changeAccountAppealStatus(id: string, status: 'READ' | 'RESOLVED'): Promise<AccountAppeal>;
  support(request: SupportRequest): Promise<void>;
  venues(query: {
    ownerId?: string;
    status?: string;
    query?: string;
    page: number;
    size: number;
  }): Promise<{ items: OwnerVenueOverview[]; total: number }>;
  suspend(id: string, reason: string): Promise<OwnerVenueOverview>;
  reinstate(id: string): Promise<OwnerVenueOverview>;
  reviews(query: {
    aiFlagged?: boolean;
    status?: OwnerReviewStatus;
    rating?: number;
    venueId?: string;
    page: number;
    size: number;
  }): Promise<PageResult<OwnerReview>>;
  moderateReview(
    id: string,
    status: OwnerReviewStatus,
  ): Promise<Pick<OwnerReview, 'reviewId' | 'status'>>;
  reports(page: number, status?: string): Promise<{ items: ContentReport[]; pages: number }>;
  appeals(page: number, status?: string): Promise<{ items: ContentAppeal[]; pages: number }>;
  act(id: string, actionType: ModerationAction, reason: string): Promise<ContentReport>;
  reviewAppeal(id: string, decision: 'APPROVED' | 'REJECTED'): Promise<ContentAppeal>;
  target(type: ContentReport['targetType'], id: string): Promise<ModerationTarget>;
}
export interface AiVerdict {
  label: string;
  severity: number;
  reason: string;
  checkedAt: string;
}
export interface ModerationTarget {
  targetType: ContentReport['targetType'];
  targetId: string;
  found: boolean;
  authorId: string | null;
  content: string | null;
  status: string | null;
  attachmentCount: number;
  postId: string | null;
  createdAt: string | null;
  attachments?: { storageKey: string; type: 'IMAGE' | 'FILE'; fileName: string | null }[];
  sport?: string | null;
  highlight?: {
    kind: 'MATCH' | 'TOURNAMENT';
    title: string | null;
    headline: string | null;
    subtitle: string | null;
    result: string | null;
    sides: { name: string; score: number | null; winner: boolean }[] | null;
    stats: { label: string; value: string }[] | null;
    clubName: string | null;
  } | null;
  playerCall?: {
    sport: string | null;
    playFormat: string | null;
    playDate: string;
    startTime: string;
    endTime: string | null;
    location: string | null;
    slots: number;
    skillNote: string | null;
    clubName: string | null;
    filled: boolean;
  } | null;
  shared?: ModerationTarget | null;
}
