import type { OwnerApplication, VenueFacilityLayout } from '@/domain';
import type { MediaAsset, PageResult } from '../dto';
import type {
  EligibilityRule,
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
} from './owner-tournament';
import type {
  OwnerVenueOverview,
  OwnerVenueUpdate,
  OwnerVenueCourt,
  OwnerVenueCourtUpsert,
  CancellationPolicyUpdate,
} from './venue-owner-dashboard';
import type {
  CourtPricingRule,
  CourtPricingRuleUpsert,
  OwnerTimeSlot,
  GenerateTimeSlotsRequest,
  OwnerTimeSlotStatus,
} from './owner-schedule';
import type {
  OwnerBooking,
  OwnerBookingFilter,
  OwnerBookingPaymentResult,
  OwnerBookingStatus,
  OwnerBookingCancellation,
} from './owner-booking';
import type {
  OwnerCheckInResult,
  OwnerCheckInLookup,
  ConfirmOwnerCheckIn,
  CreateWalkInBooking,
  OwnerCheckInFilter,
} from './owner-check-in';
import type {
  OwnerRevenueReport,
  OwnerRevenueFilter,
  OwnerCustomerMetricsReport,
} from './owner-revenue';
import type { OwnerReview, OwnerReviewFilter } from './owner-review';

export type DocumentSlot = 'IDENTITY_FRONT' | 'IDENTITY_BACK' | 'BUSINESS_LICENSE' | 'VENUE_PHOTO';
export interface PreparedDocument {
  slot: DocumentSlot;
  objectKey: string;
  uploadUrl: string;
}
export interface PreparedDocuments {
  ownerApplicationId: string;
  documents: PreparedDocument[];
}
export interface IdentityVerification {
  verificationId: string;
  status: string;
  message?: string;
  document?: { identityNumber?: string; fullName?: string };
}
export interface OwnerApplicationDraft {
  claimedExternalVenueId?: string | null;
  fullName: string;
  phone: string;
  email: string;
  businessName: string;
  businessType: string;
  taxCode: string;
  identityNumber: string;
  address: string;
  ward: string;
  district: string;
  city: string;
  province: string;
  latitude: number;
  longitude: number;
}

