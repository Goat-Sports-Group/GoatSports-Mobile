import type {
  OwnerRepository,
  PreparedDocuments,
  OwnerApplicationDraft,
  IdentityVerification,
  DocumentSlot,
} from '@/application/owner/owner-repository';
import type {
  OwnerVenueOverview,
  OwnerVenueUpdate,
  OwnerVenueCourt,
  OwnerVenueCourtUpsert,
  CancellationPolicyUpdate,
} from '@/application/owner/venue-owner-dashboard';
import type {
  CourtPricingRule,
  CourtPricingRuleUpsert,
  OwnerTimeSlot,
  GenerateTimeSlotsRequest,
  OwnerTimeSlotStatus,
} from '@/application/owner/owner-schedule';
import type {
  OwnerBooking,
  OwnerBookingFilter,
  OwnerBookingPaymentResult,
  OwnerBookingStatus,
  OwnerBookingCancellation,
} from '@/application/owner/owner-booking';
import type {
  OwnerCheckInResult,
  OwnerCheckInLookup,
  ConfirmOwnerCheckIn,
  CreateWalkInBooking,
  OwnerCheckInFilter,
} from '@/application/owner/owner-check-in';
import type {
  OwnerRevenueReport,
  OwnerRevenueFilter,
  OwnerCustomerMetricsReport,
} from '@/application/owner/owner-revenue';
import type { OwnerReview, OwnerReviewFilter } from '@/application/owner/owner-review';
import type {
  OwnerTournament,
  TournamentUpsert,
  OwnerTournamentFilter,
  PlayFormat,
  TournamentRegistration,
  TournamentFixture,
  TournamentStanding,
  MatchSchedule,
  ScheduleMatchRequest,
  TournamentStatus,
  OwnerTournamentRevenue,
  EligibilityRule,
} from '@/application/owner/owner-tournament';
import type { OwnerApplication, VenueFacilityLayout } from '@/domain';
import type { MediaAsset, PageResult } from '@/application';
import type { HttpClient } from '../http/http-client';
const OWNER = '/venue-service/api/v1/owner';
const APPLICATION = '/venue-service/api/v1/owner-applications';
const TOURNAMENT = '/club-service/api/v1/tournaments';
export class HttpOwnerRepository implements OwnerRepository {
  constructor(private readonly http: HttpClient) {}
  searchAddress(query: string) {
    return query.trim().length < 3
      ? Promise.resolve([])
      : this.http.get<import('@/application/owner/owner-repository').AddressSuggestion[]>(
          '/venue-service/api/v1/address-suggestions',
          { query: query.trim().slice(0, 160) },
        );
  }
  resolveAddress(refId: string) {
    return this.http.get<import('@/application/owner/owner-repository').AddressSuggestion>(
      '/venue-service/api/v1/address-suggestions/resolve',
      { refId },
    );
  }
  previewReport(kind: 'bookings' | 'revenue' | 'invoice', params: object, id?: string) {
    const suffix =
      kind === 'invoice'
        ? `owner-bookings/${encodeURIComponent(id || '')}/invoice`
        : `owner-${kind}`;
    return this.http.getBytes(
      `/report-service/api/v1/reports/preview/${suffix}`,
      kind === 'invoice' ? undefined : params,
    );
  }
  tournamentSummary() {
    return this.http.get<{ total: number; seatsHeld: number; byStatus: Record<string, number> }>(
      `${TOURNAMENT}/me/summary`,
    );
  }
  getVenues() {
    return this.http.get<OwnerVenueOverview[]>(`${OWNER}/venues`);
  }
  getVenue(id: string) {
    return this.http.get<OwnerVenueOverview>(`${OWNER}/venues/${id}`);
  }
  getCourts(venueId: string) {
    return this.http.get<OwnerVenueCourt[]>(
      `${OWNER}/venues/${encodeURIComponent(venueId)}/courts`,
    );
  }
  updateVenue(id: string, request: OwnerVenueUpdate) {
    return this.http.put<OwnerVenueOverview>(`${OWNER}/venues/${id}`, request);
  }
  saveCourt(venueId: string, request: OwnerVenueCourtUpsert, id?: string) {
    return id
      ? this.http.put<OwnerVenueCourt>(`${OWNER}/venue-courts/${id}`, request)
      : this.http.post<OwnerVenueCourt>(`${OWNER}/venues/${venueId}/courts`, request);
  }
  activateCourt(id: string, active: boolean) {
    return this.http.patch<OwnerVenueCourt>(`${OWNER}/venue-courts/${id}`, {
      active,
    });
  }
  deleteCourt(id: string) {
    return this.http.delete<void>(`${OWNER}/venue-courts/${id}`);
  }
  getLayout(id: string) {
    return this.http.get<VenueFacilityLayout | null>(`${OWNER}/venues/${id}/facility-layout`);
  }
  saveLayout(id: string, layout: VenueFacilityLayout) {
    return this.http.put<VenueFacilityLayout>(`${OWNER}/venues/${id}/facility-layout`, {
      items: layout.items,
      zones: layout.zones,
    });
  }
  async savePolicy(id: string, request: CancellationPolicyUpdate) {
    await this.http.put(`${OWNER}/venues/${id}/cancellation-policy`, request);
  }
  getPricingRules(id: string) {
    return this.http.get<CourtPricingRule[]>(`${OWNER}/venue-courts/${id}/pricing-rules`);
  }
  savePricingRule(courtId: string, request: CourtPricingRuleUpsert, id?: string) {
    const path = `${OWNER}/venue-courts/${courtId}/pricing-rules`;
    return id
      ? this.http.put<CourtPricingRule>(`${path}/${id}`, request)
      : this.http.post<CourtPricingRule>(path, request);
  }
  deletePricingRule(courtId: string, id: string) {
    return this.http.delete<void>(`${OWNER}/venue-courts/${courtId}/pricing-rules/${id}`);
  }
  getSlots(courtId: string, fromDate: string, toDate: string) {
    return this.http.get<OwnerTimeSlot[]>(`${OWNER}/venue-courts/${courtId}/time-slots`, {
      fromDate,
      toDate,
    });
  }
  generateSlots(courtId: string, request: GenerateTimeSlotsRequest) {
    return this.http.post<OwnerTimeSlot[]>(`${OWNER}/venue-courts/${courtId}/time-slots`, request);
  }
  changeSlot(id: string, status: OwnerTimeSlotStatus) {
    return this.http.patch<OwnerTimeSlot>(`${OWNER}/time-slots/${id}`, {
      status,
    });
  }
  deleteSlot(id: string) {
    return this.http.delete<void>(`${OWNER}/time-slots/${id}`);
  }
  getBookings(filter: OwnerBookingFilter) {
    return this.http.get<PageResult<OwnerBooking>>(`${OWNER}/bookings`, filter);
  }
  getBooking(id: string) {
    return this.http.get<OwnerBooking>(`${OWNER}/bookings/${id}`);
  }
  changeBookingStatus(id: string, status: OwnerBookingStatus) {
    return this.http.patch<OwnerBooking>(`${OWNER}/bookings/${id}/status`, {
      status,
    });
  }
  collectPayment(id: string, method: 'CASH' | 'PAYOS') {
    return this.http.post<OwnerBookingPaymentResult>(`${OWNER}/bookings/${id}/payments`, {
      method,
    });
  }
  processCancellation(id: string, approved: boolean, processNote: string) {
    return this.http.post<OwnerBookingCancellation>(
      `${OWNER}/bookings/cancellations/${id}/process`,
      { approved, processNote },
    );
  }
  completeRefund(id: string, providerRefundId: string) {
    return this.http.post<OwnerBookingCancellation>(
      `${OWNER}/bookings/cancellations/${id}/manual-refund-completion`,
      { providerRefundId },
    );
  }
  lookupCheckIn(request: OwnerCheckInLookup) {
    return this.http.post<OwnerCheckInResult>(`${OWNER}/check-ins/lookup`, request);
  }
  confirmCheckIn(request: ConfirmOwnerCheckIn) {
    return this.http.post<OwnerCheckInResult>(`${OWNER}/check-ins`, request);
  }
  walkIn(request: CreateWalkInBooking) {
    return this.http.post<OwnerCheckInResult>(`${OWNER}/check-ins/walk-ins`, request);
  }
  checkInHistory(filter: OwnerCheckInFilter) {
    return this.http.get<PageResult<OwnerCheckInResult>>(`${OWNER}/check-ins`, filter);
  }
  getRevenue(filter: OwnerRevenueFilter) {
    return this.http.get<OwnerRevenueReport>(`${OWNER}/revenue`, filter);
  }
  customerMetrics(venueId: string, month: string) {
    return this.http.get<OwnerCustomerMetricsReport>(`${OWNER}/revenue/customer-metrics`, {
      venueId,
      month,
    });
  }
  getReviews(filter: OwnerReviewFilter) {
    return this.http.get<PageResult<OwnerReview>>(`${OWNER}/reviews`, filter);
  }
  getApplications(page: number) {
    return this.http.get<PageResult<OwnerApplication>>(`${APPLICATION}/me`, {
      page: page + 1,
      size: 20,
    });
  }
  prepareDocuments(
    assets: { slot: DocumentSlot; asset: MediaAsset; fileSize: number }[],
    key: string,
  ) {
    return this.http.post<PreparedDocuments>(
      `${APPLICATION}/uploads`,
      {
        documents: assets.map(({ slot, asset, fileSize }) => ({
          slot,
          fileName: asset.fileName,
          contentType: asset.mimeType,
          fileSize,
        })),
      },
      { 'Idempotency-Key': key },
    );
  }
  verifyIdentity(id: string, front: string, back: string, frames: string[]) {
    return this.http.post<IdentityVerification>(`${APPLICATION}/${id}/identity-verification`, {
      identityFrontKey: front,
      identityBackKey: back,
      livenessFrames: frames,
    });
  }
  getIdentity(id: string) {
    return this.http.get<IdentityVerification>(`${APPLICATION}/identity-verifications/${id}`);
  }
  faceReadiness(frame: string) {
    return this.http.post<{ ready: boolean; message: string }>(
      `${APPLICATION}/identity-verification/readiness`,
      { frame },
    );
  }
  submitApplication(
    draft: OwnerApplicationDraft,
    prepared: PreparedDocuments,
    verificationId: string,
  ) {
    return this.http.post<OwnerApplication>(APPLICATION, {
      ...draft,
      province: draft.city,
      ownerApplicationId: prepared.ownerApplicationId,
      identityVerificationId: verificationId,
      documents: prepared.documents.map(({ slot, objectKey }) => ({
        slot,
        objectKey,
      })),
    });
  }
  cleanupDocuments(prepared: PreparedDocuments) {
    return this.http.post<void>(`${APPLICATION}/uploads/cleanup`, {
      ownerApplicationId: prepared.ownerApplicationId,
      objectKeys: prepared.documents.map((d) => d.objectKey),
    });
  }
  async getTournaments(page: number, filter: OwnerTournamentFilter) {
    const p = await this.http.get<{
      content: OwnerTournament[];
      totalPages?: number;
      totalElements?: number;
      page?: { totalPages: number; totalElements: number };
    }>(`${TOURNAMENT}/me`, {
      ...filter,
      role: 'ORGANIZING',
      page,
      size: 20,
      sort: 'startDate,desc',
    });
    return {
      items: p.content ?? [],
      totalPages: p.page?.totalPages ?? p.totalPages ?? 0,
      total: p.page?.totalElements ?? p.totalElements ?? 0,
    };
  }
  getTournament(id: string) {
    return this.http.get<OwnerTournament>(`${TOURNAMENT}/${id}`);
  }
  saveTournament(request: TournamentUpsert, id?: string) {
    return id
      ? this.http.put<OwnerTournament>(`${TOURNAMENT}/${id}`, request)
      : this.http.post<OwnerTournament>(TOURNAMENT, request);
  }
  tournamentStatus(id: string, status: TournamentStatus) {
    return this.http.patch<OwnerTournament>(`${TOURNAMENT}/${id}/status`, {
      status,
    });
  }
  getPlayFormats(sport: string) {
    return this.http.get<PlayFormat[]>(`${TOURNAMENT}/play-formats`, {
      sportType: sport,
    });
  }
  getTeams(id: string) {
    return this.http.get<TournamentRegistration[]>(`${TOURNAMENT}/${id}/teams`);
  }
  getRules(id: string) {
    return this.http.get<EligibilityRule[]>(`${TOURNAMENT}/${id}/eligibility-rules`);
  }
  getFixtures(id: string) {
    return this.http.get<TournamentFixture[]>(`${TOURNAMENT}/${id}/fixtures`);
  }
  generateFixtures(id: string) {
    return this.http.post<TournamentFixture[]>(`${TOURNAMENT}/${id}/generate-fixtures`, {});
  }
  scoreFixture(id: string, fixtureId: string, score1: number, score2: number) {
    return this.http.put<TournamentFixture>(`${TOURNAMENT}/${id}/fixtures/${fixtureId}/result`, {
      score1,
      score2,
    });
  }
  getStandings(id: string) {
    return this.http.get<TournamentStanding[]>(`${TOURNAMENT}/${id}/standings`);
  }
  getReservations(id: string) {
    return this.http.get<MatchSchedule[]>(`${TOURNAMENT}/${id}/reservations`);
  }
  scheduleMatch(id: string, request: ScheduleMatchRequest, reservationId?: string) {
    const path = `${TOURNAMENT}/${id}/reservations`;
    return reservationId
      ? this.http.put<MatchSchedule>(`${path}/${reservationId}`, request)
      : this.http.post<MatchSchedule>(path, request);
  }
  releaseMatch(id: string, reservationId: string) {
    return this.http.delete<void>(`${TOURNAMENT}/${id}/reservations/${reservationId}`);
  }
  tournamentRevenue(fromDate: string, toDate: string, venueId?: string) {
    return this.http.get<OwnerTournamentRevenue>(`${TOURNAMENT}/revenue/me`, {
      fromDate,
      toDate,
      venueId,
    });
  }
  exportReport(kind: 'bookings' | 'revenue' | 'invoice', params: object, id?: string) {
    const suffix = kind === 'invoice' ? `owner-bookings/${id}/invoice` : `owner-${kind}`;
    return this.http.getBytes(
      `/report-service/api/v1/reports/export/${suffix}`,
      kind === 'invoice' ? undefined : { ...params, format: 'xlsx' },
    );
  }
}
