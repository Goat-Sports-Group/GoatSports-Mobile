export type SportType =
  'FOOTBALL' | 'BADMINTON' | 'TENNIS' | 'BASKETBALL' | 'PICKLEBALL' | 'VOLLEYBALL';
export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'PRO';

export interface PlayerSummary {
  userId: string;
  username: string;
  fullName: string;
  avatarUrl?: string;
}
export interface Friendship {
  friendshipId: string;
  requesterId: string;
  addresseeId: string;
  requesterName?: string;
  addresseeName?: string;
  status: string;
  requestedAt: string;
}
export interface ChatRoom {
  roomId: string;
  type: string;
  name?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
  subjectType?: 'VENUE' | 'TOURNAMENT' | 'BOOKING';
  subjectId?: string;
  awaitingReply?: boolean;
  muted?: boolean;
  blockState?: 'BLOCKED_BY_ME' | 'BLOCKED_BY_THEM' | null;
  participants?: { userId: string; userName?: string; role?: string; leftAt?: string }[];
}
export interface ChatMessage {
  messageId: string;
  roomId: string;
  senderId: string;
  senderName?: string;
  content: string;
  createdAt: string;
  clientMessageId?: string;
  type?: string;
  status?: string;
  deleted?: boolean;
  attachments?: {
    storageKey: string;
    type: 'IMAGE' | 'VIDEO' | 'FILE';
    fileName?: string;
    fileSize?: number;
  }[];
  receipts?: { userId: string; status: string; occurredAt: string }[];
}
export interface ChatMessageWindow {
  messages: ChatMessage[];
  firstUnreadMessageId: string | null;
  hasOlder: boolean;
  hasNewer: boolean;
}
export interface ChatPresence {
  userId: string;
  online: boolean;
  lastSeenAt?: string;
}
export interface ChatSendOptions {
  clientMessageId?: string;
  attachments?: NonNullable<ChatMessage['attachments']>;
}
export interface PlayerCallVenue {
  kind: 'PARTNER' | 'EXTERNAL';
  venueId: string;
  name: string;
  latitude: number;
  longitude: number;
}
export interface SocialPost {
  playerCall?: {
    sport: SportType;
    playFormat: string | null;
    playDate: string;
    startTime: string;
    endTime: string;
    location: string;
    slots: number;
    skillNote: string | null;
    clubId: string | null;
    clubName?: string | null;
    filled?: boolean;
    venue?: PlayerCallVenue | null;
  } | null;
  postId: string;
  authorId: string;
  content: string;
  visibility: string;
  createdAt: string;
  publishedAt?: string;
  updatedAt?: string;
  sharedPostId?: string | null;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  likedByCurrentUser: boolean;
  savedByCurrentUser?: boolean;
  sport?: SportType | null;
  tags?: string[];
  mentions?: { userId: string; name: string }[];
  attachments?: { storageKey: string; type: string; displayOrder: number }[];
  sharedPost?: SocialPost | null;
  sharedPostUnavailable?: boolean;
  highlight?: {
    kind?: 'MATCH' | 'TOURNAMENT';
    refId?: string;
    title: string;
    headline?: string | null;
    /** Server-formatted schedule and venue. Keep this text intact. */
    subtitle?: string | null;
    result?: string | null;
    sides: { name: string; score: number | null; winner: boolean }[];
    stats?: { label: string; value: string }[];
    clubId?: string | null;
    clubName?: string | null;
    tagged?: string[];
  } | null;
}
export interface Club {
  logoUrl?: string;
  bannerUrl?: string;
  clubId: string;
  active?: boolean;
  eloRating?: number;
  ownerId: string;
  name: string;
  description?: string;
  sportType: SportType;
  privacy: string;
  approvalMode: string;
  memberCount: number;
  winRate: number;
  conversationId?: string;
  city?: string;
  location?: string;
  tags?: string[];
  disbandedAt?: string | null;
}
export interface Tournament {
  tournamentId: string;
  organizerId: string;
  name: string;
  description?: string;
  sportType: SportType;
  format: string;
  status: string;
  maxParticipants: number;
  currentParticipants: number;
  entryFee: number;
  prizePool: number;
  registrationOpenDate: string;
  registrationCloseDate: string;
  startDate: string;
  endDate: string;
  dailyStartTime?: string;
  rules: string[];
  participantType?: 'INDIVIDUAL' | 'TEAM';
  rosterMin?: number;
  rosterMax?: number;
  playFormatLabel?: string;
}
export interface MatchPlayer {
  participantId: string;
  participantProfileId?: string;
  members?: { userId: string }[];
  managerIds?: string[];
  name: string;
  sportType: SportType;
  eloRating: number;
  skillLevel?: SkillLevel;
}
export interface MatchSession {
  acceptances?: { participantProfileId: string; decision: string }[];
  resultClaims?: { submittedBy: string }[];
  resultDeadlineAt?: string;
  sessionId: string;
  sportType: SportType;
  playDate: string;
  startTime: string;
  endTime: string;
  status: string;
  compatibilityScore: number;
  distanceKm: number;
  participants: MatchPlayer[];
  expiresAt: string;
  proposal?: {
    offlineBooking?: boolean;
    cancelReason?: string;
    designatedBookerId?: string;
    conversationId?: string;
    venueId?: string;
    venueCourtId?: string;
    bookingId?: string;
    status: string;
    venueSearchStatus?: string;
    venueOptions?: {
      external?: boolean;
      phone?: string;
      latitude?: number;
      longitude?: number;
      venueId: string;
      venueCourtId?: string;
      venueName: string;
      address: string;
      distanceKm: number;
      rating: number;
      matchReason: string;
      suggestedCourts: string[];
      slotStart?: string;
      slotEnd?: string;
    }[];
  };
  result?: {
    participantOneScore: number;
    participantTwoScore: number;
    winnerId?: string;
    eloUpdates: Record<string, number>;
  };
}
export interface MatchStatus {
  status: string;
  queueSize?: number;
  session?: MatchSession;
  search?: {
    sportType: SportType;
    playFormat?: string;
    playDate: string;
    startTime: string;
    endTime: string;
    queuedAt: string;
    queuedBy?: string;
    leaderName?: string;
    members: { userId: string; name: string }[];
  };
}
export interface MatchCandidate {
  participant: MatchPlayer;
  distanceKm: number;
  eloDifference: number;
  startTime: string;
  endTime: string;
}

