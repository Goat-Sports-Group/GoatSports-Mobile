import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { PrivacyPolicy } from '../../components/privacy-policy';
import { Card, PageHeader, PrimaryButton, Screen, SegmentedControl } from '../../components/ui';
import { Copy, useFeatureStyles, Title } from '../../components/feature-ui';
export function PolicyScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { tab: requestedTab } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState(requestedTab || 'booking');
  useEffect(() => {
    if (requestedTab) setTab(requestedTab);
  }, [requestedTab]);
  return (
    <Screen>
      <PageHeader title="Chính sách & hỗ trợ" onBack={() => router.back()} />
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'booking', label: 'Đặt sân' },
          { value: 'cancellation', label: 'Hủy sân' },
          { value: 'standards', label: 'Tiêu chuẩn sân' },
          { value: 'privacy', label: 'Quyền riêng tư' },
          { value: 'contact', label: 'Liên hệ' },
        ]}
      />
      <Card style={featureStyles.card}>
        {tab === 'booking' ? (
          <>
            <Title>Đặt và nhận sân</Title>
            <Copy>
              Chọn cơ sở, sân con, ngày và khung giờ trống. Đơn giữ chỗ 15 phút để thanh toán cọc
              30% bằng VietQR. Quá hạn chưa cọc thì đơn hết hạn và trả lại khung giờ.
            </Copy>
            <Copy>
              Đến sớm 10–15 phút, trình QR hoặc mã đặt sân. Quầy nhận sân sớm nhất 30 phút trước giờ
              chơi; trả 70% còn lại bằng tiền mặt hoặc chuyển khoản tại sân.
            </Copy>
            <Copy>
              Giá do chủ sân niêm yết; GOAT Sports không thu thêm phí đặt sân. Khách vãng lai có thể
              được quầy xếp vào giờ trống và trả toàn bộ tại quầy.
            </Copy>
            <Copy>
              Cọc đến sau thời gian giữ chỗ hoặc trả trùng được hoàn toàn bộ về ngân hàng đã liên
              kết. Hết giờ chơi mà chưa nhận sân thì đơn chuyển sang Không đến, không hoàn cọc.
            </Copy>
          </>
        ) : tab === 'cancellation' ? (
          <>
            <Title>Hủy sân & hoàn tiền</Title>
            <Copy>
              Chưa cọc: hủy ngay, không mất phí. Hủy trong 60 phút kể từ lúc đặt được tự động chấp
              thuận và hoàn 100% tiền cọc.
            </Copy>
            <Copy>
              Sau 60 phút: chủ sân duyệt theo chính sách riêng của cơ sở đã lưu trên vé. Hủy đủ sớm
              hoàn toàn bộ, khoảng giữa hoàn một phần, sát giờ không hoàn. Buổi chơi đã bắt đầu thì
              không hủy được.
            </Copy>
            <Copy>
              Chưa có đổi giờ trực tiếp cho đơn đã đặt. Hủy theo chính sách rồi đặt khung giờ mới,
              hoặc nhắn chủ sân trên vé. Liên kết ngân hàng và bấm Nhận hoàn tiền; chuyển lỗi thì
              kiểm tra thông tin và thử lại tại mục Ngân hàng & hoàn tiền.
            </Copy>
          </>
        ) : tab === 'standards' ? (
          <>
            <Title>Tiêu chuẩn sân đấu</Title>
            <Copy>
              Mặt sân phù hợp bộ môn, đảm bảo độ bám, phẳng và giảm chấn; ánh sáng đồng đều, hạn chế
              chói; phòng thay đồ, vệ sinh, bãi xe và khu nghỉ được duy trì sạch sẽ.
            </Copy>
            <Copy>
              Cơ sở được duyệt hồ sơ sau xác minh danh tính chủ sân. Chỉ đơn hoàn thành được đánh
              giá, mỗi đơn một lần. Đánh giá xúc phạm, quảng cáo hoặc lừa đảo có thể bị ẩn/gỡ; phản
              hồi về sân, dịch vụ và giá được giữ.
            </Copy>
            <Copy>
              Phản ánh bằng đánh giá, nhắn chủ sân hoặc gửi hỗ trợ kèm mã đặt sân. Cơ sở vi phạm có
              thể bị đình chỉ, ẩn tìm kiếm và ngừng nhận đơn mới; đơn đã đặt vẫn được giữ.
            </Copy>
          </>
        ) : tab === 'privacy' ? (
          <PrivacyPolicy />
        ) : (
          <>
            <Title>Liên hệ hỗ trợ</Title>
            <Copy>Hotline 0867684603 · 07:00–22:00 hằng ngày.</Copy>
            <Copy>Chuẩn bị mã booking, ngày chơi và mô tả vấn đề để hỗ trợ tra cứu.</Copy>
            <PrimaryButton
              label="Gửi yêu cầu hỗ trợ"
              onPress={() => router.push('/player/support')}
            />
            <PrimaryButton
              label="Gọi hỗ trợ"
              onPress={() => void Linking.openURL('tel:0867684603')}
            />
          </>
        )}
      </Card>
    </Screen>
  );
}
