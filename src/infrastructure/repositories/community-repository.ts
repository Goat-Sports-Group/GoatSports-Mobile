import { randomUUID } from 'expo-crypto';
import type {
  ChatMessage,
  ChatPresence,
  ChatRoom,
  ChatMessageWindow,
  ChatSendOptions,
  Club,
  CommunityRepository,
  Friendship,
  MatchSession,
  MatchStatus,
  MatchCandidate,
  PlayerSummary,
  SkillLevel,
  SocialPost,
  SportType,
  Tournament,
} from '@/application';
import type { HttpClient } from '../http/http-client';

const SOCIAL = '/social-service/api/v1/social';
const CLUB = '/club-service/api/v1';
const AI = '/ai-service/api/v1/ai';

interface SpringPage<T> {
  content: T[];
}
interface Conversation {
  conversationId: string;
  type: string;
  name?: string;
  lastMessageContent?: string;
  lastMessageAt?: string;
  unreadCount?: number;
  members?: NonNullable<ChatRoom['participants']>;
  subjectType?: ChatRoom['subjectType'];
  subjectId?: string;
  awaitingReply?: boolean;
  muted?: boolean;
  blockState?: ChatRoom['blockState'];
}
interface ApiMessage {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  content: string;
  sentAt: string;
  clientMessageId?: string;
  type?: string;
  status?: string;
  deleted?: boolean;
  attachments?: ChatMessage['attachments'];
  receipts?: ChatMessage['receipts'];
}

