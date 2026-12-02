import { BusinessType, DocumentType, OwnerApplicationStatus, type User } from '@/application';

const auditActionLabels: Record<string, string> = {
  CREATE_CLUB: 'Tạo câu lạc bộ',
  UPDATE_CLUB: 'Cập nhật câu lạc bộ',
  DISBAND_CLUB: 'Giải tán câu lạc bộ',
  TRANSFER_CLUB_OWNERSHIP: 'Chuyển quyền sở hữu CLB',
  RESPOND_CLUB_JOIN_REQUEST: 'Duyệt yêu cầu vào CLB',
  CHANGE_CLUB_MEMBER_ROLE: 'Đổi vai trò thành viên CLB',
  REMOVE_CLUB_MEMBER: 'Xóa thành viên CLB',
  UNBAN_CLUB_MEMBER: 'Gỡ cấm thành viên CLB',
  DELETE_CLUB_ACTIVITY: 'Xóa hoạt động CLB',
  DELETE_CLUB_PHOTO: 'Xóa ảnh CLB',
  CREATE_TOURNAMENT: 'Tạo giải đấu',
  UPDATE_TOURNAMENT: 'Cập nhật giải đấu',
  CHANGE_TOURNAMENT_STATUS: 'Đổi trạng thái giải',
  REGISTER_TOURNAMENT: 'Đăng ký giải đấu',
  CANCEL_TOURNAMENT_REGISTRATION: 'Hủy đăng ký giải',
  GENERATE_TOURNAMENT_FIXTURES: 'Tạo lịch thi đấu',
  RECORD_TOURNAMENT_RESULT: 'Ghi / sửa tỷ số trận',
  RESERVE_TOURNAMENT_COURT: 'Giữ sân cho giải',
  RELEASE_TOURNAMENT_COURT: 'Trả sân của giải',
};
export const auditActionLabel = (action: string) => auditActionLabels[action] ?? action;
export const serviceLabel = (service: string) =>
  service === 'workflow-service' ? 'Quy trình nghiệp vụ' : service;

export function formatDate(value?: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function winRatePercent(rate?: number | null): number {
  return Number.isFinite(rate) ? Math.round(Math.max(0, Math.min(1, rate!)) * 100) : 0;
}

export function formatDateTime(value?: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatCurrency(value?: number | null): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export function formatTime(value?: string | null): string {
  return value ? value.slice(0, 5) : '--:--';
}

export function relativeTime(value?: string): string {
  if (!value) return '';
  const difference = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(difference / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Hôm qua' : `${days} ngày trước`;
}

export function userRoleLabel(role?: string): string {
  if (role === 'ADMIN') return 'Người quản trị';
  if (role === 'VENUE_OWNER') return 'Chủ sân';
  if (role === 'PLAYER') return 'Tuyển thủ';
  return role || 'Chưa phân vai trò';
}

export function genderLabel(gender?: string): string {
  if (gender === 'MALE') return 'Nam';
  if (gender === 'FEMALE') return 'Nữ';
  if (gender === 'OTHER') return 'Khác';
  return gender || 'Chưa cập nhật';
}

export function userDisplayName(user: User): string {
  return user.fullName || user.username || user.email;
}

export function applicationStatusLabel(status: OwnerApplicationStatus): string {
  return {
    [OwnerApplicationStatus.PENDING]: 'Đang chờ',
    [OwnerApplicationStatus.APPROVED]: 'Chấp nhận',
    [OwnerApplicationStatus.REJECTED]: 'Từ chối',
    [OwnerApplicationStatus.CANCELLED]: 'Đã hủy',
  }[status];
}

export function businessTypeLabel(type: BusinessType): string {
  return type === BusinessType.COMPANY ? 'Doanh nghiệp' : 'Cá nhân';
}

export function documentTypeLabel(type: DocumentType): string {
  if (type === DocumentType.ID_CARD_FRONT) return 'Mặt trước CCCD';
  if (type === DocumentType.ID_CARD_BACK) return 'Mặt sau CCCD';
  if (type === DocumentType.ID_CARD) return 'Căn cước công dân';
  if (type === DocumentType.BUSINESS_LICENSE) return 'Giấy phép kinh doanh';
  if (type === DocumentType.VENUE_IMAGE) return 'Ảnh sân';
  return type;
}
