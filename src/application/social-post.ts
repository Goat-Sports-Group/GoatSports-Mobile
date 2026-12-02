import type { SocialPost } from './community';

export function socialPostSource(post: SocialPost): SocialPost | null {
  if (post.sharedPostUnavailable) return null;
  return post.sharedPostId || post.sharedPost ? (post.sharedPost ?? null) : post;
}
