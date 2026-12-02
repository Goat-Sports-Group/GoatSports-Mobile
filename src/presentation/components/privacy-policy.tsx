import { Copy, Title } from './feature-ui';
export function PrivacyPolicy() {
  return (
    <>
      <Title>Quyền riêng tư</Title>
      <Copy>
        GOAT Sports không bán dữ liệu của bạn và không dùng dữ liệu để quảng cáo. Email, số điện
        thoại và giấy tờ cá nhân không được công khai cho người chơi khác.
      </Copy>
      <Title>Dữ liệu được thu thập</Title>
      <Copy>
        Thông tin tài khoản, ảnh đại diện, hồ sơ thể thao, môn chơi, trình độ, ELO, lịch rảnh, vị
        trí và bán kính bạn chọn; đơn đặt sân, vé QR, tiền cọc, lệ phí giải và khoản hoàn; bài viết,
        bình luận, bạn bè, CLB, giải đấu, tin nhắn và báo cáo vi phạm.
      </Copy>
      <Copy>
        Hồ sơ chủ sân có thông tin kinh doanh, địa chỉ, CCCD, giấy phép và ảnh khuôn mặt để xác minh
        danh tính. Tài khoản ngân hàng được mã hóa và chỉ hiển thị 4 số cuối.
      </Copy>
      <Copy>
        Vị trí chỉ được lấy khi bạn cấp quyền. Bạn có thể chọn tỉnh/thành hoặc địa chỉ thay thế.
        Hoạt động xem sân, đặt sân và tương tác cộng đồng được dùng để gợi ý khi bạn bật tính năng
        này. Trợ lý AI xử lý câu hỏi và câu trả lời trong phiên trò chuyện.
      </Copy>
      <Title>Mục đích sử dụng</Title>
      <Copy>
        Đặt sân, thanh toán và hoàn tiền; ghép đối thủ, tìm sân và sắp xếp bảng tin; xác minh chủ
        sân; bảo vệ cộng đồng, chống đăng nhập trái phép và ghi nhật ký; gửi mã OTP, xác nhận giao
        dịch, lời mời và phản hồi hỗ trợ.
      </Copy>
      <Title>Ai được xem dữ liệu</Title>
      <Copy>
        Họ tên, tên đăng nhập và ảnh đại diện được hiển thị trong ứng dụng. Email, điện thoại, ngày
        sinh và giới tính chỉ dành cho bạn và quản trị viên có quyền quản lý người dùng. Hồ sơ thể
        thao được người khác xem; CLB tìm thấy hồ sơ khi bạn cho phép.
      </Copy>
      <Copy>
        Bài viết và bình luận theo quyền Công khai/Bạn bè; người đã chặn không xem được. Tin nhắn
        chỉ dành cho người trong cuộc trò chuyện. Đơn đặt sân được bạn, chủ cơ sở và quản trị viên
        xem. Giấy tờ chủ sân chỉ dành cho chủ sân đó và người duyệt hồ sơ.
      </Copy>
      <Title>Thời gian lưu</Title>
      <Copy>
        Hoạt động dùng để gợi ý: 180 ngày, hoặc xóa ngay khi tắt gợi ý. Phiên trợ lý AI: 30 phút từ
        câu hỏi cuối. Câu hỏi AI chưa trả lời được lưu không kèm danh tính để bổ sung kiến thức. Kết
        quả xác minh danh tính tạm: 1 giờ. Mã OTP: 5 phút. Nhật ký thao tác: 180 ngày.
      </Copy>
      <Copy>
        Tài khoản và dữ liệu cá nhân được xử lý sau 30 ngày chờ xóa. Đơn đặt sân, giao dịch, đánh
        giá, kết quả trận và tin nhắn 1-1 có thể được giữ làm chứng từ cùng họ tên hiển thị; thông
        tin riêng tư được xóa hoặc ẩn danh theo chính sách.
      </Copy>
      <Title>Bảo vệ dữ liệu</Title>
      <Copy>
        Mật khẩu được băm BCrypt, mã hóa RSA khi gửi. Số tài khoản ngân hàng được mã hóa khi lưu.
        Giấy tờ và ảnh tin nhắn ở kho riêng tư, mở qua liên kết tạm có hạn. Phiên đăng nhập được bảo
        vệ và bị thu hồi khi tài khoản bị khóa hoặc chờ xóa.
      </Copy>
      <Title>Quyền của bạn</Title>
      <Copy>
        Bạn có thể sửa hồ sơ, tắt gợi ý theo hoạt động để xóa dữ liệu gợi ý, ẩn hồ sơ khỏi tìm kiếm
        CLB, gỡ ngân hàng, chọn người xem bài viết, chặn người dùng và từ chối quyền vị trí.
      </Copy>
      <Copy>
        Xóa tài khoản tại Tài khoản → Đăng nhập & bảo mật, xác nhận bằng mã email và gõ XÓA. Cần xử
        lý vé sắp chơi, tiền hoàn, quyền chủ CLB, giải đang tham gia và các việc dang dở trước.
        Trong 30 ngày chờ, đăng nhập lại sẽ hủy yêu cầu xóa.
      </Copy>
      <Copy>
        Thắc mắc hoặc yêu cầu về dữ liệu: gửi tại Liên hệ hỗ trợ hoặc gọi 0867684603, 07:00–22:00
        hằng ngày.
      </Copy>
    </>
  );
}
