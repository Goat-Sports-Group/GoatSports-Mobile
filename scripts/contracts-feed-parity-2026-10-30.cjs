const assert = require('node:assert/strict');

module.exports = async ({ http, requests, respond }) => {
  const {
    HttpSocialRepository,
  } = require('../src/infrastructure/repositories/social-repository.ts');
  const { SocialUseCases } = require('../src/application/use-cases/social-use-cases.ts');
  const { socialPostSource } = require('../src/application/social-post.ts');
  const repository = new HttpSocialRepository(http);
  const useCases = new SocialUseCases(repository, {}, {}, {});
  const highlight = {
    kind: 'MATCH',
    refId: 'match-1',
    title: 'Sắp ra sân tennis',
    headline: 'Tennis · Đánh đơn',
    subtitle: 'Thứ Bảy, 24/10/2026 · 18:00–20:00 · Sân Quần vợt Thi Sách',
    result: 'Sắp ra sân',
    sides: [
      { name: 'Người chơi A', score: null, winner: false },
      { name: 'Người chơi B', score: null, winner: false },
    ],
    stats: [{ label: 'Độ phù hợp', value: '97%' }],
    tagged: ['p2'],
    clubId: null,
    clubName: null,
  };
  const post = {
    postId: 'match-post',
    authorId: 'p1',
    visibility: 'PUBLIC',
    content: '',
    highlight,
  };
  respond({ data: { content: [post], number: 0, totalPages: 1, totalElements: 1 } });
  const feed = await repository.feed(0, { sport: 'TENNIS' });
  assert.deepEqual(feed.items[0].highlight, highlight);
  respond({ data: post });
  assert.deepEqual((await repository.post(post.postId)).highlight, highlight);
  assert.equal(socialPostSource(post), post);
  assert.equal(
    socialPostSource({ ...post, postId: 'share-1', sharedPostId: post.postId, sharedPost: post }),
    post,
  );
  assert.equal(socialPostSource({ ...post, sharedPostId: 'gone', sharedPost: null }), null);
  assert.equal(socialPostSource({ ...post, sharedPostUnavailable: true }), null);
  assert.equal(socialPostSource({ ...post, visibility: 'FRIENDS' }).visibility, 'FRIENDS');
  const draft = { content: '', visibility: 'PUBLIC', sport: null, mentions: [], attachments: [] };
  assert.throws(() => useCases.savePost(null, draft), /nội dung/);
  assert.throws(() => useCases.savePost(null, draft, true), /nội dung/);
  assert.throws(() => useCases.savePost(null, { ...draft, content: 'x'.repeat(5001) }), /5000/);
  const attachment = { storageKey: 'social-posts/photo.png', type: 'IMAGE', displayOrder: 0 };
  assert.throws(
    () => useCases.savePost(null, { ...draft, attachments: Array(11).fill(attachment) }),
    /10/,
  );
  await useCases.savePost(null, { ...draft, attachments: [attachment] });
  assert.equal(JSON.parse(requests.at(-1).body).content, null);
  assert.equal(JSON.parse(requests.at(-1).body).attachments[0].storageKey, attachment.storageKey);
  const call = {
    sport: 'TENNIS',
    playDate: '2026-11-01',
    startTime: '18:00',
    endTime: '20:00',
    playFormat: 'SINGLES',
    location: 'Sân kiểm thử',
    slots: 2,
    skillNote: null,
    clubId: null,
    venue: null,
  };
  await useCases.savePost(null, { ...draft, playerCall: call });
  assert.equal(JSON.parse(requests.at(-1).body).content, null);
  assert.deepEqual(JSON.parse(requests.at(-1).body).playerCall, call);
  assert.throws(
    () => useCases.savePost(null, { ...draft, playerCall: { ...call, slots: 31 } }),
    /số người/,
  );
  await useCases.savePost('share-1', draft, true);
  assert.equal(requests.at(-1).method, 'PUT');
  assert.equal(JSON.parse(requests.at(-1).body).content, null);
  assert.throws(() => useCases.comment('post', 'x'.repeat(1001), null), /1000/);
  console.log(
    'Feed parity: full match schedule/stats, shared source visibility, media/call-only publishing and composer limits passed.',
  );
};