export interface OwnerRepository {
  searchAddress(query: string): Promise<AddressSuggestion[]>;
  resolveAddress(refId: string): Promise<AddressSuggestion>;
  previewReport(
    kind: 'bookings' | 'revenue' | 'invoice',
    params: object,
    id?: string,
  ): Promise<Uint8Array>;
  tournamentSummary(): Promise<{
    total: number;
    seatsHeld: number;
    byStatus: Record<string, number>;
  }>;
  getVenues(): Promise<OwnerVenueOverview[]>;
  getVenue(id: string): Promise<OwnerVenueOverview>;
  getCourts(venueId: string): Promise<OwnerVenueCourt[]>;
  updateVenue(id: string, request: OwnerVenueUpdate): Promise<OwnerVenueOverview>;
  saveCourt(venueId: string, request: OwnerVenueCourtUpsert, id?: string): Promise<OwnerVenueCourt>;
  activateCourt(id: string, active: boolean): Promise<OwnerVenueCourt>;
  deleteCourt(id: string): Promise<void>;
  getLayout(id: string): Promise<VenueFacilityLayout | null>;
  saveLayout(id: string, layout: VenueFacilityLayout): Promise<VenueFacilityLayout>;
  savePolicy(id: string, request: CancellationPolicyUpdate): Promise<void>;
  getPricingRules(id: string): Promise<CourtPricingRule[]>;
  savePricingRule(
    courtId: string,
    request: CourtPricingRuleUpsert,
    id?: string,
  ): Promise<CourtPricingRule>;
  deletePricingRule(courtId: string, id: string): Promise<void>;
  getSlots(courtId: string, fromDate: string, toDate: string): Promise<OwnerTimeSlot[]>;
  generateSlots(courtId: string, request: GenerateTimeSlotsRequest): Promise<OwnerTimeSlot[]>;
  changeSlot(id: string, status: OwnerTimeSlotStatus): Promise<OwnerTimeSlot>;
  deleteSlot(id: string): Promise<void>;
  getBookings(filter: OwnerBookingFilter): Promise<PageResult<OwnerBooking>>;
  getBooking(id: string): Promise<OwnerBooking>;
  changeBookingStatus(id: string, status: OwnerBookingStatus): Promise<OwnerBooking>;
  collectPayment(id: string, method: 'CASH' | 'PAYOS'): Promise<OwnerBookingPaymentResult>;
  processCancellation(
    id: string,
    approved: boolean,
    processNote: string,
  ): Promise<OwnerBookingCancellation>;
  completeRefund(id: string, providerRefundId: string): Promise<OwnerBookingCancellation>;
  lookupCheckIn(request: OwnerCheckInLookup): Promise<OwnerCheckInResult>;
  confirmCheckIn(request: ConfirmOwnerCheckIn): Promise<OwnerCheckInResult>;
  walkIn(request: CreateWalkInBooking): Promise<OwnerCheckInResult>;
  checkInHistory(filter: OwnerCheckInFilter): Promise<PageResult<OwnerCheckInResult>>;
  getRevenue(filter: OwnerRevenueFilter): Promise<OwnerRevenueReport>;
  customerMetrics(venueId: string, month: string): Promise<OwnerCustomerMetricsReport>;
  getReviews(filter: OwnerReviewFilter): Promise<PageResult<OwnerReview>>;
  getApplications(page: number): Promise<PageResult<OwnerApplication>>;
  prepareDocuments(
    assets: { slot: DocumentSlot; asset: MediaAsset; fileSize: number }[],
    key: string,
  ): Promise<PreparedDocuments>;
  verifyIdentity(
    id: string,
    front: string,
    back: string,
    frames: string[],
  ): Promise<IdentityVerification>;
  getIdentity(id: string): Promise<IdentityVerification>;
  faceReadiness(frame: string): Promise<{ ready: boolean; message: string }>;
  submitApplication(
    draft: OwnerApplicationDraft,
    prepared: PreparedDocuments,
    verificationId: string,
  ): Promise<OwnerApplication>;
  cleanupDocuments(prepared: PreparedDocuments): Promise<void>;
  getTournaments(
    page: number,
    filter: OwnerTournamentFilter,
  ): Promise<{ items: OwnerTournament[]; totalPages: number; total: number }>;
  getTournament(id: string): Promise<OwnerTournament>;
  saveTournament(request: TournamentUpsert, id?: string): Promise<OwnerTournament>;
  tournamentStatus(id: string, status: TournamentStatus): Promise<OwnerTournament>;
  getPlayFormats(sport: string): Promise<PlayFormat[]>;
  getTeams(id: string): Promise<TournamentRegistration[]>;
  getRules(id: string): Promise<EligibilityRule[]>;
  getFixtures(id: string): Promise<TournamentFixture[]>;
  generateFixtures(id: string): Promise<TournamentFixture[]>;
  scoreFixture(
    id: string,
    fixtureId: string,
    score1: number,
    score2: number,
  ): Promise<TournamentFixture>;
  getStandings(id: string): Promise<TournamentStanding[]>;
  getReservations(id: string): Promise<MatchSchedule[]>;
  scheduleMatch(
    id: string,
    request: ScheduleMatchRequest,
    reservationId?: string,
  ): Promise<MatchSchedule>;
  releaseMatch(id: string, reservationId: string): Promise<void>;
  tournamentRevenue(
    fromDate: string,
    toDate: string,
    venueId?: string,
  ): Promise<OwnerTournamentRevenue>;
  exportReport(
    kind: 'bookings' | 'revenue' | 'invoice',
    params: object,
    id?: string,
  ): Promise<Uint8Array>;
}

export interface AddressSuggestion {
  id: string;
  refId: string;
  title: string;
  formattedAddress: string;
  address: string;
  ward: string;
  district: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
}