export class HttpCommunityRepository implements CommunityRepository {
  constructor(private readonly http: HttpClient) {}
  searchPlayers(query: string, currentUserId: string) {
    return this.http.get<PlayerSummary[]>('/auth-service/api/v1/users/search', {
      query,
      excludeUserId: currentUserId,
      limit: 12,
    });
  }
  getFriends(userId: string) {
    return this.http.get<Friendship[]>(`${SOCIAL}/friends`, { userId });
  }
  getReceivedRequests(userId: string) {
    return this.http.get<Friendship[]>(`${SOCIAL}/friends/requests/received`, {
      userId,
    });
  }
  getSentRequests(userId: string) {
    return this.http.get<Friendship[]>(`${SOCIAL}/friends/requests/sent`, {
      userId,
    });
  }
  sendFriendRequest(userId: string, targetUserId: string) {
    return this.http.post<Friendship>(`${SOCIAL}/friends/requests`, {
      requesterId: userId,
      addresseeId: targetUserId,
    });
  }
  respondFriendRequest(userId: string, friendshipId: string, accepted: boolean) {
    return this.http.put<Friendship>(`${SOCIAL}/friends/requests/${friendshipId}/respond`, {
      actorUserId: userId,
      accepted,
    });
  }
  unfriend(userId: string, friendshipId: string) {
    return this.http.delete<void>(`${SOCIAL}/friends/${friendshipId}`, {
      userId,
    });
  }
  async getRooms(
    userId: string,
    options: { page?: number; types?: string[]; supportInbox?: boolean; oneIndexed?: boolean } = {},
  ): Promise<ChatRoom[]> {
    const page = await this.http.get<SpringPage<Conversation>>(
      `${SOCIAL}/conversations${options.supportInbox ? '/support/inbox' : ''}`,
      {
        userId,
        page: (options.page ?? 0) + (options.oneIndexed ? 1 : 0),
        size: 30,
        types: options.types?.join(','),
      },
    );
    return (page.content ?? []).map((item) => this.room(item, userId));
  }
  async getRoom(userId: string, roomId: string) {
    return this.room(
      await this.http.get<Conversation>(`${SOCIAL}/conversations/${roomId}`, { userId }),
      userId,
    );
  }
  getPresence(userIds: string[]) {
    return this.http.get<ChatPresence[]>(`${SOCIAL}/presence`, { userIds });
  }
  async businessRoom(userId: string, request: Parameters<CommunityRepository['businessRoom']>[1]) {
    return this.room(
      await this.http.post<Conversation>(`${SOCIAL}/conversations/business`, request),
      userId,
    );
  }
  async supportRoom(userId: string, ownerId?: string) {
    const query = ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : '';
    return this.room(
      await this.http.post<Conversation>(`${SOCIAL}/conversations/support${query}`),
      userId,
    );
  }
  async unreadWindow(roomId: string): Promise<ChatMessageWindow> {
    const r = await this.http.get<{
      messages?: ApiMessage[];
      firstUnreadMessageId?: string | null;
      hasOlder: boolean;
      hasNewer: boolean;
    }>(`${SOCIAL}/conversations/${roomId}/messages/unread-window`, { size: 50 });
    return {
      messages: (r.messages ?? []).map(this.message),
      firstUnreadMessageId: r.firstUnreadMessageId ?? null,
      hasOlder: !!r.hasOlder,
      hasNewer: !!r.hasNewer,
    };
  }
  async messageCursor(roomId: string, cursor: { before?: string; after?: string }) {
    const items = await this.http.get<ApiMessage[]>(
      `${SOCIAL}/conversations/${roomId}/messages/cursor`,
      { ...cursor, size: 50 },
    );
    return items.map(this.message);
  }
  async muteRoom(roomId: string, muted: boolean) {
    await this.http.put(`${SOCIAL}/conversations/${roomId}/mute`, {}, { muted });
  }
  async clearRoom(roomId: string) {
    await this.http.delete(`${SOCIAL}/conversations/${roomId}`);
  }
  async createDirectRoom(userId: string, targetUserId: string): Promise<ChatRoom> {
    return this.room(
      await this.http.post<Conversation>(
        `${SOCIAL}/conversations/direct?user1Id=${encodeURIComponent(userId)}&user2Id=${encodeURIComponent(targetUserId)}`,
      ),
      userId,
    );
  }
  async getMessages(userId: string, roomId: string): Promise<ChatMessage[]> {
    const page = await this.http.get<SpringPage<ApiMessage>>(
      `${SOCIAL}/conversations/${roomId}/messages`,
      { userId, page: 0, size: 50 },
    );
    return (page.content ?? []).map(this.message);
  }
  async sendMessage(
    userId: string,
    roomId: string,
    content: string,
    options: ChatSendOptions = {},
  ): Promise<ChatMessage> {
    return this.message(
      await this.http.post<ApiMessage>(`${SOCIAL}/conversations/${roomId}/messages`, {
        senderId: userId,
        clientMessageId: options.clientMessageId ?? randomUUID(),
        content,
        type: options.attachments?.length ? 'IMAGE' : 'TEXT',
        attachments: options.attachments ?? [],
      }),
    );
  }
  async getFeed(page = 0): Promise<SocialPost[]> {
    return (
      (
        await this.http.get<SpringPage<SocialPost>>(`${SOCIAL}/posts`, {
          page,
          size: 20,
        })
      ).content ?? []
    );
  }
  createPost(content: string) {
    return this.http.post<SocialPost>(`${SOCIAL}/posts`, {
      content,
      visibility: 'PUBLIC',
      attachments: [],
      sport: null,
      mentions: [],
    });
  }
  toggleLike(post: SocialPost) {
    return post.likedByCurrentUser
      ? this.http.delete<SocialPost>(`${SOCIAL}/posts/${post.postId}/like`)
      : this.http.post<SocialPost>(`${SOCIAL}/posts/${post.postId}/like`, {});
  }
  async searchClubs(keyword?: string, sportType?: SportType): Promise<Club[]> {
    return (
      (
        await this.http.get<SpringPage<Club>>(`${CLUB}/clubs/search`, {
          keyword,
          sportType,
          size: 20,
        })
      ).content ?? []
    );
  }
  getClub(clubId: string) {
    return this.http.get<Club>(`${CLUB}/clubs/${clubId}`);
  }
  async joinClub(clubId: string, message?: string) {
    await this.http.post(`${CLUB}/clubs/${clubId}/join`, { message });
  }
  async leaveClub(clubId: string) {
    await this.http.delete(`${CLUB}/clubs/${clubId}/leave`);
  }
  async searchTournaments(keyword?: string, sportType?: SportType): Promise<Tournament[]> {
    return (
      (
        await this.http.get<SpringPage<Tournament>>(`${CLUB}/tournaments/search`, {
          keyword,
          sportType,
          size: 20,
        })
      ).content ?? []
    );
  }
  getTournament(tournamentId: string) {
    return this.http.get<Tournament>(`${CLUB}/tournaments/${tournamentId}`);
  }
  async registerTournament(tournamentId: string, userId: string, skillLevel: SkillLevel) {
    await this.http.post(`${CLUB}/tournaments/${tournamentId}/register`, {
      playerId: userId,
      type: 'INDIVIDUAL',
      skillLevel,
    });
  }
  getMatchStatus() {
    return this.http.get<MatchStatus>(`${AI}/matchmaking/status`);
  }
  joinMatchmaking(payload: Record<string, unknown>) {
    return this.http.post<MatchStatus>(`${AI}/matchmaking/queue`, payload);
  }
  async leaveMatchmaking() {
    await this.http.delete(`${AI}/matchmaking/queue`);
  }
  decideMatch(sessionId: string, accepted: boolean) {
    return this.http.post<MatchSession>(`${AI}/matchmaking/sessions/${sessionId}/acceptances`, {
      decision: accepted ? 'ACCEPTED' : 'REJECTED',
    });
  }
  getMatchHistory(offset = 0) {
    return this.http.get<MatchSession[]>(`${AI}/matchmaking/sessions`, {
      limit: 10,
      offset,
    });
  }
  getMatchCandidates() {
    return this.http.get<MatchCandidate[]>(`${AI}/matchmaking/candidates`, { limit: 10 });
  }
  selectMatchCandidate(participantId: string) {
    return this.http.post<MatchSession>(
      `${AI}/matchmaking/candidates/${encodeURIComponent(participantId)}/select`,
      {},
    );
  }
  private room(item: Conversation, userId: string): ChatRoom {
    const peer = item.members?.find((member) => member.userId !== userId);
    return {
      roomId: item.conversationId,
      type: item.type,
      name: item.type === 'DIRECT' ? peer?.userName || item.name : item.name,
      lastMessage: item.lastMessageContent,
      lastMessageAt: item.lastMessageAt,
      unreadCount: item.unreadCount ?? 0,
      subjectType: item.subjectType,
      subjectId: item.subjectId,
      awaitingReply: item.awaitingReply,
      muted: !!item.muted,
      blockState: item.blockState ?? null,
      participants: (item.members ?? []).filter((m) => !m.leftAt),
    };
  }
  private message(item: ApiMessage): ChatMessage {
    return {
      messageId: item.messageId,
      roomId: item.conversationId,
      senderId: item.senderId,
      senderName: item.senderName,
      content: item.content,
      createdAt: item.sentAt,
      clientMessageId: item.clientMessageId,
      type: item.type,
      status: item.status,
      deleted: item.deleted,
      attachments: item.attachments ?? [],
      receipts: item.receipts ?? [],
    };
  }
}
