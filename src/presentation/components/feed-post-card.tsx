import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import type { SocialPost } from '@/application';
import { socialPostSource } from '@/application';
import { Avatar, Card, PrimaryButton } from './ui';
import { PostHighlight } from './post-highlight';
import { PostMedia } from './post-media';
import { sportOptions, useAction } from './feature-ui';
import type { FeedPerson } from './use-feed-authors';
import { formatDate, formatTime, relativeTime } from '../utils/formatters';
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '../theme/theme';

type People = Record<string, FeedPerson>;
const personFor = (people: People, id: string) =>
  people[id] ?? { name: 'Người chơi GOAT', avatar: null };
const playFormat: Record<string, string> = {
  SINGLES: 'Đánh đơn',
  DOUBLES: 'Đánh đôi',
  MIXED_DOUBLES: 'Đôi nam nữ',
  TEAM: 'Đồng đội',
};

function PostIdentity({
  post,
  people,
  onAuthor,
  onOpen,
}: {
  post: SocialPost;
  people: People;
  onAuthor: (id: string) => void;
  onOpen: (post: SocialPost) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const person = personFor(people, post.authorId);
  const tagged = [...new Set(post.highlight?.tagged ?? [])].filter((id) => id !== post.authorId);
  const visibility =
    post.visibility === 'PRIVATE'
      ? 'Riêng tư'
      : post.visibility === 'FRIENDS'
        ? 'Bạn bè'
        : 'Công khai';
  const edited =
    post.updatedAt &&
    new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 60_000;
  return (
    <View style={styles.identity}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Xem bài viết của ${person.name}`}
        onPress={() => onAuthor(post.authorId)}
      >
        <Avatar name={person.name} uri={person.avatar} size={42} />
      </Pressable>
      <View style={styles.who}>
        <Text style={styles.name}>
          <Text accessibilityRole="link" onPress={() => onAuthor(post.authorId)}>
            {person.name}
          </Text>
          {post.sharedPostId || post.sharedPost ? (
            <Text style={styles.meta}> đã chia sẻ một bài viết</Text>
          ) : null}
          {tagged.length ? <Text style={styles.meta}> cùng với </Text> : null}
          {tagged.map((id, index) => (
            <Text key={id} accessibilityRole="link" onPress={() => onAuthor(id)}>
              {index ? ', ' : ''}
              {personFor(people, id).name}
            </Text>
          ))}
        </Text>
        <Text
          style={styles.meta}
          accessibilityLabel={`${relativeTime(post.publishedAt || post.createdAt)} · ${visibility}`}
          onPress={() => onOpen(post)}
        >
          {relativeTime(post.publishedAt || post.createdAt)}
          {edited ? ' · Đã sửa' : ''} · {visibility}
        </Text>
      </View>
    </View>
  );
}

export function FeedPostBody({
  post,
  people,
  onAuthor,
  onOpen,
  onTag,
  onMessage,
  onToggleFilled,
  own = false,
  busy = false,
  embedded = false,
}: {
  post: SocialPost;
  people: People;
  onAuthor: (id: string) => void;
  onOpen: (post: SocialPost) => void;
  onTag: (tag: string) => void;
  onMessage?: (post: SocialPost) => void;
  onToggleFilled?: (post: SocialPost) => void;
  own?: boolean;
  busy?: boolean;
  embedded?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { run } = useAction();
  const [expanded, setExpanded] = useState(false);
  const call = post.playerCall;
  const shared = !!(post.sharedPostId || post.sharedPost || post.sharedPostUnavailable);
  return (
    <View style={styles.body}>
      {post.highlight?.title ? (
        <Text style={styles.title} accessibilityRole="button" onPress={() => onOpen(post)}>
          {post.highlight.title}
        </Text>
      ) : null}
      {post.content ? (
        <>
          <Text style={styles.text} numberOfLines={expanded ? undefined : 7}>
            {post.content}
          </Text>
          {post.content.length > 400 || post.content.split('\n').length > 7 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setExpanded((v) => !v)}
              style={styles.expand}
            >
              <Text style={styles.link}>{expanded ? 'Thu gọn' : 'Xem thêm'}</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
      {post.mentions?.length ? (
        <Text style={styles.meta}>
          {post.mentions.map((m, i) => (
            <Text
              key={m.userId}
              accessibilityRole="link"
              onPress={() => onAuthor(m.userId)}
              style={styles.link}
            >
              {i ? ' ' : ''}@{m.name}
            </Text>
          ))}
        </Text>
      ) : null}
      {call ? (
        <View style={styles.call}>
          <View style={styles.badges}>
            <Text style={styles.callTitle}>
              {sportOptions.find((s) => s.value === call.sport)?.label ?? call.sport}
              {call.playFormat ? ` · ${playFormat[call.playFormat] ?? call.playFormat}` : ''}
            </Text>
            <Text style={styles.badge}>
              {call.filled ? 'Đã đủ người' : `Còn thiếu ${call.slots} người`}
            </Text>
          </View>
          <Text style={styles.text}>
            Lịch chơi: {formatDate(call.playDate)} · {formatTime(call.startTime)}–
            {formatTime(call.endTime)}
          </Text>
          <Text style={styles.text}>Địa điểm: {call.location}</Text>
          {call.skillNote ? <Text style={styles.meta}>{call.skillNote}</Text> : null}
          {call.clubName ? (
            <Text
              style={styles.link}
              onPress={() =>
                call.clubId &&
                router.push({ pathname: '/player/clubs/[id]', params: { id: call.clubId } })
              }
            >
              Kèo của CLB {call.clubName}
            </Text>
          ) : null}
          {call.venue ? (
            <>
              <Text style={styles.meta}>
                {call.venue.name}
                {call.venue.kind === 'EXTERNAL' ? ' · Sân ngoài hệ thống, liên hệ sân để đặt' : ''}
              </Text>
              <View style={styles.badges}>
                <PrimaryButton
                  label="Chỉ đường đến sân"
                  variant="ghost"
                  onPress={() =>
                    void run(() =>
                      Linking.openURL(
                        `https://www.google.com/maps/dir/?api=1&destination=${call.venue!.latitude},${call.venue!.longitude}`,
                      ),
                    )
                  }
                />
                {call.venue.kind === 'PARTNER' ? (
                  <PrimaryButton
                    label="Xem và đặt sân"
                    variant="ghost"
                    onPress={() =>
                      router.push({
                        pathname: '/player/venues/[id]',
                        params: { id: call.venue!.venueId },
                      })
                    }
                  />
                ) : null}
              </View>
            </>
          ) : null}
          {!embedded && own && onToggleFilled ? (
            <PrimaryButton
              label={call.filled ? 'Mở lại tuyển người' : 'Đánh dấu đã đủ người'}
              variant="secondary"
              disabled={busy}
              onPress={() => onToggleFilled(post)}
            />
          ) : null}
          {!embedded && !own && !call.filled && onMessage ? (
            <PrimaryButton
              label={`Nhắn tin cho ${personFor(people, post.authorId).name}`}
              icon="chat"
              disabled={busy}
              onPress={() => onMessage(post)}
            />
          ) : null}
        </View>
      ) : null}
      {post.highlight ? <PostHighlight highlight={post.highlight} /> : null}
      {!shared ? <PostMedia attachments={post.attachments} /> : null}
      {post.tags?.length ? (
        <View style={styles.badges}>
          {post.tags.map((tag) => (
            <Pressable
              key={tag}
              accessibilityRole="button"
              accessibilityLabel={`Lọc #${tag}`}
              onPress={() => onTag(tag)}
              style={styles.tag}
            >
              <Text style={styles.link}>#{tag}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {shared && !embedded ? (
        post.sharedPost && !post.sharedPostUnavailable ? (
          <View style={styles.embed}>
            <PostIdentity
              post={post.sharedPost}
              people={people}
              onAuthor={onAuthor}
              onOpen={onOpen}
            />
            <FeedPostBody
              post={post.sharedPost}
              people={people}
              onAuthor={onAuthor}
              onOpen={onOpen}
              onTag={onTag}
              embedded
            />
            <PrimaryButton
              label="Xem bài gốc"
              variant="ghost"
              onPress={() => onOpen(post.sharedPost!)}
            />
          </View>
        ) : (
          <View style={styles.embed}>
            <Text style={styles.name}>Nội dung này không còn hiển thị</Text>
            <Text style={styles.meta}>Bài gốc đã bị xóa, bị ẩn hoặc bạn không có quyền xem.</Text>
          </View>
        )
      ) : null}
    </View>
  );
}

export function FeedPostCard({
  post,
  people,
  own,
  busy,
  onAuthor,
  onOpen,
  onTag,
  onMenu,
  onLike,
  onSave,
  onShare,
  onMessage,
  onToggleFilled,
  friendAction,
}: {
  post: SocialPost;
  people: People;
  own: boolean;
  busy: boolean;
  onAuthor: (id: string) => void;
  onOpen: (post: SocialPost) => void;
  onTag: (tag: string) => void;
  onMenu: (post: SocialPost) => void;
  onLike: (post: SocialPost) => void;
  onSave: (post: SocialPost) => void;
  onShare: (post: SocialPost) => void;
  onMessage: (post: SocialPost) => void;
  onToggleFilled: (post: SocialPost) => void;
  friendAction?: { label: string; onPress: () => void };
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const actions = [
    {
      label: 'Thích',
      icon: post.likedByCurrentUser ? 'favorite' : 'favorite-border',
      selected: post.likedByCurrentUser,
      color: colors.danger,
      onPress: () => onLike(post),
    },
    {
      label: 'Bình luận',
      icon: 'chat-bubble-outline',
      selected: false,
      onPress: () => onOpen(post),
    },
    ...(socialPostSource(post)?.visibility === 'PUBLIC'
      ? [{ label: 'Chia sẻ', icon: 'repeat', selected: false, onPress: () => onShare(post) }]
      : []),
    {
      label: post.savedByCurrentUser ? 'Đã lưu' : 'Lưu',
      icon: post.savedByCurrentUser ? 'bookmark' : 'bookmark-border',
      selected: !!post.savedByCurrentUser,
      onPress: () => onSave(post),
    },
  ];
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.who}>
          <PostIdentity post={post} people={people} onAuthor={onAuthor} onOpen={onOpen} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tác vụ bài viết"
          onPress={() => onMenu(post)}
          style={styles.menu}
        >
          <MaterialIcons name="more-horiz" size={24} color={colors.textMuted} />
        </Pressable>
      </View>
      {post.sport || friendAction ? (
        <View style={styles.badges}>
          {post.sport ? (
            <Text style={styles.badge}>
              {sportOptions.find((s) => s.value === post.sport)?.label ?? post.sport}
            </Text>
          ) : null}
          {friendAction ? (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={friendAction.onPress}
              style={styles.tag}
            >
              <Text style={styles.link}>{friendAction.label}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <FeedPostBody
        {...{ post, people, own, busy, onAuthor, onOpen, onTag, onMessage, onToggleFilled }}
      />
      <View style={styles.counts}>
        <Text style={[styles.meta, { color: colors.danger }]}>♥ {post.likeCount}</Text>
        <Text style={styles.meta} onPress={() => onOpen(post)}>
          {post.commentCount} bình luận · {post.shareCount} lượt chia sẻ
        </Text>
      </View>
      <View style={styles.actions}>
        {actions.map((action) => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ selected: action.selected, disabled: busy }}
            disabled={busy}
            onPress={action.onPress}
            style={({ pressed }) => [
              styles.action,
              pressed && { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <MaterialIcons
              name={action.icon as React.ComponentProps<typeof MaterialIcons>['name']}
              size={20}
              color={action.selected ? (action.color ?? colors.primary) : colors.textMuted}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                styles.actionText,
                action.selected && { color: action.color ?? colors.primary },
              ]}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: { gap: 12, padding: 14, borderRadius: 18 },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
    identity: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    who: { flex: 1, minWidth: 0 },
    name: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, lineHeight: 22 },
    meta: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, lineHeight: 19 },
    title: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text, lineHeight: 25 },
    text: { fontFamily: fonts.regular, fontSize: 13, color: colors.text, lineHeight: 22 },
    link: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary, lineHeight: 20 },
    body: { gap: 12 },
    expand: { minHeight: 36, justifyContent: 'center' },
    menu: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    badge: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.primary,
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 7,
      overflow: 'hidden',
    },
    tag: { paddingHorizontal: 4, minHeight: 36, justifyContent: 'center' },
    call: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 12,
      gap: 10,
      backgroundColor: colors.primarySoft,
    },
    callTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
    embed: { borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, gap: 12 },
    counts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
    actions: {
      flexDirection: 'row',
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 6,
    },
    action: {
      flex: 1,
      minWidth: 0,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      borderRadius: 8,
    },
    actionText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.textMuted },
  });
