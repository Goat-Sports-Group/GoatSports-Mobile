import type {
  SocialRepository,
  StreamPage,
  SocialComment,
  UserBlock,
  ClubDraft,
  ClubMember,
  ClubMembership,
  ClubInvitation,
  ClubActivity,
  PostDraft,
  FeeCheckout,
  TeamInvitation,
  TeamInvitee,
  TournamentEntry,
  ScoutedPlayer,
  ShortlistEntry,
  SentClubInvitation,
  ClubPhoto,
  ClubMatch,
  ClubTournament,
} from '@/application/social-features';
import type {
  ChatRoom,
  Club,
  MatchSession,
  SocialPost,
  Tournament,
  PlayerSummary,
} from '@/application';
import type {
  TournamentFixture,
  TournamentRegistration,
  TournamentStanding,
  MatchSchedule,
} from '@/application/owner/owner-tournament';
import type { HttpClient } from '../http/http-client';
const SOCIAL = '/social-service/api/v1/social';
const CLUB = '/club-service/api/v1/clubs';
const TOUR = '/club-service/api/v1/tournaments';
const AI = '/ai-service/api/v1/ai/matchmaking/sessions';
interface ApiPage<T> {
  content: T[];
  totalPages?: number;
  totalElements?: number;
  number?: number;
  page?: { totalPages: number; totalElements: number; number: number };
}
export class HttpSocialRepository implements SocialRepository {
  constructor(private readonly http: HttpClient) {}
  moderationDecisions(page: number) {
    return this.page<import('@/application/content-moderation').ModerationDecision>(
      `${SOCIAL}/reports/decisions/me`,
      page + 1,
      {},
      10,
    );
  }
  async appealDecision(actionId: string, reason: string) {
    await this.http.post(`${SOCIAL}/reports/appeals`, { actionId, reason });
  }
  post(id: string) {
    return this.http.get<SocialPost>(`${SOCIAL}/posts/${encodeURIComponent(id)}`);
  }
  authorStats(id: string) {
    return this.http.get<{ authorId: string; postCount: number }>(
      `${SOCIAL}/posts/authors/${encodeURIComponent(id)}/stats`,
    );
  }
  friendSuggestions(offset: number, sports: string[] = []) {
    return this.http.get<{ authorId: string; postCount: number; reason?: string | null }[]>(
      `${SOCIAL}/follows/users/suggestions`,
      { offset, limit: 20, sports: sports.length ? sports.join(',') : undefined },
    );
  }
  openPlayerCalls(club: boolean, sport?: string, limit = 6) {
    return this.http.get<SocialPost[]>(`${SOCIAL}/posts/player-calls`, { club, limit, sport });
  }
  featuredClubs(page: number, query: Parameters<SocialRepository['featuredClubs']>[1]) {
    return this.page<import('@/application').FeaturedClub>(`${CLUB}/featured`, page, {
      sport: query.sports,
      city: query.cities,
      filterSport: query.sport,
      filterCity: query.city,
    });
  }
  clubRequests() {
    return this.http.get<ClubMembership[]>(`${CLUB}/me/requests`);
  }
  upcomingClubActivities(page: number) {
    return this.page<ClubActivity>(`${CLUB}/me/activities/page`, page, {});
  }
  clubActivityPage(id: string, page: number) {
    return this.page<ClubActivity>(`${CLUB}/${encodeURIComponent(id)}/activities/page`, page, {});
  }
  tournamentRules(id: string) {
    return this.http.get<import('@/application/owner/owner-tournament').EligibilityRule[]>(
      `${TOUR}/${encodeURIComponent(id)}/eligibility-rules`,
    );
  }
  matchModel() {
    return this.http.get<import('@/application').MatchModel>(
      '/ai-service/api/v1/ai/matchmaking/model',
    );
  }
  updateMatchProposal(id: string, request: Parameters<SocialRepository['updateMatchProposal']>[1]) {
    return this.http.patch<MatchSession>(`${AI}/${encodeURIComponent(id)}/proposal`, request);
  }
  trendingTags(sports: string[] = []) {
    return this.http.get<{ tag: string; postCount: number; authorCount: number }[]>(
      `${SOCIAL}/posts/tags/trending`,
      { limit: 10, sports: sports.join(',') || undefined },
    );
  }
  tagSuggestions() {
    return this.http.get<{ tag: string; postCount: number; authorCount: number }[]>(
      `${SOCIAL}/posts/tags/suggestions`,
      { limit: 30 },
    );
  }
  async resolveMedia(key: string) {
    return /^https?:\/\//i.test(key) || key.startsWith('data:')
      ? key
      : this.http.getText('/storage-service/api/v1/files', { key });
  }
  async clubPhotos(id: string, page: number) {
    const result = await this.page<ClubPhoto>(`${CLUB}/${id}/photos`, page, {});
    return {
      ...result,
      items: await Promise.all(
        result.items.map(async (p) => ({ ...p, imageUrl: await this.resolveMedia(p.imageUrl) })),
      ),
    };
  }
  addClubPhotos(id: string, imageKeys: string[]) {
    return this.http.post<ClubPhoto[]>(`${CLUB}/${id}/photos`, { imageKeys });
  }
  deleteClubPhoto(id: string, photoId: string) {
    return this.http.delete<void>(`${CLUB}/${id}/photos/${photoId}`);
  }
  clubMatches(id: string, page: number, tournamentId?: string) {
    return this.page<ClubMatch>(`${CLUB}/${id}/matches/page`, page, { tournamentId });
  }
  clubTournaments(id: string) {
    return this.http.get<ClubTournament[]>(`${CLUB}/${id}/tournaments`);
  }
  shareClubTournament(id: string, tournamentId: string, title: string, content: string | null) {
    return this.http.post<{ postId: string }>(`${CLUB}/${id}/tournaments/${tournamentId}/share`, {
      title,
      content,
    });
  }
  createPost(draft: PostDraft) {
    return this.http.post<SocialPost>(`${SOCIAL}/posts`, {
      ...draft,
      content: draft.content.trim() || null,
    });
  }
  private async page<T>(
    path: string,
    page: number,
    query: object,
    size = 20,
  ): Promise<StreamPage<T>> {
    const r = await this.http.get<ApiPage<T>>(path, {
      ...query,
      page,
      size,
    });
    return {
      items: r.content ?? [],
      page: r.page?.number ?? r.number ?? page,
      pages: r.page?.totalPages ?? r.totalPages ?? 0,
      total: r.page?.totalElements ?? r.totalElements ?? 0,
    };
  }
  feed(page: number, filter: object, saved = false, size = 20) {
    return this.page<SocialPost>(`${SOCIAL}/posts${saved ? '/saved' : ''}`, page, filter, size);
  }
  savePost(id: string, draft: PostDraft) {
    return this.http.put<SocialPost>(`${SOCIAL}/posts/${id}`, {
      ...draft,
      content: draft.content.trim() || null,
    });
  }
  deletePost(id: string) {
    return this.http.delete<void>(`${SOCIAL}/posts/${id}`);
  }
  comments(id: string, page: number) {
    return this.page<SocialComment>(`${SOCIAL}/posts/${id}/comments`, page, {});
  }
  comment(
    id: string,
    content: string,
    parentCommentId: string | null,
    mentions: { userId: string; name: string }[] = [],
  ) {
    return this.http.post<SocialComment>(`${SOCIAL}/posts/${id}/comments`, {
      content,
      parentCommentId,
      mentions,
    });
  }
  setPlayerCallFilled(id: string, filled: boolean) {
    return this.http.put<SocialPost>(`${SOCIAL}/posts/${id}/player-call`, { filled });
  }
  deleteComment(id: string) {
    return this.http.delete<void>(`${SOCIAL}/posts/comments/${id}`);
  }
  updateComment(id: string, content: string, mentions: { userId: string; name: string }[]) {
    return this.http.put<SocialComment>(`${SOCIAL}/posts/comments/${id}`, { content, mentions });
  }
  sharePost(id: string, caption: string, visibility: PostDraft['visibility'] = 'PUBLIC') {
    return this.http.post<SocialPost>(`${SOCIAL}/posts/${id}/shares`, {
      caption,
      visibility,
    });
  }
  bookmark(id: string, save: boolean) {
    return save
      ? this.http.put<SocialPost>(`${SOCIAL}/posts/${id}/save`, {})
      : this.http.delete<SocialPost>(`${SOCIAL}/posts/${id}/save`);
  }
  async report(type: 'POST' | 'COMMENT' | 'USER', id: string, reason: string) {
    await this.http.post(`${SOCIAL}/reports`, {
      targetType: type,
      targetId: id,
      reason,
      evidence: [],
    });
  }
  getBlocks(userId: string) {
    return this.http.get<UserBlock[]>(`${SOCIAL}/blocks`, { userId });
  }
  block(userId: string, targetId: string, reason: string) {
    return this.http.post<UserBlock>(`${SOCIAL}/blocks`, {
      blockerId: userId,
      blockedUserId: targetId,
      reason,
    });
  }
  unblock(userId: string, id: string) {
    return this.http.delete<void>(`${SOCIAL}/blocks/${id}`, {
      actorUserId: userId,
    });
  }
  async follow(userId: string, value: boolean) {
    if (value) await this.http.post(`${SOCIAL}/follows/users/${userId}`, {});
    else await this.http.delete(`${SOCIAL}/follows/users/${userId}`);
  }
  getFollowing() {
    return this.http.get<string[]>(`${SOCIAL}/follows/users/me/following`);
  }
  createClub(draft: ClubDraft) {
    return this.http.post<Club>(CLUB, draft);
  }
  updateClub(id: string, draft: ClubDraft) {
    return this.http.patch<Club>(`${CLUB}/${id}`, draft);
  }
  myClubs() {
    return this.http.get<ClubMembership[]>(`${CLUB}/me`);
  }
  clubMembership(id: string) {
    return this.http.get<ClubMember | null>(`${CLUB}/${id}/membership/me`);
  }
  clubMembers(id: string, page: number, status: string) {
    return this.page<ClubMember>(`${CLUB}/${id}/members/page`, page, {
      status,
    });
  }
  respondMember(id: string, membershipId: string, accepted: boolean) {
    return this.http.put<ClubMember>(`${CLUB}/${id}/members/${membershipId}/respond`, { accepted });
  }
  memberRole(id: string, membershipId: string, role: 'ADMIN' | 'MEMBER') {
    return this.http.patch<ClubMember>(`${CLUB}/${id}/members/${membershipId}/role`, { role });
  }
  removeMember(id: string, membershipId: string, ban: boolean) {
    return this.http.delete<void>(`${CLUB}/${id}/members/${membershipId}`, {
      ban: String(ban),
    });
  }
  async unban(id: string, membershipId: string) {
    await this.http.post(`${CLUB}/${id}/members/${membershipId}/unban`, {});
  }
  async inviteClubMember(id: string, userId: string) {
    await this.http.post(`${CLUB}/${id}/invitations`, { inviteeId: userId });
  }
  clubInvitations() {
    return this.http.get<ClubInvitation[]>(`${CLUB}/me/invitations`);
  }
  async respondClubInvitation(id: string, accept: boolean) {
    await this.http.post(`${CLUB}/invitations/${id}/${accept ? 'accept' : 'decline'}`, {});
  }
  clubActivities(id: string) {
    return this.http.get<ClubActivity[]>(`${CLUB}/${id}/activities`);
  }
  saveActivity(id: string, draft: Omit<ClubActivity, 'activityId'>, activityId?: string) {
    return activityId
      ? this.http.put<ClubActivity>(`${CLUB}/${id}/activities/${activityId}`, draft)
      : this.http.post<ClubActivity>(`${CLUB}/${id}/activities`, draft);
  }
  deleteActivity(id: string, activityId: string) {
    return this.http.delete<void>(`${CLUB}/${id}/activities/${activityId}`);
  }
  async transferClub(id: string, membershipId: string) {
    await this.http.patch(
      `${CLUB}/${id}/owner?membershipId=${encodeURIComponent(membershipId)}`,
      {},
    );
  }
  async disbandClub(id: string) {
    await this.http.post(`${CLUB}/${id}/disband`, {});
  }
  scouting(id: string, filters: Parameters<SocialRepository['scouting']>[1]) {
    return this.http.get<ScoutedPlayer[]>(`${CLUB}/${id}/scouting`, { ...filters, limit: 50 });
  }
  shortlist(id: string) {
    return this.http.get<ShortlistEntry[]>(`${CLUB}/${id}/scouting/shortlist`);
  }
  saveShortlist(id: string, userId: string, note: string) {
    return this.http.put<ShortlistEntry>(`${CLUB}/${id}/scouting/shortlist/${userId}`, {
      note: note.trim() || null,
    });
  }
  async removeShortlist(id: string, userId: string) {
    await this.http.delete(`${CLUB}/${id}/scouting/shortlist/${userId}`);
  }
  sentClubInvitations(id: string) {
    return this.http.get<SentClubInvitation[]>(`${CLUB}/${id}/invitations`);
  }
  async cancelClubInvitation(id: string, invitationId: string) {
    await this.http.post(`${CLUB}/${id}/invitations/${invitationId}/cancel`, {});
  }
  clubRelations(id: string, userIds: string[]) {
    return userIds.length
      ? this.http.post<Record<string, ShortlistEntry['relation']>>(
          `${CLUB}/${id}/scouting/relations`,
          { userIds },
        )
      : Promise.resolve({});
  }
  tournamentTeams(id: string) {
    return this.http.get<TournamentRegistration[]>(`${TOUR}/${id}/teams`);
  }
  tournamentFixtures(id: string) {
    return this.http.get<TournamentFixture[]>(`${TOUR}/${id}/fixtures`);
  }
  tournamentStandings(id: string) {
    return this.http.get<TournamentStanding[]>(`${TOUR}/${id}/standings`);
  }
  tournamentReservations(id: string) {
    return this.http.get<MatchSchedule[]>(`${TOUR}/${id}/reservations`);
  }
  registerTeam(id: string, draft: TournamentEntry) {
    return this.http.post<TournamentRegistration>(`${TOUR}/${id}/register`, draft);
  }
  cancelRegistration(id: string, registrationId: string) {
    return this.http.delete<void>(`${TOUR}/${id}/registrations/${registrationId}`);
  }
  tournamentInvitations() {
    return this.http.get<TeamInvitation[]>(`${TOUR}/invitations/me`);
  }
  async respondTournamentInvitation(id: string, registrationId: string, accept: boolean) {
    await this.http.post(`${TOUR}/${id}/registrations/${registrationId}/respond`, { accept });
  }
  async addTeamMembers(id: string, registrationId: string, members: TeamInvitee[]) {
    await this.http.post(`${TOUR}/${id}/registrations/${registrationId}/members`, { members });
  }
  async removeTeamMember(id: string, registrationId: string, playerId: string) {
    await this.http.delete(`${TOUR}/${id}/registrations/${registrationId}/members/${playerId}`);
  }
  tournamentCheckout(id: string, registrationId: string) {
    return this.http.post<FeeCheckout>(
      `${TOUR}/${id}/registrations/${registrationId}/checkout`,
      {},
    );
  }
  tournamentPage(
    page: number,
    keyword: string,
    sportType?: string,
    status?: string,
    mine = false,
    options?: { size?: number; sort?: string },
  ) {
    return this.page<Tournament>(
      `${TOUR}/${mine ? 'me' : 'search'}`,
      page,
      {
        keyword,
        sportType,
        status,
        ...(mine ? { role: 'PARTICIPATING' } : {}),
        sort: options?.sort ?? 'startDate,desc',
      },
      options?.size,
    );
  }
  clubPage(page: number, keyword: string, sportType?: string, city?: string) {
    return this.page<Club>(`${CLUB}/search`, page, { keyword, sportType, city });
  }
  async group(userId: string, name: string, participants: PlayerSummary[]): Promise<ChatRoom> {
    const c = await this.http.post<{
      conversationId: string;
      type: string;
      name: string;
    }>(`${SOCIAL}/conversations/group`, {
      type: 'GROUP',
      name,
      creatorId: userId,
      members: participants.map((p) => ({ userId: p.userId })),
    });
    return {
      roomId: c.conversationId,
      type: c.type,
      name: c.name,
      unreadCount: 0,
    };
  }
  async readRoom(userId: string, id: string) {
    await this.http.put(`${SOCIAL}/conversations/${id}/read`, {}, { userId });
  }
  async roomMembers(userId: string, id: string) {
    const r = await this.http.get<{ members?: { userId: string; leftAt?: string }[] }>(
      `${SOCIAL}/conversations/${id}`,
      { userId },
    );
    return (r.members ?? []).filter((m) => !m.leftAt).map((m) => m.userId);
  }
  async olderMessages(userId: string, id: string, page: number) {
    const p = await this.http.get<
      ApiPage<{
        messageId: string;
        senderId: string;
        senderName?: string;
        content: string;
        sentAt: string;
      }>
    >(`${SOCIAL}/conversations/${id}/messages`, { userId, page, size: 50 });
    return (p.content ?? []).map((m) => ({
      ...m,
      roomId: id,
      createdAt: m.sentAt,
    }));
  }
  getMatchSession(id: string) {
    return this.http.get<MatchSession>(`${AI}/${id}`);
  }
  selectVenue(id: string, venueId: string, courtId?: string) {
    return this.http.post<MatchSession>(`${AI}/${id}/venue`, {
      venueId,
      venueCourtId: courtId,
    });
  }
  refreshVenues(id: string) {
    return this.http.post<MatchSession>(`${AI}/${id}/venues/refresh`, {});
  }
  registerMatchBooking(id: string, bookingId: string) {
    return this.http.post<MatchSession>(`${AI}/${id}/booking`, { bookingId });
  }
  matchResult(id: string, myScore: number, opponentScore: number) {
    return this.http.post<MatchSession>(`${AI}/${id}/result`, {
      myScore,
      opponentScore,
    });
  }
  matchFeedback(id: string, rating: number, fairPlayRating: number, comment: string) {
    return this.http.post<MatchSession>(`${AI}/${id}/feedback`, {
      rating,
      fairPlayRating,
      comment,
    });
  }
  cancelMatch(id: string) {
    return this.http.delete<MatchSession>(`${AI}/${id}`);
  }
  async shareMatch(id: string, title: string, content: string) {
    await this.http.post(`${AI}/${id}/share`, { title, content });
  }
}
