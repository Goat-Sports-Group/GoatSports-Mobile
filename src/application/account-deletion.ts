export const deletionBlockers: Record<string, { text: string; route?: string; label?: string }> = {
  OPEN_BOOKINGS: {
    text: 'Bạn còn vé chưa diễn ra hoặc đang chờ thanh toán.',
    route: '/player/bookings',
    label: 'Xem vé',
  },
  OPEN_CANCELLATIONS: {
    text: 'Yêu cầu hủy sân hoặc tiền hoàn của bạn đang được xử lý.',
    route: '/player/bookings',
    label: 'Xem vé',
  },
  REFUND_IN_PROGRESS: {
    text: 'Bạn còn khoản hoàn tiền chưa về ngân hàng.',
    route: '/player/banking',
    label: 'Xem khoản hoàn',
  },
  CLUB_OWNER: {
    text: 'Hãy chuyển quyền chủ câu lạc bộ cho thành viên khác trước.',
    route: '/player/clubs',
    label: 'CLB của tôi',
  },
  TOURNAMENT_IN_PROGRESS: {
    text: 'Bạn đang tham gia giải đấu chưa kết thúc.',
    route: '/player/tournaments',
    label: 'Giải đấu',
  },
  OWNS_VENUES: {
    text: 'Bạn đang sở hữu cơ sở thể thao. Liên hệ hỗ trợ để đóng cơ sở trước.',
    route: '/player/support',
    label: 'Liên hệ hỗ trợ',
  },
  OWNER_APPLICATION_PENDING: {
    text: 'Hồ sơ đăng ký chủ sân của bạn đang chờ duyệt.',
    route: '/player/support',
    label: 'Liên hệ hỗ trợ',
  },
  ADMIN_ACCOUNT: { text: 'Tài khoản quản trị viên không thể tự xóa.' },
};

export function deletionBlocker(code: string) {
  return (
    deletionBlockers[code] ?? {
      text: 'Tài khoản còn việc chưa xử lý xong. Vui lòng liên hệ hỗ trợ.',
      route: '/player/support',
      label: 'Liên hệ hỗ trợ',
    }
  );
}

export function isDeletingAccount(status: string) {
  return status === 'PENDING_DELETION' || status === 'DELETED';
}

export function accountStatusLabel(status: string) {
  return (
    (
      {
        ACTIVE: 'Đã xác thực',
        ACTIVATED: 'Đã xác thực',
        PENDING: 'Chưa xác thực',
        INACTIVE: 'Chưa xác thực',
        BLOCKED: 'Đã khóa',
        PENDING_DELETION: 'Chờ xóa',
        DELETED: 'Đã xóa',
      } as Record<string, string>
    )[status] ?? status
  );
}
