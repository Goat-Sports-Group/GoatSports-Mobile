import type { ChatRealtime, SocialRepository, PostDraft } from '../social-features';
import { ApplicationError } from '../errors';
import { validCoordinates } from '../home-location';
import type { MediaPicker, StorageRepository } from '../ports';
export class SocialUseCases {
  constructor(
    readonly workspace: SocialRepository,
    readonly chat: ChatRealtime,
    private readonly picker: MediaPicker,
    private readonly storage: StorageRepository,
  ) {}
  appealDecision(actionId: string, reason: string) {
    const text = reason.trim();
    if (!actionId || text.length < 10 || text.length > 2000)
      throw new ApplicationError('Lý do khiếu nại cần từ 10 đến 2.000 ký tự.');
    return this.workspace.appealDecision(actionId, text);
  }
  async attachImage(folder = 'social-posts', camera = false) {
    const asset = camera
      ? await this.picker.captureImage()
      : await this.picker.pickImage({ crop: false });
    if (!asset) return null;
    const target = await this.storage.getPresignedUrl(asset, folder);
    await this.storage.upload(target.uploadUrl, asset);
    return {
      storageKey: target.objectKey,
      type: 'IMAGE' as const,
      uri: asset.uri,
    };
  }
  async attachVideo() {
    const asset = await this.picker.pickVideo();
    if (!asset) return null;
    const target = await this.storage.getPresignedUrl(asset, 'social-posts');
    await this.storage.upload(target.uploadUrl, asset);
    return { storageKey: target.objectKey, type: 'VIDEO' as const };
  }
  savePost(id: string | null, draft: PostDraft, shared = false) {
    if (!draft.content.trim() && !draft.attachments?.length && !draft.playerCall && !(id && shared))
      throw new ApplicationError('Nhập nội dung hoặc thêm ảnh / video cho bài viết.');
    if (draft.content.length > 5000) throw new ApplicationError('Nội dung tối đa 5000 ký tự.');
    if ((draft.attachments?.length ?? 0) > 10)
      throw new ApplicationError('Mỗi bài tối đa 10 tệp đính kèm.');
    const call = draft.playerCall;
    if (call) {
      if (
        call.venue &&
        (!['PARTNER', 'EXTERNAL'].includes(call.venue.kind) ||
          !call.venue.venueId ||
          !validCoordinates(call.venue))
      )
        throw new ApplicationError('Sân gắn với bài tuyển người không hợp lệ.');
      const date = new Date(`${call.playDate}T00:00:00Z`);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(call.playDate) ||
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== call.playDate
      )
        throw new ApplicationError('Nhập ngày chơi hợp lệ.');
      if (
        !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(call.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(call.endTime) ||
        call.startTime >= call.endTime
      )
        throw new ApplicationError('Kiểm tra giờ bắt đầu và kết thúc.');
      if (
        !call.location.trim() ||
        !Number.isInteger(call.slots) ||
        call.slots < 1 ||
        call.slots > 30
      )
        throw new ApplicationError('Nhập địa điểm và số người cần tìm hợp lệ.');
    }
    const request = {
      ...draft,
      content: draft.content.trim(),
      playerCall: call
        ? {
            sport: call.sport,
            playFormat: call.playFormat,
            playDate: call.playDate,
            startTime: call.startTime,
            endTime: call.endTime,
            location: call.location.trim(),
            slots: call.slots,
            skillNote: call.skillNote,
            clubId: call.clubId,
            venue: call.venue ?? null,
          }
        : null,
    };
    return id ? this.workspace.savePost(id, request) : this.workspace.createPost(request);
  }
  comment(
    id: string,
    content: string,
    parentId: string | null,
    mentions: { userId: string; name: string }[] = [],
  ) {
    if (!content.trim()) throw new ApplicationError('Nhập nội dung bình luận.');
    if (content.length > 1000) throw new ApplicationError('Bình luận tối đa 1000 ký tự.');
    return this.workspace.comment(id, content.trim(), parentId, mentions);
  }
  report(type: 'POST' | 'COMMENT' | 'USER', id: string, reason: string) {
    if (!reason.trim()) throw new ApplicationError('Nhập lý do báo cáo.');
    return this.workspace.report(type, id, reason.trim());
  }
}
