import type { CommunityRepository, SocialPost } from '../community';

export class CommunityUseCases {
  constructor(private readonly repository: CommunityRepository) {}
  searchPlayers(...args: Parameters<CommunityRepository['searchPlayers']>) {
    return this.repository.searchPlayers(...args);
  }
  getFriends(...args: Parameters<CommunityRepository['getFriends']>) {
    return this.repository.getFriends(...args);
  }
  getReceivedRequests(...args: Parameters<CommunityRepository['getReceivedRequests']>) {
    return this.repository.getReceivedRequests(...args);
  }
  getSentRequests(...args: Parameters<CommunityRepository['getSentRequests']>) {
    return this.repository.getSentRequests(...args);
  }
  sendFriendRequest(...args: Parameters<CommunityRepository['sendFriendRequest']>) {
    return this.repository.sendFriendRequest(...args);
  }
  respondFriendRequest(...args: Parameters<CommunityRepository['respondFriendRequest']>) {
    return this.repository.respondFriendRequest(...args);
  }
  unfriend(...args: Parameters<CommunityRepository['unfriend']>) {
    return this.repository.unfriend(...args);
  }
  getRooms(...args: Parameters<CommunityRepository['getRooms']>) {
    return this.repository.getRooms(...args);
  }
  getRoom(...args: Parameters<CommunityRepository['getRoom']>) {
    return this.repository.getRoom(...args);
  }
  getPresence(userIds: string[]) {
    const ids = [...new Set(userIds.filter(Boolean))];
    return ids.length ? this.repository.getPresence(ids) : Promise.resolve([]);
  }
  businessRoom(...args: Parameters<CommunityRepository['businessRoom']>) {
    return this.repository.businessRoom(...args);
  }
  supportRoom(...args: Parameters<CommunityRepository['supportRoom']>) {
    return this.repository.supportRoom(...args);
  }
  unreadWindow(...args: Parameters<CommunityRepository['unreadWindow']>) {
    return this.repository.unreadWindow(...args);
  }
  messageCursor(...args: Parameters<CommunityRepository['messageCursor']>) {
    return this.repository.messageCursor(...args);
  }
  muteRoom(...args: Parameters<CommunityRepository['muteRoom']>) {
    return this.repository.muteRoom(...args);
  }
  clearRoom(...args: Parameters<CommunityRepository['clearRoom']>) {
    return this.repository.clearRoom(...args);
  }
  createDirectRoom(...args: Parameters<CommunityRepository['createDirectRoom']>) {
    return this.repository.createDirectRoom(...args);
  }
  getMessages(...args: Parameters<CommunityRepository['getMessages']>) {
    return this.repository.getMessages(...args);
  }
  sendMessage(...args: Parameters<CommunityRepository['sendMessage']>) {
    return this.repository.sendMessage(...args);
  }
  getFeed(...args: Parameters<CommunityRepository['getFeed']>) {
    return this.repository.getFeed(...args);
  }
  createPost(...args: Parameters<CommunityRepository['createPost']>) {
    return this.repository.createPost(...args);
  }
  toggleLike(post: SocialPost) {
    return this.repository.toggleLike(post);
  }
  searchClubs(...args: Parameters<CommunityRepository['searchClubs']>) {
    return this.repository.searchClubs(...args);
  }
  getClub(...args: Parameters<CommunityRepository['getClub']>) {
    return this.repository.getClub(...args);
  }
  joinClub(...args: Parameters<CommunityRepository['joinClub']>) {
    return this.repository.joinClub(...args);
  }
  leaveClub(...args: Parameters<CommunityRepository['leaveClub']>) {
    return this.repository.leaveClub(...args);
  }
  searchTournaments(...args: Parameters<CommunityRepository['searchTournaments']>) {
    return this.repository.searchTournaments(...args);
  }
  getTournament(...args: Parameters<CommunityRepository['getTournament']>) {
    return this.repository.getTournament(...args);
  }
  registerTournament(...args: Parameters<CommunityRepository['registerTournament']>) {
    return this.repository.registerTournament(...args);
  }
  getMatchStatus() {
    return this.repository.getMatchStatus();
  }
  joinMatchmaking(...args: Parameters<CommunityRepository['joinMatchmaking']>) {
    return this.repository.joinMatchmaking(...args);
  }
  leaveMatchmaking() {
    return this.repository.leaveMatchmaking();
  }
  decideMatch(...args: Parameters<CommunityRepository['decideMatch']>) {
    return this.repository.decideMatch(...args);
  }
  getMatchHistory(offset = 0) {
    return this.repository.getMatchHistory(offset);
  }
  getMatchCandidates() {
    return this.repository.getMatchCandidates();
  }
  selectMatchCandidate(id: string) {
    return this.repository.selectMatchCandidate(id);
  }
}
