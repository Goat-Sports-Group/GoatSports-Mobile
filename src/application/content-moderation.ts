export interface ModerationDecision {
  actionId: string;
  actionType: 'HIDE_CONTENT' | 'REMOVE_CONTENT' | 'RESTORE_CONTENT' | 'WARNING';
  reason: string;
  actionAt: string;
  targetType: 'POST' | 'COMMENT' | 'MESSAGE' | 'USER' | null;
  targetId: string | null;
  contentSnippet: string | null;
  contentStatus: string | null;
  appealable: boolean;
  appeal: {
    appealId: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reason: string;
    createdAt: string;
    reviewedAt: string | null;
  } | null;
}

export function latestModerationDecisionIds(decisions: ModerationDecision[]) {
  const targets = new Set<string>();
  return new Set(
    decisions
      .filter((decision) => {
        const key = `${decision.targetType}:${decision.targetId}`;
        if (targets.has(key)) return false;
        targets.add(key);
        return true;
      })
      .map((decision) => decision.actionId),
  );
}

export function moderationDecisionTitle(decision: ModerationDecision) {
  const target = { POST: 'Bài viết', COMMENT: 'Bình luận', MESSAGE: 'Tin nhắn', USER: 'Tài khoản' }[
    decision.targetType ?? 'POST'
  ];
  return decision.actionType === 'WARNING'
    ? 'Cảnh cáo từ quản trị viên'
    : `${target} ${{ HIDE_CONTENT: 'đã bị ẩn', REMOVE_CONTENT: 'đã bị gỡ', RESTORE_CONTENT: 'đã được hiển thị lại' }[decision.actionType]}`;
}
