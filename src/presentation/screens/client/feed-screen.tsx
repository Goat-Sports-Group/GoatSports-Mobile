import { useCallback, useEffect, useRef, useState } from 'react';
import { Share, Pressable, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import type { SocialPost, SocialComment, PostDraft } from '@/application';
import { getErrorMessage, playerReturnPath, socialPostSource } from '@/application';
import { FeedPostCard, FeedPostBody } from '../../components/feed-post-card';
import { useFeedAuthors } from '../../components/use-feed-authors';
import { PostMedia } from '../../components/post-media';
import { PeopleTags } from '../../components/people-tags';
import { PlayerCallFields } from '../../components/player-call-fields';
import { sportFormats } from '@/application/sport-formats';
import { FeedTags, HashtagSuggestions } from '../../components/feed-tags';
import {
  Card,
  Avatar,
  EmptyState,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  LoadingState,
} from '../../components/ui';
import { ModalPanel } from '../../components/modal-panel';
import {
  Copy,
  useFeatureStyles,
  sportOptions,
  Title,
  useAction,
  today,
} from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ConfirmAction, RemoteState, useRemote } from '../../components/remote-data';
import { formatDate, formatTime, relativeTime } from '../../utils/formatters';
import {
  CommunityAction,
  CommunityActions,
  CommunityNavigation,
  CommunityTabs,
} from '../../components/community-navigation';
function orderedComments(items: SocialComment[]) {
  const result: SocialComment[] = [];
  const visited = new Set<string>();
  const ids = new Set(items.map((c) => c.commentId));
  const visit = (c: SocialComment) => {
    if (visited.has(c.commentId)) return;
    visited.add(c.commentId);
    result.push(c);
    items.filter((child) => child.parentCommentId === c.commentId).forEach(visit);
  };
  items.filter((c) => !c.parentCommentId || !ids.has(c.parentCommentId)).forEach(visit);
  items.forEach(visit);
  return result;
}
export function FeedScreen({ onBack }: { onBack: () => void }) {
  const featureStyles = useFeatureStyles();

  const { community, social, clientFeatures, venues, externalVenues } = useApplication();
  const { user } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{
    post?: string;
    author?: string;
    tag?: string;
    compose?: string;
    venue?: string;
    sportType?: string;
    format?: string;
  }>();
  const author = typeof params.author === 'string' ? params.author : '';
  const login = () =>
    router.push({
      pathname: '/login',
      params: {
        redirect: playerReturnPath('/player/feed', {
          ...params,
          post: post?.postId ?? params.post,
        }),
      },
    });
  const requireSession = () => {
    if (user) return true;
    login();
    return false;
  };
  const authorStats = useRemote(
    useCallback(
      () => (author ? social.workspace.authorStats(author) : Promise.resolve(null)),
      [author, social],
    ),
  );
  const profiles = useRemote(
    useCallback(
      () => (user ? clientFeatures.getSportProfiles() : Promise.resolve([])),
      [clientFeatures, user],
    ),
  );
  const connections = useRemote(
    useCallback(async () => {
      if (!user) return null;
      const [friends, received, sent, blocks] = await Promise.all([
        community.getFriends(user.userId),
        community.getReceivedRequests(user.userId),
        community.getSentRequests(user.userId),
        social.workspace.getBlocks(user.userId),
      ]);
      return { friends, received, sent, blocks };
    }, [community, social, user]),
  );
  const myCalls = useRemote(
    useCallback(
      async () =>
        user ? social.workspace.feed(0, { authorId: user.userId, playerCallsOnly: true }) : null,
      [social, user],
    ),
  );
  const { busy, run } = useAction();
  const [items, setItems] = useState<SocialPost[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [tab, setTab] = useState('all');
  const [sport, setSport] = useState('');
  const [tagDraft, setTagDraft] = useState(params.tag || '');
  const [tag, setTag] = useState(params.tag || '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [feedToolsOpen, setFeedToolsOpen] = useState(false);
  const [callsOpen, setCallsOpen] = useState(false);
  const [menuPost, setMenuPost] = useState<SocialPost | null>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const feedVersion = useRef(0);
  const retryFeed = useRef({ target: 0, append: false });
  const [composer, setComposer] = useState(false);
  const [content, setContent] = useState('');
  const [editing, setEditing] = useState<SocialPost | null>(null);
  const [attachments, setAttachments] = useState<PostDraft['attachments']>([]);
  const [visibility, setVisibility] = useState<PostDraft['visibility']>('PUBLIC');
  const [postSport, setPostSport] = useState('');
  const [mentions, setMentions] = useState<PostDraft['mentions']>([]);
  const [commentMentions, setCommentMentions] = useState<PostDraft['mentions']>([]);
  const [playerCall, setPlayerCall] = useState<PostDraft['playerCall']>(null);
  useEffect(() => {
    if (!user || params.compose !== 'find-players') return;
    let active = true;
    const sport =
      sportOptions.find((item) => item.value === params.sportType)?.value ?? 'BADMINTON';
    setComposer(true);
    setEditing(null);
    setPlayerCall({
      sport,
      playFormat: sportFormats[sport].some((f) => f.value === params.format)
        ? params.format!
        : null,
      playDate: today(),
      startTime: '18:00',
      endTime: '20:00',
      location: '',
      slots: 1,
      skillNote: null,
      clubId: null,
      venue: null,
    });
    const [kind, id] = (params.venue ?? '').split(':');
    if (!id || !['external', 'partner'].includes(kind)) return;
    void run(async () => {
      // Resolve the ID through the API; names and coordinates from links are not trusted.
      const record =
        kind === 'external' ? await externalVenues.workspace.get(id) : await venues.getById(id);
      if (!active || record.latitude == null || record.longitude == null) return;
      const venue = {
        kind: kind === 'external' ? ('EXTERNAL' as const) : ('PARTNER' as const),
        venueId: id,
        name: record.name,
        latitude: record.latitude,
        longitude: record.longitude,
      };
      setPlayerCall((current) =>
        current ? { ...current, venue, location: current.location || venue.name } : current,
      );
    });
    return () => {
      active = false;
    };
  }, [
    params.compose,
    params.venue,
    params.sportType,
    params.format,
    externalVenues,
    venues,
    run,
    user,
  ]);
  const [post, setPost] = useState<SocialPost | null>(null);
  const [comments, setComments] = useState<SocialComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState('');
  const commentsVersion = useRef(0);
  const retryComments = useRef({ target: 0, append: false });
  const [commentPage, setCommentPage] = useState(0);
  const [commentPages, setCommentPages] = useState(0);
  const [reply, setReply] = useState<SocialComment | null>(null);
  const [comment, setComment] = useState('');
  const [commentEditing, setCommentEditing] = useState<SocialComment | null>(null);
  const [share, setShare] = useState<SocialPost | null>(null);
  const [caption, setCaption] = useState('');
  const [shareVisibility, setShareVisibility] = useState<PostDraft['visibility']>('PUBLIC');
  const [report, setReport] = useState<{
    type: 'POST' | 'COMMENT';
    id: string;
  } | null>(null);
  const [reason, setReason] = useState('');
  const allPosts = [
    ...items,
    ...(post ? [post] : []),
    ...(menuPost ? [menuPost] : []),
    ...(share ? [share] : []),
    ...(myCalls.data?.items ?? []),
  ];
  const people = useFeedAuthors([
    ...(user ? [user.userId] : []),
    author,
    ...allPosts
      .flatMap((p) => [p, ...(p.sharedPost ? [p.sharedPost] : [])])
      .flatMap((p) => [
        p.authorId,
        ...(p.highlight?.tagged ?? []),
        ...(p.mentions?.map((m) => m.userId) ?? []),
      ]),
    ...comments.map((c) => c.authorId),
  ]);
  useEffect(() => {
    setTag(params.tag || '');
    setTagDraft(params.tag || '');
  }, [params.tag]);
  const profileSports =
    sport === 'mine' ? (profiles.data?.map((p) => p.sportType).join(',') ?? '') : '';
  const waitingForSports = sport === 'mine' && profiles.loading;
  const sportsError = sport === 'mine' && !!profiles.error;
  const load = useCallback(
    async (target = 0, append = false) => {
      if (!user && append) return;
      const request = ++feedVersion.current;
      retryFeed.current = { target, append };
      setFeedLoading(true);
      setFeedError('');
      try {
        if (user && sport === 'mine' && !profileSports) {
          setItems([]);
          setPage(0);
          setPages(0);
          return;
        }
        const r = await social.workspace.feed(
          target,
          {
            followingOnly: !!user && !author && tab === 'friends',
            withFriends: !!user && !author && tab === 'friends',
            playerCallsOnly: !!user && !author && tab === 'calls',
            sport: sport && sport !== 'mine' ? sport : undefined,
            sports: profileSports || undefined,
            tag: tag || undefined,
            authorId: author || undefined,
          },
          !!user && !author && tab === 'saved',
          user ? 20 : 10,
        );
        if (request !== feedVersion.current) return;
        setItems((v) =>
          append
            ? [...v, ...r.items.filter((i) => !v.some((p) => p.postId === i.postId))]
            : r.items,
        );
        setPage(r.page);
        setPages(r.pages);
      } catch (error) {
        if (request === feedVersion.current) setFeedError(getErrorMessage(error));
      } finally {
        if (request === feedVersion.current) setFeedLoading(false);
      }
    },
    [social, sport, tab, tag, author, profileSports, user],
  );
  useEffect(() => {
    setItems([]);
    setPage(0);
    setPages(0);
    if (waitingForSports || sportsError) {
      setFeedLoading(false);
      return;
    }
    void load();
    const tracker = feedVersion;
    return () => {
      tracker.current++;
    };
  }, [load, waitingForSports, sportsError]);
  const update = (p: SocialPost) => {
    const replace = (item: SocialPost) =>
      item.postId === p.postId
        ? p
        : item.sharedPost?.postId === p.postId
          ? { ...item, sharedPost: p }
          : item;
    setItems((v) => v.map(replace));
    setPost((v) => (v ? replace(v) : v));
    setMenuPost((v) => (v ? replace(v) : v));
  };
  const loadComments = useCallback(
    async (p: SocialPost, target = 0, append = false) => {
      const request = ++commentsVersion.current;
      retryComments.current = { target, append };
      setCommentsLoading(true);
      setCommentsError('');
      try {
        const r = await social.workspace.comments(p.postId, target);
        if (request !== commentsVersion.current) return;
        setComments((v) =>
          append
            ? [...v, ...r.items.filter((c) => !v.some((old) => old.commentId === c.commentId))]
            : r.items,
        );
        setCommentPage(r.page);
        setCommentPages(r.pages);
      } catch (error) {
        if (request === commentsVersion.current) setCommentsError(getErrorMessage(error));
      } finally {
        if (request === commentsVersion.current) setCommentsLoading(false);
      }
    },
    [social],
  );
  const open = useCallback(
    (p: SocialPost) => {
      setPost(p);
      setComments([]);
      setReply(null);
      setComment('');
      setCommentEditing(null);
      setCommentMentions([]);
      setCommentPage(0);
      setCommentPages(0);
      void loadComments(p);
    },
    [loadComments],
  );
  useEffect(() => {
    if (!params.post) return;
    let active = true;
    void run(async () => {
      const selected = await social.workspace.post(params.post!);
      if (active) {
        open(selected);
      }
    });
    return () => {
      active = false;
    };
  }, [params.post, social, run, open]);
  const pickTag = (value: string) => {
    setPost(null);
    commentsVersion.current++;
    setTag(value);
    setTagDraft(value);
    router.setParams({ tag: value, post: '' });
  };
  const showAuthor = (id: string) => {
    setPost(null);
    commentsVersion.current++;
    router.setParams({ author: id, post: '' });
  };
  const startComposer = (call = false) => {
    setEditing(null);
    setContent('');
    setAttachments([]);
    setVisibility('PUBLIC');
    setPostSport(call ? (sportOptions.find((s) => s.value === sport)?.value ?? 'BADMINTON') : '');
    setMentions([]);
    setPlayerCall(
      call
        ? {
            sport: sportOptions.find((s) => s.value === sport)?.value ?? 'BADMINTON',
            playFormat: null,
            playDate: today(),
            startTime: '18:00',
            endTime: '20:00',
            location: '',
            slots: 1,
            skillNote: null,
            clubId: null,
            venue: null,
          }
        : null,
    );
    setComposer(true);
  };
  const editPost = (p: SocialPost) => {
    setEditing(p);
    setContent(p.content ?? '');
    setAttachments(
      (p.attachments ?? []).map((a) => ({ ...a, type: a.type as 'IMAGE' | 'VIDEO' | 'FILE' })),
    );
    setVisibility(p.visibility as PostDraft['visibility']);
    setPostSport(p.sport ?? '');
    setMentions(p.mentions ?? []);
    setPlayerCall(p.playerCall ?? null);
    setMenuPost(null);
    setPost(null);
    setComposer(true);
  };
  const friendAction = (p: SocialPost) => {
    const c = connections.data;
    if (
      !user ||
      !c ||
      p.authorId === user.userId ||
      c.blocks.some((b) => b.blockedUserId === p.authorId) ||
      c.friends.some((f) => f.requesterId === p.authorId || f.addresseeId === p.authorId) ||
      c.sent.some((f) => f.addresseeId === p.authorId)
    )
      return undefined;
    const received = c.received.find((f) => f.requesterId === p.authorId);
    return {
      label: received ? 'Chấp nhận kết bạn' : 'Kết bạn',
      onPress: () =>
        void run(
          async () => {
            if (received)
              await community.respondFriendRequest(user.userId, received.friendshipId, true);
            else await community.sendFriendRequest(user.userId, p.authorId);
            await connections.reload();
          },
          received ? 'Đã chấp nhận kết bạn.' : 'Đã gửi lời mời kết bạn.',
        ),
    };
  };
  const card = (p: SocialPost) => (
    <FeedPostCard
      key={p.postId}
      post={p}
      people={people}
      own={p.authorId === user?.userId}
      busy={busy}
      onAuthor={showAuthor}
      onOpen={open}
      onTag={pickTag}
      onMenu={(p) => {
        if (requireSession()) setMenuPost(p);
      }}
      onLike={(p) => {
        if (requireSession()) void run(async () => update(await community.toggleLike(p)));
      }}
      onSave={(p) =>
        void run(async () => {
          if (!requireSession()) return;
          const saved = await social.workspace.bookmark(p.postId, !p.savedByCurrentUser);
          update(saved);
          if (!author && tab === 'saved' && !saved.savedByCurrentUser)
            setItems((v) => v.filter((p) => p.postId !== saved.postId));
        })
      }
      onShare={(p) => {
        if (!requireSession()) return;
        setShare(p);
        setCaption('');
        setShareVisibility('PUBLIC');
      }}
      onMessage={(p) =>
        void run(async () => {
          if (!requireSession() || !user) return;
          const room = await community.createDirectRoom(user.userId, p.authorId);
          setPost(null);
          router.push({ pathname: '/player/chat/[id]', params: { id: room.roomId } });
        })
      }
      onToggleFilled={(p) =>
        void run(async () => {
          update(await social.workspace.setPlayerCallFilled(p.postId, !p.playerCall?.filled));
          await myCalls.reload();
        })
      }
      friendAction={friendAction(p)}
    />
  );
  return (
    <Screen contentStyle={{ gap: 12, paddingBottom: 104 }}>
      <PageHeader
        title="Bảng tin"
        onBack={onBack}
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tải lại bảng tin"
            disabled={feedLoading}
            onPress={() => void load()}
            style={{
              padding: 10,
              minWidth: 44,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={featureStyles.title}>↻</Text>
          </Pressable>
        }
      />
      <CommunityNavigation active="feed" />
      <CommunityTabs
        value={tab}
        onChange={(value) => {
          setTab(value);
          router.setParams({ author: '', post: '' });
        }}
        options={[
          { value: 'all', label: 'Khám phá' },
          ...(user
            ? [
                { value: 'friends', label: 'Bạn bè' },
                { value: 'calls', label: 'Tìm người chơi' },
              ]
            : []),
        ]}
      />
      {user ? (
        <Card style={featureStyles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar
              name={user?.fullName || user?.username || 'GOAT'}
              uri={people[user?.userId ?? '']?.avatar}
              size={38}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Viết bài"
              onPress={() => startComposer()}
              style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}
            >
              <Text style={featureStyles.muted}>Bạn vừa chơi trận nào?</Text>
            </Pressable>
          </View>
          <CommunityActions>
            <CommunityAction
              label="Tìm người chơi"
              icon="users"
              onPress={() => startComposer(true)}
            />
            <CommunityAction label="Viết bài" icon="edit" primary onPress={() => startComposer()} />
          </CommunityActions>
        </Card>
      ) : (
        <Card>
          <Copy>
            Bạn vẫn xem và tìm được bài công khai. Đăng nhập để tương tác và xem thêm bài viết.
          </Copy>
          <PrimaryButton label="Đăng nhập để tham gia cộng đồng" onPress={login} />
        </Card>
      )}
      <CommunityActions>
        <CommunityAction
          label={sport || tag ? 'Bộ lọc đang bật' : 'Bộ lọc'}
          icon="filter"
          onPress={() => setFiltersOpen(true)}
        />
        {user ? (
          <CommunityAction
            label="Cá nhân & đã lưu"
            icon="more"
            onPress={() => setFeedToolsOpen(true)}
          />
        ) : null}
      </CommunityActions>
      <ModalPanel
        visible={feedToolsOpen}
        title="Bảng tin của bạn"
        onClose={() => setFeedToolsOpen(false)}
      >
        <PrimaryButton
          label="Bài viết của tôi"
          variant="secondary"
          onPress={() => {
            setFeedToolsOpen(false);
            if (user) showAuthor(user.userId);
          }}
        />
        <PrimaryButton
          label="Bài viết đã lưu"
          variant="secondary"
          onPress={() => {
            setFeedToolsOpen(false);
            setTab('saved');
            router.setParams({ author: '', post: '' });
          }}
        />
        <PrimaryButton
          label="Kèo của tôi"
          variant="secondary"
          onPress={() => {
            setFeedToolsOpen(false);
            setCallsOpen(true);
            void myCalls.reload();
          }}
        />
        <PrimaryButton
          label="Trạng thái nội dung của tôi"
          variant="secondary"
          onPress={() => {
            setFeedToolsOpen(false);
            router.push('/player/content-moderation');
          }}
        />
      </ModalPanel>
      {tab === 'saved' ? (
        <CommunityActions>
          <Title>Bài viết đã lưu</Title>
          <CommunityAction label="Về bảng tin" icon="back" onPress={() => setTab('all')} />
        </CommunityActions>
      ) : null}
      {author ? (
        <Card style={featureStyles.card}>
          <Title>
            {author === user?.userId
              ? 'Bài viết của tôi'
              : `Bài viết của ${people[author]?.name ?? 'người chơi'}`}
          </Title>
          <Copy>{authorStats.data?.postCount ?? '…'} bài viết</Copy>
          <PrimaryButton
            label="Xem toàn bộ bảng tin"
            variant="ghost"
            onPress={() => router.setParams({ author: '', post: '' })}
          />
        </Card>
      ) : null}
      {tag ? (
        <PrimaryButton
          label={`#${tag} · Xóa lọc chủ đề`}
          variant="secondary"
          onPress={() => pickTag('')}
        />
      ) : null}
      {sport === 'mine' ? (
        <RemoteState remote={profiles}>
          {!profiles.data?.length ? (
            <Card>
              <Copy>Thêm môn bạn chơi để xem bài viết và kèo phù hợp.</Copy>
              <PrimaryButton
                label="Thêm môn thể thao"
                variant="secondary"
                onPress={() => router.push('/player/sports')}
              />
            </Card>
          ) : null}
        </RemoteState>
      ) : null}
      {items.map(card)}
      {feedLoading ? (
        <LoadingState label="Đang tải bảng tin…" />
      ) : feedError ? (
        <Card>
          <EmptyState title="Không tải được bảng tin" description={feedError} />
          <PrimaryButton
            label="Thử lại bảng tin"
            onPress={() => void load(retryFeed.current.target, retryFeed.current.append)}
          />
        </Card>
      ) : !items.length && !(sport === 'mine' && !profiles.data?.length) ? (
        <EmptyState
          title={
            tab === 'saved' && !author ? 'Chưa có bài viết đã lưu' : 'Chưa có bài viết phù hợp'
          }
        />
      ) : null}
      {user && !feedLoading && !feedError && page + 1 < pages ? (
        <PrimaryButton
          label="Xem thêm bài"
          variant="secondary"
          onPress={() => void load(page + 1, true)}
        />
      ) : null}
      <ModalPanel
        visible={filtersOpen}
        title="Bộ lọc bảng tin"
        onClose={() => setFiltersOpen(false)}
      >
        <Title>Môn thể thao</Title>
        <CommunityTabs
          value={sport}
          onChange={setSport}
          options={[
            { value: '', label: 'Tất cả môn' },
            ...(user ? [{ value: 'mine', label: 'Môn của tôi' }] : []),
            ...sportOptions,
          ]}
        />
        <FeedTags
          sport={sport === 'mine' ? '' : sport}
          sports={sport === 'mine' ? profiles.data?.map((p) => p.sportType) : undefined}
          onPick={(value) => {
            pickTag(value);
            setFiltersOpen(false);
          }}
        />
        <FormField label="Lọc theo hashtag" value={tagDraft} onChangeText={setTagDraft} />
        <PrimaryButton
          label="Áp dụng bộ lọc"
          onPress={() => {
            pickTag(tagDraft.trim().replace(/^#/, ''));
            setFiltersOpen(false);
          }}
        />
        <PrimaryButton
          label="Xóa tất cả bộ lọc"
          variant="ghost"
          onPress={() => {
            pickTag('');
            setSport('');
            setFiltersOpen(false);
          }}
        />
      </ModalPanel>
      <ModalPanel visible={callsOpen} title="Kèo của tôi" onClose={() => setCallsOpen(false)}>
        <RemoteState remote={myCalls}>
          {myCalls.data?.items.length ? (
            myCalls.data.items.map((p) => (
              <Card key={p.postId}>
                <Title>{p.playerCall?.location}</Title>
                <Copy>
                  {formatDate(p.playerCall?.playDate)} · {formatTime(p.playerCall?.startTime)}–
                  {formatTime(p.playerCall?.endTime)} · Cần {p.playerCall?.slots} người
                </Copy>
                <PrimaryButton
                  label="Xem kèo"
                  variant="secondary"
                  onPress={() => {
                    setCallsOpen(false);
                    open(p);
                  }}
                />
              </Card>
            ))
          ) : (
            <Copy>Bạn không có kèo nào đang tìm người.</Copy>
          )}
        </RemoteState>
        <PrimaryButton
          label="Tạo kèo"
          onPress={() => {
            setCallsOpen(false);
            startComposer(true);
          }}
        />
        <PrimaryButton
          label="Xem tất cả bài và kèo của tôi"
          variant="ghost"
          onPress={() => {
            setCallsOpen(false);
            if (user) showAuthor(user.userId);
          }}
        />
      </ModalPanel>
      <ModalPanel visible={!!menuPost} title="Tác vụ bài viết" onClose={() => setMenuPost(null)}>
        {menuPost ? (
          <>
            <PrimaryButton
              label="Chia sẻ liên kết"
              variant="secondary"
              onPress={() =>
                void run(async () => {
                  await Share.share({
                    message: Linking.createURL('/player/feed', {
                      queryParams: { post: menuPost.postId },
                    }),
                  });
                })
              }
            />
            {menuPost.authorId === user?.userId ? (
              <>
                <PrimaryButton
                  label={
                    menuPost.sharedPostId || menuPost.sharedPost
                      ? 'Sửa lời dẫn'
                      : 'Chỉnh sửa bài viết'
                  }
                  variant="secondary"
                  onPress={() => editPost(menuPost)}
                />
                <ConfirmAction
                  label="Xóa bài viết"
                  danger
                  disabled={busy}
                  description="Xóa bài viết này? Bình luận và lượt thích cũng sẽ mất."
                  action={async () => {
                    await social.workspace.deletePost(menuPost.postId);
                    setItems((v) => v.filter((p) => p.postId !== menuPost.postId));
                    if (post?.postId === menuPost.postId) setPost(null);
                    setMenuPost(null);
                    await myCalls.reload();
                  }}
                />
              </>
            ) : (
              <>
                <PrimaryButton
                  label="Báo cáo bài viết"
                  variant="secondary"
                  onPress={() => {
                    setReport({ type: 'POST', id: menuPost.postId });
                    setReason('');
                    setMenuPost(null);
                    setPost(null);
                  }}
                />
                <ConfirmAction
                  label="Chặn người chơi"
                  danger
                  disabled={busy}
                  description="Hai bạn sẽ không thấy bài và không nhắn tin được cho nhau."
                  action={async () => {
                    if (!user) return;
                    await social.workspace.block(user.userId, menuPost.authorId, '');
                    setItems((v) =>
                      v.filter(
                        (p) =>
                          p.authorId !== menuPost.authorId &&
                          p.sharedPost?.authorId !== menuPost.authorId,
                      ),
                    );
                    setPost(null);
                    setMenuPost(null);
                    await connections.reload();
                  }}
                />
              </>
            )}
          </>
        ) : null}
      </ModalPanel>
      <ModalPanel
        visible={composer}
        title={editing ? 'Sửa bài viết' : 'Viết bài'}
        onClose={() => setComposer(false)}
      >
        <FormField
          label="Nội dung"
          value={content}
          onChangeText={setContent}
          multiline
          maxLength={5000}
          helper={`${content.length}/5000 ký tự`}
        />
        {composer ? <HashtagSuggestions text={content} onChange={setContent} /> : null}
        <SegmentedControl
          value={visibility}
          onChange={setVisibility}
          options={[
            { value: 'PUBLIC', label: 'Công khai' },
            { value: 'FRIENDS', label: 'Bạn bè' },
            { value: 'PRIVATE', label: 'Riêng tư' },
          ]}
        />
        {!(editing?.sharedPostId || editing?.sharedPost) ? (
          <>
            <SegmentedControl
              value={postSport}
              onChange={setPostSport}
              options={[{ value: '', label: 'Không chọn môn' }, ...sportOptions]}
            />
            <PostMedia attachments={attachments} />
            <PeopleTags value={mentions} onChange={setMentions} />
            <PlayerCallFields value={playerCall} onChange={setPlayerCall} />
            {attachments.map((a) => (
              <PrimaryButton
                key={a.storageKey}
                label="Gỡ ảnh / tệp"
                variant="ghost"
                onPress={() =>
                  setAttachments((v) => v.filter((x) => x.storageKey !== a.storageKey))
                }
              />
            ))}
            <PrimaryButton
              label="Thêm ảnh"
              variant="secondary"
              loading={busy}
              disabled={attachments.length >= 10}
              onPress={() =>
                void run(async () => {
                  const a = await social.attachImage();
                  if (a)
                    setAttachments((v) => [
                      ...v,
                      {
                        storageKey: a.storageKey,
                        type: a.type,
                        displayOrder: v.length,
                      },
                    ]);
                })
              }
            />
            <PrimaryButton
              label="Thêm video"
              variant="secondary"
              loading={busy}
              disabled={attachments.length >= 10}
              onPress={() =>
                void run(async () => {
                  const a = await social.attachVideo();
                  if (a) setAttachments((v) => [...v, { ...a, displayOrder: v.length }]);
                })
              }
            />
          </>
        ) : null}
        <PrimaryButton
          label="Đăng / lưu bài"
          loading={busy}
          disabled={
            !content.trim() &&
            !attachments.length &&
            !playerCall &&
            !(editing?.sharedPostId || editing?.sharedPost)
          }
          onPress={() =>
            void run(async () => {
              if (editing) {
                const p = await social.savePost(
                  editing.postId,
                  {
                    content,
                    visibility,
                    sport: playerCall?.sport || (postSport as PostDraft['sport']) || null,
                    mentions,
                    playerCall,
                    attachments: attachments.map((a, displayOrder) => ({
                      ...a,
                      displayOrder,
                    })),
                  },
                  !!(editing.sharedPostId || editing.sharedPost),
                );
                update(p);
              } else {
                const p = await social.savePost(null, {
                  content: content.trim(),
                  visibility,
                  sport: playerCall?.sport || (postSport as PostDraft['sport']) || null,
                  mentions,
                  playerCall,
                  attachments: attachments.map((a, displayOrder) => ({
                    ...a,
                    displayOrder,
                  })),
                });
                setItems((v) => [p, ...v]);
              }
              setComposer(false);
              void myCalls.reload();
              router.setParams({ compose: '', venue: '' });
            }, 'Đã lưu bài viết.')
          }
        />
      </ModalPanel>
      <ModalPanel
        visible={!!post}
        title="Bài viết & bình luận"
        onClose={() => {
          setPost(null);
          commentsVersion.current++;
          router.setParams({ post: '' });
        }}
      >
        {post ? (
          <>
            {card(post)}
            {commentsLoading ? (
              <LoadingState label="Đang tải bình luận…" />
            ) : commentsError ? (
              <Card>
                <EmptyState title="Không tải được bình luận" description={commentsError} />
                <PrimaryButton
                  label="Thử lại bình luận"
                  onPress={() =>
                    void loadComments(
                      post,
                      retryComments.current.target,
                      retryComments.current.append,
                    )
                  }
                />
              </Card>
            ) : !comments.length ? (
              <Copy>Chưa có bình luận. Mở lời trước nhé.</Copy>
            ) : null}
            {orderedComments(comments).map((c) => (
              <Card
                key={c.commentId}
                style={[featureStyles.card, c.parentCommentId ? { marginLeft: 18 } : {}]}
              >
                <Text style={featureStyles.muted}>
                  {people[c.authorId]?.name ?? 'Người chơi GOAT'} · {relativeTime(c.createdAt)}
                  {c.parentCommentId ? ' · Trả lời' : ''}
                </Text>
                <Copy>{c.content}</Copy>
                {c.mentions?.length ? (
                  <Copy>{c.mentions.map((m) => `@${m.name}`).join(', ')}</Copy>
                ) : null}
                {c.authorId === user?.userId ? (
                  <PrimaryButton
                    label="Sửa bình luận"
                    variant="ghost"
                    onPress={() => {
                      setCommentEditing(c);
                      setReply(null);
                      setComment(c.content);
                      setCommentMentions(c.mentions ?? []);
                    }}
                  />
                ) : null}
                <PrimaryButton
                  label="Trả lời"
                  variant="ghost"
                  onPress={() => {
                    if (!requireSession()) return;
                    setReply(c);
                    setCommentEditing(null);
                    setCommentMentions([]);
                  }}
                />
                {c.authorId === user?.userId ? (
                  <ConfirmAction
                    label="Xóa bình luận"
                    disabled={busy}
                    description="Xóa bình luận này?"
                    action={async () => {
                      await social.workspace.deleteComment(c.commentId);
                      update(await social.workspace.post(post.postId));
                      await loadComments(post);
                    }}
                  />
                ) : (
                  <PrimaryButton
                    label="Báo cáo bình luận"
                    variant="ghost"
                    onPress={() => {
                      if (!requireSession()) return;
                      setPost(null);
                      setReport({ type: 'COMMENT', id: c.commentId });
                      setReason('');
                    }}
                  />
                )}
              </Card>
            ))}
            {!commentsLoading && !commentsError && commentPage + 1 < commentPages ? (
              <PrimaryButton
                label="Xem thêm bình luận"
                loading={busy}
                variant="secondary"
                onPress={() => void run(() => loadComments(post, commentPage + 1, true))}
              />
            ) : null}
            {reply ? (
              <>
                <Copy>Trả lời: {reply.content}</Copy>
                <PrimaryButton label="Hủy trả lời" variant="ghost" onPress={() => setReply(null)} />
              </>
            ) : null}
            {commentEditing ? (
              <>
                <Copy>Đang sửa bình luận</Copy>
                <PrimaryButton
                  label="Hủy sửa"
                  variant="ghost"
                  onPress={() => {
                    setCommentEditing(null);
                    setComment('');
                    setCommentMentions([]);
                  }}
                />
              </>
            ) : null}
            <FormField
              label="Bình luận"
              value={comment}
              onChangeText={setComment}
              multiline
              maxLength={1000}
            />
            <PeopleTags value={commentMentions} onChange={setCommentMentions} />
            <PrimaryButton
              label="Gửi bình luận"
              loading={busy}
              disabled={!comment.trim()}
              onPress={() =>
                void run(async () => {
                  if (!requireSession()) return;
                  if (commentEditing) {
                    const c = await social.workspace.updateComment(
                      commentEditing.commentId,
                      comment.trim(),
                      commentMentions,
                    );
                    setComments((v) => v.map((i) => (i.commentId === c.commentId ? c : i)));
                    setCommentEditing(null);
                    setComment('');
                    setCommentMentions([]);
                    return;
                  }
                  const c = await social.comment(
                    post.postId,
                    comment,
                    reply?.commentId ?? null,
                    commentMentions,
                  );
                  setComments((v) => [...v, c]);
                  update({ ...post, commentCount: post.commentCount + 1 });
                  setComment('');
                  setReply(null);
                  setCommentMentions([]);
                })
              }
            />
          </>
        ) : null}
      </ModalPanel>
      <ModalPanel visible={!!share} title="Chia sẻ bài viết" onClose={() => setShare(null)}>
        {share && socialPostSource(share) ? (
          <FeedPostBody
            post={socialPostSource(share)!}
            people={people}
            onAuthor={(id) => {
              setShare(null);
              showAuthor(id);
            }}
            onOpen={(p) => {
              setShare(null);
              open(p);
            }}
            onTag={(tag) => {
              setShare(null);
              pickTag(tag);
            }}
            embedded
          />
        ) : null}
        <SegmentedControl
          value={shareVisibility}
          onChange={setShareVisibility}
          options={[
            { value: 'PUBLIC', label: 'Công khai' },
            { value: 'FRIENDS', label: 'Bạn bè' },
            { value: 'PRIVATE', label: 'Riêng tư' },
          ]}
        />
        <FormField
          label="Lời nhắn"
          value={caption}
          onChangeText={setCaption}
          multiline
          maxLength={5000}
        />
        <PrimaryButton
          label="Chia sẻ lên bảng tin"
          loading={busy}
          disabled={!share || socialPostSource(share)?.visibility !== 'PUBLIC'}
          onPress={() =>
            void run(async () => {
              if (!share) return;
              const p = await social.workspace.sharePost(share.postId, caption, shareVisibility);
              const source = socialPostSource(share);
              if (source) update({ ...source, shareCount: source.shareCount + 1 });
              setItems((v) => [p, ...v]);
              setShare(null);
            }, 'Đã chia sẻ bài.')
          }
        />
      </ModalPanel>
      <ModalPanel visible={!!report} title="Báo cáo nội dung" onClose={() => setReport(null)}>
        <FormField label="Lý do" value={reason} onChangeText={setReason} multiline />
        <PrimaryButton
          label="Gửi báo cáo"
          loading={busy}
          onPress={() =>
            void run(async () => {
              if (!report) return;
              await social.report(report.type, report.id, reason);
              setReport(null);
            }, 'Đã gửi báo cáo.')
          }
        />
      </ModalPanel>
    </Screen>
  );
}
