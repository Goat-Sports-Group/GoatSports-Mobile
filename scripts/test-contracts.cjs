// Run real adapters with platform boundaries stubbed; no live mutations.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const crypto = require('node:crypto');
const { Buffer } = require('node:buffer');
const { setImmediate } = require('node:timers');
const ts = require('typescript');
const root = path.resolve(process.cwd(), 'src');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (name, parent, ...args) {
  if (name.startsWith('@/')) name = path.join(root, name.slice(2));
  return originalResolve.call(this, name, parent, ...args);
};
const originalLoad = Module._load;
Module._load = function (name, parent, ...args) {
  if (name === 'react-native') return { Platform: { OS: 'web' } };
  if (name === 'expo-secure-store') return {};
  if (name === 'expo-crypto')
    return {
      randomUUID: () => crypto.randomUUID(),
      getRandomBytes: (size) => new Uint8Array(crypto.randomBytes(size)),
      getRandomValues: (bytes) => crypto.webcrypto.getRandomValues(bytes),
    };
  return originalLoad.call(this, name, parent, ...args);
};
require.extensions['.ts'] = (module, file) => {
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  module._compile(code, file);
};
const { HttpClient } = require('../src/infrastructure/http/http-client.ts');
const {
  HttpBookingRepository,
} = require('../src/infrastructure/repositories/booking-repository.ts');
const {
  HttpClientFeatureRepository,
} = require('../src/infrastructure/repositories/client-feature-repository.ts');
const { HttpSocialRepository } = require('../src/infrastructure/repositories/social-repository.ts');
const { HttpOwnerRepository } = require('../src/infrastructure/repositories/owner-repository.ts');
const {
  HttpCommunityRepository,
} = require('../src/infrastructure/repositories/community-repository.ts');
const {
  HttpPlatformRepository,
} = require('../src/infrastructure/repositories/platform-repository.ts');
const { PlatformUseCases } = require('../src/application/use-cases/platform-use-cases.ts');
const { SocialUseCases } = require('../src/application/use-cases/social-use-cases.ts');
const { bookingRefundEstimate } = require('../src/application/use-cases/booking-use-cases.ts');
const { BookingStatus, TimeSlotStatus } = require('../src/domain/models.ts');
const {
  ClientFeatureUseCases,
} = require('../src/application/use-cases/client-feature-use-cases.ts');
const { BankPayloadCipher } = require('../src/infrastructure/security/bank-payload-cipher.ts');
const requests = [];
let response = { data: {} };
global.fetch = async (url, options = {}) => {
  requests.push({ url, ...options });
  return new Response(JSON.stringify(response), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
async function main() {
  await require('./contracts-calendar-date.cjs')();
  await require('./contracts-check-in-2026-12-17.cjs')();
  await require('./contracts-workspaces-2026-12-14.cjs')();
  await require('./contracts-player-navigation.cjs')();
  await require('./contracts-device-position.cjs')();
  const http = new HttpClient();
  await require('./contracts-sync-2026-12-06.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  await require('./contracts-sync-2026-10-16.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  await require('./contracts-sync-2026-10-20.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  assert.equal(BookingStatus.NO_SHOW, 'NO_SHOW');
  await require('./contracts-parity-2026-10-20.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  assert.equal(TimeSlotStatus.TOURNAMENT, 'TOURNAMENT');
  await require('./contracts-parity-2026-10-29.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  const playTime = new Date('2026-10-10T18:00:00').getTime();
  await require('./contracts-home-checkout-2026-11-03.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  await require('./contracts-venue-detail-ui-2026-10-30.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  await require('./contracts-venue-search-ui-2026-10-30.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  await require('./contracts-matchmaking-ui-2026-10-30.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  await require('./contracts-feed-parity-2026-10-30.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  await require('./contracts-booking-parity-2026-10-29.cjs')({
    http,
    requests,
    respond: (value) => {
      response = value;
    },
  });
  const refundBooking = {
    status: 'CONFIRMED',
    playDate: '2026-10-10',
    startTime: '18:00',
    createdAt: new Date(playTime - 72 * 3600000).toISOString(),
    depositPaymentId: 'paid',
    depositAmount: 100000,
    cancellationPolicy: {
      fullRefundHoursBefore: 24,
      partialRefundHoursBefore: 12,
      partialRefundPercentage: 50,
      noRefundHoursBefore: 0,
    },
  };
  assert.equal(bookingRefundEstimate(refundBooking, playTime - 24 * 3600000).amount, 100000);
  assert.equal(bookingRefundEstimate(refundBooking, playTime - 12 * 3600000).amount, 50000);
  assert.equal(bookingRefundEstimate(refundBooking, playTime - 3600000).amount, 0);
  assert.equal(
    bookingRefundEstimate(
      { ...refundBooking, depositPaymentId: undefined },
      playTime - 24 * 3600000,
    ).amount,
    0,
  );
  assert.equal(
    bookingRefundEstimate(refundBooking, Date.parse(refundBooking.createdAt) + 3600000).automatic,
    true,
  );
  // New web features keep the same service boundaries and preserve chat payloads.
  const platformRepo = new HttpPlatformRepository(http);
  const platform = new PlatformUseCases(platformRepo);
  const support = {
    fullName: '  Người chơi  ',
    email: ' player@example.com ',
    topic: 'BOOKING',
    subject: ' Hỏi về đặt sân ',
    message: ' Nhờ hỗ trợ kiểm tra đơn đặt sân. ',
  };
  const beforeInvalidSupport = requests.length;
  await assert.rejects(() => platform.support({ ...support, fullName: '  ' }));
  await assert.rejects(() => platform.support({ ...support, email: 'bad' }));
  await assert.rejects(() => platform.support({ ...support, topic: 'OTHER' }));
  await assert.rejects(() => platform.support({ ...support, subject: '    ' }));
  await assert.rejects(() => platform.support({ ...support, message: 'short' }));
  assert.equal(requests.length, beforeInvalidSupport);
  const submitted = await platform.support(support);
  assert.equal(submitted.email, 'player@example.com');
  assert.ok(requests.at(-1).url.endsWith('/auth-service/api/v1/support/requests'));
  assert.equal(JSON.parse(requests.at(-1).body).fullName, 'Người chơi');
  assert.throws(() => platform.suspend('v', '  short  '));
  await platform.suspend('v', '  Cơ sở không đáp ứng tiêu chuẩn  ');
  assert.ok(requests.at(-1).url.endsWith('/admin/venues/v/suspension'));
  assert.equal(JSON.parse(requests.at(-1).body).reason, 'Cơ sở không đáp ứng tiêu chuẩn');
  await platformRepo.reinstate('v');
  assert.equal(requests.at(-1).method, 'DELETE');
  response = {
    data: {
      result: [{ reviewId: 'r', status: 'PUBLISHED' }],
      meta: { page: 1, pages: 2, total: 21 },
    },
  };
  const reviewPage = await platformRepo.reviews({
    page: 1,
    size: 20,
    status: 'PUBLISHED',
    venueId: 'v',
  });
  assert.equal(reviewPage.result[0].reviewId, 'r');
  assert.equal(reviewPage.meta.total, 21);
  await platformRepo.moderateReview('r', 'HIDDEN');
  assert.equal(requests.at(-1).method, 'PATCH');
  assert.deepEqual(JSON.parse(requests.at(-1).body), { status: 'HIDDEN' });
  for (const page of [
    { content: [{ reportId: 'report' }], totalPages: 2 },
    { content: [{ reportId: 'report' }], page: { totalPages: 2 } },
  ]) {
    response = { data: page };
    const queue = await platformRepo.reports(1, 'PENDING');
    assert.equal(queue.pages, 2);
    assert.deepEqual(new URL(requests.at(-1).url).searchParams.getAll('status'), ['PENDING']);
  }
  assert.throws(() => platform.act('report', 'WARNING', '  '));
  await platform.act('report', 'WARNING', '  Vi phạm quy tắc cộng đồng  ');
  assert.ok(requests.at(-1).url.endsWith('/admin/social/reports/report/action'));
  await platformRepo.reviewAppeal('appeal', 'APPROVED');
  assert.deepEqual(JSON.parse(requests.at(-1).body), { decision: 'APPROVED' });
  const chats = new HttpCommunityRepository(http);
  const conversation = {
    conversationId: 'room',
    type: 'BUSINESS',
    subjectType: 'BOOKING',
    subjectId: 'b',
    muted: true,
    awaitingReply: true,
    members: [{ userId: 'owner', role: 'OWNER' }],
    unreadCount: 2,
  };
  response = { data: conversation };
  const room = await chats.businessRoom('player', {
    ownerId: 'owner',
    subjectType: 'BOOKING',
    subjectId: 'b',
  });
  assert.equal(room.subjectId, 'b');
  assert.equal(room.muted, true);
  assert.equal(room.awaitingReply, true);
  assert.equal(room.participants[0].role, 'OWNER');
  assert.deepEqual(JSON.parse(requests.at(-1).body), {
    ownerId: 'owner',
    subjectType: 'BOOKING',
    subjectId: 'b',
  });
  await chats.supportRoom('admin', 'owner a');
  assert.equal(new URL(requests.at(-1).url).searchParams.get('ownerId'), 'owner a');
  response = { data: { content: [conversation] } };
  await chats.getRooms('admin', { page: 2, supportInbox: true });
  assert.ok(requests.at(-1).url.includes('/conversations/support/inbox?'));
  await chats.getRooms('owner', { types: ['BUSINESS', 'SUPPORT'] });
  assert.equal(new URL(requests.at(-1).url).searchParams.get('types'), 'BUSINESS,SUPPORT');
  const message = {
    messageId: 'm',
    conversationId: 'room',
    senderId: 'player',
    content: '',
    sentAt: '2026-10-08T10:00:00Z',
    clientMessageId: 'retry-1',
    type: 'IMAGE',
    status: 'READ',
    attachments: [{ storageKey: 'chat/photo.jpg', type: 'IMAGE' }],
    receipts: [{ userId: 'owner', status: 'READ' }],
  };
  response = { data: message };
  const savedMessage = await chats.sendMessage('player', 'room', '', {
    clientMessageId: 'retry-1',
    attachments: message.attachments,
  });
  assert.equal(savedMessage.attachments[0].storageKey, 'chat/photo.jpg');
  assert.equal(savedMessage.receipts[0].status, 'READ');
  assert.equal(savedMessage.createdAt, message.sentAt);
  assert.equal(JSON.parse(requests.at(-1).body).clientMessageId, 'retry-1');
  assert.equal(JSON.parse(requests.at(-1).body).type, 'IMAGE');
  response = {
    data: { messages: [message], firstUnreadMessageId: 'm', hasOlder: true, hasNewer: true },
  };
  const window = await chats.unreadWindow('room');
  assert.equal(window.firstUnreadMessageId, 'm');
  assert.equal(window.hasNewer, true);
  assert.equal(window.messages[0].attachments.length, 1);
  response = { data: [message] };
  const cursor = await chats.messageCursor('room', { before: 'm' });
  assert.equal(cursor[0].clientMessageId, 'retry-1');
  assert.equal(new URL(requests.at(-1).url).searchParams.get('before'), 'm');
  await chats.muteRoom('room', false);
  assert.equal(new URL(requests.at(-1).url).searchParams.get('muted'), 'false');
  await chats.clearRoom('room');
  assert.equal(requests.at(-1).method, 'DELETE');
  response = { data: {} };
  await new HttpBookingRepository(http).getMyHistory('UPCOMING', 0, 12);
  assert.equal(new URL(requests.at(-1).url).searchParams.get('status'), 'UPCOMING');
  await new HttpBookingRepository(http).getMyHistory('NO_SHOW', 0, 12);
  assert.equal(new URL(requests.at(-1).url).searchParams.get('status'), 'NO_SHOW');
  await chats.selectMatchCandidate('club:a b');
  assert.ok(requests.at(-1).url.endsWith('/matchmaking/candidates/club%3Aa%20b/select'));
  await chats.joinMatchmaking({ selectionMode: 'MANUAL', clubId: 'club' });
  assert.equal(JSON.parse(requests.at(-1).body).clubId, 'club');
  const socialRepo = new HttpSocialRepository(http);
  await socialRepo.scouting('club', { skillLevels: ['BEGINNER', 'PRO'], availableOn: 'MONDAY' });
  assert.deepEqual(new URL(requests.at(-1).url).searchParams.getAll('skillLevels'), [
    'BEGINNER',
    'PRO',
  ]);
  await socialRepo.saveShortlist('club', 'player', '  Phù hợp lịch  ');
  assert.deepEqual(JSON.parse(requests.at(-1).body), { note: 'Phù hợp lịch' });
  await socialRepo.cancelClubInvitation('club', 'invite');
  assert.ok(requests.at(-1).url.endsWith('/clubs/club/invitations/invite/cancel'));
  await socialRepo.setPlayerCallFilled('post', true);
  assert.deepEqual(JSON.parse(requests.at(-1).body), { filled: true });
  await socialRepo.feed(0, { withFriends: true });
  assert.equal(new URL(requests.at(-1).url).searchParams.get('withFriends'), 'true');
  await socialRepo.comment('post', 'Hi', null, [{ userId: 'friend', name: 'Bạn' }]);
  assert.equal(JSON.parse(requests.at(-1).body).mentions[0].userId, 'friend');
  const socialUseCases = new SocialUseCases(socialRepo, {}, {}, {});
  const draft = {
    content: ' Tìm người chơi ',
    visibility: 'PUBLIC',
    sport: 'BADMINTON',
    mentions: [],
    attachments: [],
    playerCall: {
      sport: 'BADMINTON',
      playFormat: null,
      playDate: '2026-10-10',
      startTime: '18:00',
      endTime: '20:00',
      location: ' Sân A ',
      slots: 2,
      skillNote: null,
      clubId: null,
      filled: true,
      clubName: 'read only',
    },
  };
  assert.throws(() =>
    socialUseCases.savePost(null, {
      ...draft,
      playerCall: { ...draft.playerCall, playDate: '2026-02-31' },
    }),
  );
  assert.throws(() =>
    socialUseCases.savePost(null, {
      ...draft,
      playerCall: { ...draft.playerCall, startTime: '25:00' },
    }),
  );
  assert.throws(() =>
    socialUseCases.savePost(null, { ...draft, playerCall: { ...draft.playerCall, slots: 1.5 } }),
  );
  await socialUseCases.savePost(null, draft);
  const callPayload = JSON.parse(requests.at(-1).body);
  assert.equal(callPayload.playerCall.location, 'Sân A');
  assert.equal('filled' in callPayload.playerCall, false);
  assert.equal('clubName' in callPayload.playerCall, false);
  await http.get('/venues', {
    ids: ['a', 'b'],
    page: 0,
    keyword: '',
    active: false,
    radiusKm: 10,
  });
  const query = new URL(requests.at(-1).url).searchParams;
  assert.deepEqual(query.getAll('ids'), ['a', 'b']);
  assert.equal(query.get('page'), '0');
  assert.equal(query.get('active'), 'false');
  assert.equal(query.has('keyword'), false);
  response = { status: 'NOT_IN_QUEUE' };
  assert.deepEqual(await http.get('/ai'), response);
  response = { data: { paymentId: 'p', status: 'PENDING' } };
  const client = new HttpClientFeatureRepository(http);
  const booking = {
    bookingId: 'b',
    bookingCode: 'B',
    status: 'PENDING_PAYMENT',
    depositAmount: 100000,
    holdExpiresAt: new Date(Date.now() + 60000).toISOString(),
  };
  await client.createDeposit(booking, 'booking-deposit:b');
  let r = requests.at(-1);
  assert.equal(r.headers['Idempotency-Key'], 'booking-deposit:b');
  assert.equal(JSON.parse(r.body).amount, 100000);
  assert.equal(JSON.parse(r.body).purpose, 'BOOKING_DEPOSIT');
  await client.review('b', 5, 'Good');
  assert.ok(requests.at(-1).url.endsWith('/venue-service/api/v1/player/reviews'));
  await new HttpBookingRepository(http).getAdminHistory({
    page: 0,
    size: 20,
    status: 'CONFIRMED',
  });
  assert.ok(requests.at(-1).url.includes('/admin/bookings?'));
  const social = new HttpSocialRepository(http);
  for (const payload of [
    { content: [], totalPages: 3, totalElements: 42, number: 1 },
    { content: [], page: { totalPages: 3, totalElements: 42, number: 1 } },
  ]) {
    response = { data: payload };
    assert.deepEqual(await social.feed(1, {}), {
      items: [],
      page: 1,
      pages: 3,
      total: 42,
    });
    const page = await new HttpOwnerRepository(http).getTournaments(1, {});
    assert.equal(page.totalPages, 3);
    assert.equal(page.total, 42);
  }
  await social.selectVenue('s', 'v', 'c');
  assert.deepEqual(JSON.parse(requests.at(-1).body), {
    venueId: 'v',
    venueCourtId: 'c',
  });
  await social.matchResult('s', 2, 1);
  assert.deepEqual(JSON.parse(requests.at(-1).body), {
    myScore: 2,
    opponentScore: 1,
  });
  const cases = new ClientFeatureUseCases(client, {}, {}, {});
  const count = requests.length;
  await assert.rejects(() => cases.checkout({ ...booking, depositAmount: 0 }, 'x'));
  await assert.rejects(() => cases.checkout({ ...booking, status: 'EXPIRED' }, 'x'));
  await assert.rejects(() =>
    cases.checkout({ ...booking, holdExpiresAt: new Date(0).toISOString() }, 'x'),
  );
  assert.equal(requests.length, count);
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const pem = publicKey.export({ type: 'spki', format: 'pem' });
  const input = {
    bankBin: '970436',
    accountNumber: '123456789',
    accountName: 'TEST NGUYỄN 🐐',
  };
  const originalEncoder = global.TextEncoder;
  let encrypted;
  try {
    global.TextEncoder = undefined;
    encrypted = await new BankPayloadCipher().encrypt(input, pem);
  } finally {
    global.TextEncoder = originalEncoder;
  }
  // JSEncrypt decodes PKCS#1 v1.5, matching the web encryptor/backend.
  const JSEncrypt = require('jsencrypt');
  const rsa = new JSEncrypt();
  rsa.setPrivateKey(privateKey.export({ type: 'pkcs8', format: 'pem' }));
  const rawKey = Buffer.from(rsa.decrypt(encrypted.encryptedKey), 'base64');
  const key = await crypto.webcrypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
  const plain = await crypto.webcrypto.subtle.decrypt(
    { name: 'AES-GCM', iv: Buffer.from(encrypted.iv, 'base64') },
    key,
    Buffer.from(encrypted.encryptedData, 'base64'),
  );
  assert.deepEqual(JSON.parse(Buffer.from(plain).toString()), input);
  const tampered = Buffer.from(encrypted.encryptedData, 'base64');
  tampered[0] ^= 1;
  await assert.rejects(() =>
    crypto.webcrypto.subtle.decrypt(
      { name: 'AES-GCM', iv: Buffer.from(encrypted.iv, 'base64') },
      key,
      tampered,
    ),
  );
  // Reconnect, fragmented frames and disposal are exercised with a STOMP peer.
  const sockets = [];
  global.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    sent = [];
    constructor() {
      sockets.push(this);
    }
    send(value) {
      this.sent.push(value);
    }
    close() {
      this.readyState = 3;
      this.onclose?.();
    }
  };
  response = { data: {} };
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  const { StompChatStream } = require('../src/infrastructure/websocket/stomp-chat-stream.ts');
  const chat = new StompChatStream(http);
  const events = [];
  const stop = chat.watch('u', 'room', (e) => events.push(e));
  await flush();
  let socket = sockets.at(-1);
  socket.onopen();
  socket.onmessage({ data: 'CONNECTED\n\n\0' });
  assert.ok(socket.sent.some((f) => f.includes('/topic/conversations/room')));
  chat.typing('room', 'u', true);
  assert.ok(socket.sent.at(-1).includes('/app/social/chat.typing'));
  socket.onmessage({
    data: 'MESSAGE\ndestination:/topic/conversations/room/typing\n\n{"userId":"peer",',
  });
  assert.equal(events.filter((e) => e.typing).length, 0);
  socket.onmessage({
    data: '"typing":true}\0MESSAGE\ndestination:/topic/presence\n\n{"userId":"peer","online":true}\0',
  });
  assert.equal(events.filter((e) => e.typing).length, 1);
  assert.equal(events.filter((e) => e.presence).length, 1);
  stop();
  const stopNext = chat.watch('u', 'other', () => {});
  await flush();
  socket = sockets.at(-1);
  stop();
  assert.equal(socket.readyState, 1);
  stopNext();
  const {
    StompNotificationStream,
  } = require('../src/infrastructure/websocket/stomp-notification-stream.ts');
  const notifications = new StompNotificationStream(http);
  const received = [];
  notifications.subscribe((e) => received.push(e));
  notifications.connect('u', false);
  await flush();
  socket = sockets.at(-1);
  socket.onopen();
  socket.onmessage({ data: 'CONNECTED\n\n\0' });
  assert.ok(socket.sent.some((f) => f.includes('/topic/user/notifications/u')));
  socket.onmessage({
    data: '\nMESSAGE\ndestination:/topic/user/notifications/u\n\n{"notificationId":"one"}\0MESSAGE\ndestination:/topic/user/notifications/u\n\n{"notificationId":"two"}\0',
  });
  assert.deepEqual(
    received.map((n) => n.notificationId),
    ['one', 'two'],
  );
  notifications.disconnect();
  console.log(
    'Contract checks passed: 2026-10-16 sync (stats, finance, broadcasts, AI knowledge/assistant, recommendations/privacy, permissions/roles, pagination, reports, clubs/tags, withdrawals) plus support, moderation, chat, bookings, matchmaking, payment idempotency, RSA/AES-GCM and STOMP.',
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
