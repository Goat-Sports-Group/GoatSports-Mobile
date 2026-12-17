import { useRouter } from 'expo-router';
import { Avatar, Card, PageHeader, PrimaryButton, Screen, StatusBadge } from '../../components/ui';
import { WorkspaceMenu } from '../../components/workspace-menu';
import { Copy, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';

export function OwnerMenuScreen() {
  const router = useRouter();
  const { user } = useSession();
  const { session } = useApplication();
  const { run, busy } = useAction();
  return (
    <Screen>
      <PageHeader title="Quản lý sân" subtitle="Không gian chủ sân" />
      <Card>
        <Avatar name={user?.fullName || user?.username || 'Chủ sân'} uri={user?.avatarUrl} />
        <Copy>{user?.fullName || user?.email}</Copy>
        <StatusBadge label="Chủ sân" tone="success" />
      </Card>
      <WorkspaceMenu
        title="Không gian làm việc"
        items={[
          {
            title: 'Tổng quan',
            description: 'Số liệu và tình trạng sân trong ngày',
            icon: 'dashboard',
            onPress: () => router.push('/owner'),
          },
          {
            title: 'Tin nhắn',
            description: 'Khách hàng và hỗ trợ GOAT Sports',
            icon: 'chat',
            onPress: () => router.push('/owner/messages'),
          },
          {
            title: 'Đơn đăng ký',
            description: 'Tạo và theo dõi hồ sơ chủ sân',
            icon: 'document',
            onPress: () => router.push('/owner/applications'),
          },
        ]}
      />
      <WorkspaceMenu
        title="Vận hành"
        items={[
          {
            title: 'Quản lý cơ sở',
            description: 'Thông tin, hình ảnh và tiện ích',
            icon: 'business',
            onPress: () => router.push('/owner/venues'),
          },
          {
            title: 'Sân thi đấu',
            description: 'Quản lý sân con và trạng thái vận hành',
            icon: 'stadium',
            onPress: () => router.push('/owner/courts'),
          },
          {
            title: 'Lịch và bảng giá',
            description: 'Khung giờ và quy tắc giá theo sân',
            icon: 'calendar',
            onPress: () => router.push('/owner/courts'),
          },
          {
            title: 'Đơn đặt sân',
            description: 'Theo dõi đơn và thanh toán của khách',
            icon: 'bookings',
            onPress: () => router.push('/owner/bookings'),
          },
          {
            title: 'Check-in khách',
            description: 'Đối soát vé và xác nhận nhận sân',
            icon: 'verified',
            onPress: () => router.push('/owner/check-in'),
          },
          {
            title: 'Giải đấu',
            description: 'Đăng ký, lịch thi đấu và kết quả',
            icon: 'trophy',
            onPress: () => router.push('/owner/tournaments'),
          },
        ]}
      />
      <WorkspaceMenu
        title="Tài chính và chất lượng"
        items={[
          {
            title: 'Doanh thu',
            description: 'Báo cáo thu và khách hàng theo cơ sở',
            icon: 'logs',
            onPress: () => router.push('/owner/revenue'),
          },
          {
            title: 'Tài khoản nhận tiền',
            description: 'Liên kết ngân hàng và rút tiền',
            icon: 'bank',
            onPress: () => router.push('/owner/banking'),
          },
          {
            title: 'Đánh giá',
            description: 'Xem và trả lời đánh giá khách hàng',
            icon: 'star',
            onPress: () => router.push('/owner/reviews'),
          },
          {
            title: 'Thông báo',
            description: 'Đặt sân, thanh toán và hoạt động mới',
            icon: 'notifications',
            onPress: () => router.push('/owner/notifications'),
          },
          {
            title: 'Báo cáo và dự báo',
            description: 'Báo cáo định kỳ, dự báo nhu cầu',
            icon: 'calendar',
            onPress: () => router.push('/owner/insights'),
          },
        ]}
      />
      <PrimaryButton
        label="Đăng xuất"
        variant="ghost"
        loading={busy}
        onPress={() =>
          void run(async () => {
            await session.logout();
            router.replace('/login');
          })
        }
      />
    </Screen>
  );
}