export interface CommunityRepository {
  searchPlayers(query: string, currentUserId: string): Promise<PlayerSummary[]>;
  getFriends(userId: string): Promise<Friendship[]>;
  getReceivedRequests(userId: string): Promise<Friendship[]>;
  getSentRequests(userId: string): Promise<Friendship[]>;
  sendFriendRequest(userId: string, targetUserId: string): Promise<Friendship>;
  respondFriendRequest(
    userId: string,
    friendshipId: string,
    accepted: boolean,
  ): Promise<Friendship>;
  unfriend(userId: string, friendshipId: string): Promise<void>;
  getRooms(
    userId: string,
    options?: { page?: number; types?: string[]; supportInbox?: boolean; oneIndexed?: boolean },
  ): Promise<ChatRoom[]>;
  getRoom(userId: string, roomId: string): Promise<ChatRoom>;
  getPresence(userIds: string[]): Promise<ChatPresence[]>;
  businessRoom(
    userId: string,
    request: {
      ownerId: string;
      subjectType: 'VENUE' | 'TOURNAMENT' | 'BOOKING';
      subjectId: string;
    },
  ): Promise<ChatRoom>;
  supportRoom(userId: string, ownerId?: string): Promise<ChatRoom>;
  unreadWindow(roomId: string): Promise<ChatMessageWindow>;
  messageCursor(
    roomId: string,
    cursor: { before?: string; after?: string },
  ): Promise<ChatMessage[]>;
  muteRoom(roomId: string, muted: boolean): Promise<void>;
  clearRoom(roomId: string): Promise<void>;
  createDirectRoom(userId: string, targetUserId: string): Promise<ChatRoom>;
  getMessages(userId: string, roomId: string): Promise<ChatMessage[]>;
  sendMessage(
    userId: string,
    roomId: string,
    content: string,
    options?: ChatSendOptions,
  ): Promise<ChatMessage>;
  getFeed(page?: number): Promise<SocialPost[]>;
  createPost(content: string): Promise<SocialPost>;
  toggleLike(post: SocialPost): Promise<SocialPost>;
  searchClubs(keyword?: string, sportType?: SportType): Promise<Club[]>;
  getClub(clubId: string): Promise<Club>;
  joinClub(clubId: string, message?: string): Promise<void>;
  leaveClub(clubId: string): Promise<void>;
  searchTournaments(keyword?: string, sportType?: SportType): Promise<Tournament[]>;
  getTournament(tournamentId: string): Promise<Tournament>;
  registerTournament(tournamentId: string, userId: string, skillLevel: SkillLevel): Promise<void>;
  getMatchStatus(): Promise<MatchStatus>;
  joinMatchmaking(payload: Record<string, unknown>): Promise<MatchStatus>;
  leaveMatchmaking(): Promise<void>;
  decideMatch(sessionId: string, accepted: boolean): Promise<MatchSession>;
  getMatchHistory(offset?: number): Promise<MatchSession[]>;
  getMatchCandidates(): Promise<MatchCandidate[]>;
  selectMatchCandidate(participantId: string): Promise<MatchSession>;
}
