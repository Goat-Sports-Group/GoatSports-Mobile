import { ApplicationError } from '../errors';
import type { ModerationAction, PlatformRepository, SupportRequest } from '../platform-features';

export class PlatformUseCases {
  constructor(readonly workspace: PlatformRepository) {}
  replyAccountAppeal(id: string, message: string, resolve: boolean) {
    const text = message.trim();
    if (!text || text.length > 4000)
      throw new ApplicationError('Phản hồi phải từ 1 đến 4000 ký tự.');
    return this.workspace.replyAccountAppeal(id, text, resolve);
  }
  async support(request: SupportRequest) {
    const normalized = {
      ...request,
      fullName: request.fullName.trim(),
      email: request.email.trim(),
      subject: request.subject.trim(),
      message: request.message.trim(),
    };
    if (normalized.fullName.length < 2 || normalized.fullName.length > 120)
      throw new ApplicationError('Họ tên phải từ 2 đến 120 ký tự.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email) || normalized.email.length > 160)
      throw new ApplicationError('Nhập email hợp lệ để nhận phản hồi.');
    if (!['BOOKING', 'REFUND', 'CLUB_TOURNAMENT', 'ACCOUNT', 'FEEDBACK'].includes(normalized.topic))
      throw new ApplicationError('Chọn chủ đề hỗ trợ.');
    if (normalized.subject.length < 5 || normalized.subject.length > 160)
      throw new ApplicationError('Tiêu đề phải từ 5 đến 160 ký tự.');
    if (normalized.message.length < 10 || normalized.message.length > 4000)
      throw new ApplicationError('Nội dung phải từ 10 đến 4000 ký tự.');
    await this.workspace.support(normalized);
    return normalized;
  }
  suspend(id: string, reason: string) {
    if (reason.trim().length < 10 || reason.trim().length > 500)
      throw new ApplicationError('Lý do đình chỉ phải từ 10 đến 500 ký tự.');
    return this.workspace.suspend(id, reason.trim());
  }
  act(id: string, action: ModerationAction, reason: string) {
    if (!reason.trim()) throw new ApplicationError('Nhập lý do xử lý báo cáo.');
    return this.workspace.act(id, action, reason.trim());
  }
}
