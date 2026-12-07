import type {
  ChatMessage,
  ChatRoom,
  Club,
  MatchSession,
  SocialPost,
  SportType,
  Tournament,
  PlayerSummary,
} from './community';
import type {
  TournamentFixture,
  TournamentRegistration,
  TournamentStanding,
  MatchSchedule,
} from './owner/owner-tournament';
export interface StreamPage<T> {
  items: T[];
  page: number;
  pages: number;
  total: number;
}
export interface SocialComment {
  commentId: string;
  postId: string;
  authorId: string;
  parentCommentId: string | null;
  content: string;
  createdAt: string;
  mentions?: { userId: string; name: string }[];
}
export interface UserBlock {
  blockId: string;
  blockedUserId: string;
  blockedUserName?: string;
  reason?: string;
  blockedAt?: string;
}
export interface ClubDraft {
  logoUrl?: string;
  bannerUrl?: string;
  name: string;
  description?: string;
  city?: string;
  location?: string;
  tags: string[];
  sportType: SportType;
  privacy: 'PUBLIC' | 'PRIVATE';
  approvalMode: 'AUTO' | 'MANUAL';
}
export interface ClubMember {
  respondedBy?: string | null;
  membershipId: string;
  clubId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  status: string;
  introMessage?: string;
}
export interface ClubMembership extends ClubMember {
  club: Club;
}
export interface ClubInvitation {
  invitationId: string;
  status: string;
  message?: string;
  club: Club;
}
export interface ClubActivity {
  clubId?: string;
  activityId: string;
  title: string;
  description?: string;
  startAt: string;
  endAt: string;
  venueId?: string;
}
export interface FeaturedClub {
  club: Club;
  score: number;
  sameSport: boolean;
  sameCity: boolean;
  recentActivities: number;
  newMembers: number;
}
export interface MatchModel {
  mode: 'LEARNED' | 'RULES';
  modelName?: string;
  version?: string;
  trainedAt?: string;
  auc?: number;
  trainedSamples?: number;
  samples: number;
  positives: number;
  minSamples: number;
  minPerClass: number;
  weights: Record<string, number>;
}
export interface ClubPhoto {
  photoId: string;
  clubId: string;
  imageUrl: string;
  uploadedByUserId: string;
  createdAt?: string;
}
export interface ClubMatch {
  matchId: string;
  tournamentId?: string;
  tournamentName: string;
  opponentName: string;
  playedAt: string;
  clubScore: number;
  opponentScore: number;
  result: 'WIN' | 'DRAW' | 'LOSS';
  friendly?: boolean;
  eloChange?: number;
}
export interface ClubTournament {
  tournamentId: string;
  name: string;
  sportType: string;
  format: string;
  status: string;
  startDate: string;
  endDate: string;
  registrationId: string;
  teamName?: string | null;
  teamCount: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  rank?: number | null;
  champion: boolean;
}
export interface ScoutedPlayer extends PlayerSummary {
  profileVisible: boolean;
  skillLevel?: string;
  eloRating?: number;
  preferredPositions?: string[];
  city?: string;
  distanceKm?: number;
  fitScore?: number;
  playStyle?: string;
  matchCount?: number;
  winCount?: number;
  drawCount?: number;
  lossCount?: number;
  /** API ratio in [0, 1]. */
  winRate?: number;
  availabilities?: { dayOfWeek: string; startTime: string; endTime: string }[];
  withinPlayerRadius: boolean;
  shortlisted: boolean;
}
export interface ShortlistEntry {
  userId: string;
  note?: string;
  relation: 'NONE' | 'INVITED' | 'REQUESTED' | 'MEMBER' | 'BANNED';
  player?: ScoutedPlayer;
}
export interface SentClubInvitation {
  invitationId: string;
  status: string;
  message?: string;
  player?: ScoutedPlayer;
}
export interface TeamInvitee {
  playerId: string;
  playerName: string;
  lineupRole: 'CAPTAIN' | 'PLAYER' | 'SUBSTITUTE';
  shirtNumber?: number;
}
export interface TournamentEntry {
  playerId?: string;
  teamName?: string;
  type: 'INDIVIDUAL' | 'TEAM';
  skillLevel?: string;
  lineups?: TeamInvitee[];
}
export interface TeamInvitation {
  tournamentId: string;
  registrationId: string;
  tournamentName: string;
  teamName?: string;
}
export interface FeeCheckout {
  paymentId: string;
  status?: string;
  checkoutUrl?: string;
  qrCodeContent?: string;
  amount: number;
  expiresAt?: string;
}
export interface ChatEvent {
  connected?: boolean;
  message?: ChatMessage;
  typing?: { roomId: string; userId: string; isTyping: boolean };
  presence?: { userId: string; online: boolean; lastSeenAt?: string };
}
export interface ChatRealtime {
  watch(userId: string, roomId: string, listener: (event: ChatEvent) => void): () => void;
  typing(roomId: string, userId: string, value: boolean): void;
}
export interface PostDraft {
  playerCall?: Omit<NonNullable<SocialPost['playerCall']>, 'clubName' | 'filled'> | null;
  content: string;
  visibility: 'PUBLIC' | 'FRIENDS' | 'PRIVATE';
  sport: SportType | null;
  mentions: { userId: string; name: string }[];
  attachments: {
    storageKey: string;
    type: 'IMAGE' | 'VIDEO' | 'FILE';
    displayOrder: number;
  }[];
}
export interface SocialRepository {
  moderationDecisions(
    page: number,
  ): Promise<StreamPage<import('./content-moderation').ModerationDecision>>;
  appealDecision(actionId: string, reason: string): Promise<void>;
  post(id: string): Promise<SocialPost>;
  authorStats(id: string): Promise<{ authorId: string; postCount: number }>;
  friendSuggestions(
    offset: number,
    sports?: string[],
  ): Promise<{ authorId: string; postCount: number; reason?: string | null }[]>;
  openPlayerCalls(club: boolean, sport?: string, limit?: number): Promise<SocialPost[]>;
  featuredClubs(
    page: number,
    query: { sport?: string; city?: string; sports?: string[]; cities?: string[] },
  ): Promise<StreamPage<FeaturedClub>>;
  clubRequests(): Promise<ClubMembership[]>;
  upcomingClubActivities(page: number): Promise<StreamPage<ClubActivity>>;
  clubActivityPage(id: string, page: number): Promise<StreamPage<ClubActivity>>;
  tournamentRules(id: string): Promise<import('./owner/owner-tournament').EligibilityRule[]>;
  matchModel(): Promise<MatchModel>;
  updateMatchProposal(
    id: string,
    request: { bookingId?: string; status?: 'BOOKING_PENDING' | 'BOOKED' | 'CANCELLED' },
  ): Promise<MatchSession>;
  trendingTags(
    sports?: string[],
  ): Promise<{ tag: string; postCount: number; authorCount: number }[]>;
  tagSuggestions(): Promise<{ tag: string; postCount: number; authorCount: number }[]>;
  createPost(draft: PostDraft): Promise<SocialPost>;
  feed(
    page: number,
    filter: {
      followingOnly?: boolean;
      withFriends?: boolean;
      sport?: string;
      tag?: string;
      playerCallsOnly?: boolean;
      authorId?: string;
      sports?: string;
    },
    saved?: boolean,
    size?: number,
  ): Promise<StreamPage<SocialPost>>;
  savePost(id: string, draft: PostDraft): Promise<SocialPost>;
  deletePost(id: string): Promise<void>;
  comments(id: string, page: number): Promise<StreamPage<SocialComment>>;
  comment(
    id: string,
    content: string,
    parentCommentId: string | null,
    mentions?: { userId: string; name: string }[],
  ): Promise<SocialComment>;
  setPlayerCallFilled(id: string, filled: boolean): Promise<SocialPost>;
  deleteComment(id: string): Promise<void>;
  updateComment(
    id: string,
    content: string,
    mentions: { userId: string; name: string }[],
  ): Promise<SocialComment>;
  sharePost(id: string, caption: string, visibility?: PostDraft['visibility']): Promise<SocialPost>;
  bookmark(id: string, save: boolean): Promise<SocialPost>;
  report(type: 'POST' | 'COMMENT' | 'USER', id: string, reason: string): Promise<void>;
  getBlocks(userId: string): Promise<UserBlock[]>;
  block(userId: string, targetId: string, reason: string): Promise<UserBlock>;
  unblock(userId: string, id: string): Promise<void>;
  follow(userId: string, value: boolean): Promise<void>;
  getFollowing(): Promise<string[]>;
  createClub(draft: ClubDraft): Promise<Club>;
  updateClub(id: string, draft: ClubDraft): Promise<Club>;
  myClubs(): Promise<ClubMembership[]>;
  clubMembership(id: string): Promise<ClubMember | null>;
  clubMembers(id: string, page: number, status: string): Promise<StreamPage<ClubMember>>;
  respondMember(id: string, membershipId: string, accepted: boolean): Promise<ClubMember>;
  memberRole(id: string, membershipId: string, role: 'ADMIN' | 'MEMBER'): Promise<ClubMember>;
  removeMember(id: string, membershipId: string, ban: boolean): Promise<void>;
  unban(id: string, membershipId: string): Promise<void>;
  inviteClubMember(id: string, userId: string): Promise<void>;
  clubInvitations(): Promise<ClubInvitation[]>;
  respondClubInvitation(id: string, accept: boolean): Promise<void>;
  clubActivities(id: string): Promise<ClubActivity[]>;
  clubPhotos(id: string, page: number): Promise<StreamPage<ClubPhoto>>;
  addClubPhotos(id: string, imageKeys: string[]): Promise<ClubPhoto[]>;
  deleteClubPhoto(id: string, photoId: string): Promise<void>;
  clubMatches(id: string, page: number, tournamentId?: string): Promise<StreamPage<ClubMatch>>;
  clubTournaments(id: string): Promise<ClubTournament[]>;
  shareClubTournament(
    id: string,
    tournamentId: string,
    title: string,
    content: string | null,
  ): Promise<{ postId: string }>;
  resolveMedia(key: string): Promise<string>;
  saveActivity(
    id: string,
    draft: Omit<ClubActivity, 'activityId'>,
    activityId?: string,
  ): Promise<ClubActivity>;
  deleteActivity(id: string, activityId: string): Promise<void>;
  transferClub(id: string, membershipId: string): Promise<void>;
  disbandClub(id: string): Promise<void>;
  scouting(
    id: string,
    filters: { radiusKm?: number; skillLevels?: string[]; position?: string; availableOn?: string },
  ): Promise<ScoutedPlayer[]>;
  shortlist(id: string): Promise<ShortlistEntry[]>;
  saveShortlist(id: string, userId: string, note: string): Promise<ShortlistEntry>;
  removeShortlist(id: string, userId: string): Promise<void>;
  sentClubInvitations(id: string): Promise<SentClubInvitation[]>;
  cancelClubInvitation(id: string, invitationId: string): Promise<void>;
  clubRelations(id: string, userIds: string[]): Promise<Record<string, ShortlistEntry['relation']>>;
  tournamentTeams(id: string): Promise<TournamentRegistration[]>;
  tournamentFixtures(id: string): Promise<TournamentFixture[]>;
  tournamentStandings(id: string): Promise<TournamentStanding[]>;
  tournamentReservations(id: string): Promise<MatchSchedule[]>;
  registerTeam(id: string, draft: TournamentEntry): Promise<TournamentRegistration>;
  cancelRegistration(id: string, registrationId: string): Promise<void>;
  tournamentInvitations(): Promise<TeamInvitation[]>;
  respondTournamentInvitation(id: string, registrationId: string, accept: boolean): Promise<void>;
  addTeamMembers(id: string, registrationId: string, members: TeamInvitee[]): Promise<void>;
  removeTeamMember(id: string, registrationId: string, playerId: string): Promise<void>;
  tournamentCheckout(id: string, registrationId: string): Promise<FeeCheckout>;
  tournamentPage(
    page: number,
    query: string,
    sport?: string,
    status?: string,
    mine?: boolean,
    options?: { size?: number; sort?: string },
  ): Promise<StreamPage<Tournament>>;
  clubPage(page: number, query: string, sport?: string, city?: string): Promise<StreamPage<Club>>;
  group(userId: string, name: string, participants: PlayerSummary[]): Promise<ChatRoom>;
  readRoom(userId: string, id: string): Promise<void>;
  roomMembers(userId: string, id: string): Promise<string[]>;
  olderMessages(userId: string, id: string, page: number): Promise<ChatMessage[]>;
  getMatchSession(id: string): Promise<MatchSession>;
  selectVenue(id: string, venueId: string, courtId?: string): Promise<MatchSession>;
  refreshVenues(id: string): Promise<MatchSession>;
  registerMatchBooking(id: string, bookingId: string): Promise<MatchSession>;
  matchResult(id: string, myScore: number, opponentScore: number): Promise<MatchSession>;
  matchFeedback(
    id: string,
    rating: number,
    fairPlayRating: number,
    comment: string,
  ): Promise<MatchSession>;
  cancelMatch(id: string): Promise<MatchSession>;
  shareMatch(id: string, title: string, content: string): Promise<void>;
}
