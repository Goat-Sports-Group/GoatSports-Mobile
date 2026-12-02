# GOAT Sports Mobile

Ứng dụng Expo SDK 54 dành cho người chơi và quản trị viên GOAT Sports, đồng bộ từ
`GoatSports-Frontend-Auth`, `GoatSports-Frontend-Admin` và `GoatSports-Frontend-Client`.

Xem [MOBILE_FEATURE_MAP.md](./MOBILE_FEATURE_MAP.md) trước khi đồng bộ chức năng từ các
frontend web. File này ghi rõ chức năng đã có, còn thiếu, route và API tương ứng.

## Chức năng

- Đăng nhập, Google SSO (khi có cấu hình), đăng ký, quên mật khẩu, xác thực OTP và đăng xuất.
- Điều hướng theo vai trò; người chơi có trang chủ, tìm sân, chi tiết sân/khung giờ và đặt sân.
- Lịch sử/chi tiết đơn đặt sân, gửi yêu cầu hủy và theo dõi hoàn tiền.
- Dashboard thống kê người dùng và hồ sơ chủ sân, xu hướng 7 ngày, thời tiết, tỷ lệ duyệt, phân bố khu vực và lịch tháng.
- Quản lý người dùng: tìm/lọc, tạo, xem, sửa, đổi avatar, phân vai trò, đổi mật khẩu và xác thực tài khoản.
- Quản lý hồ sơ chủ sân: tìm/lọc, xem chi tiết/tài liệu, phê duyệt và từ chối.
- Quản lý vai trò: tạo, sửa, kích hoạt/tạm khóa, xóa và gán quyền theo module.
- Nhật ký hệ thống: KPI, phân bố HTTP status, lưu lượng theo giờ, lọc và phân trang.
- Quản trị đơn đặt sân và xử lý yêu cầu hủy/hoàn tiền.
- Thông báo: realtime qua STOMP WebSocket, danh sách phân trang, đánh dấu đã đọc, đánh dấu tất cả và xóa.
- Mã hóa RSA mật khẩu trước khi gửi cho các API Auth/Admin.
- Quản trị cơ sở: đình chỉ/gỡ đình chỉ, kiểm duyệt đánh giá, xử lý báo cáo và khiếu nại.
- Chat công việc theo sân/giải/vé; hộp thư hỗ trợ Owner/Admin, gửi ảnh, tin chưa đọc và tắt thông báo.
- Form hỗ trợ khách hàng, trạng thái không đến, chính sách/ước tính và theo dõi hoàn tiền.
- Scouting thành viên CLB, ghép trận thủ công/đại diện CLB, gắn thẻ/video và bài tuyển người trên bảng tin.

## Clean Architecture

```text
domain              (không phụ thuộc layer nào)
   ↑
application         (ports + use cases + session)
   ↑              ↑
infrastructure    presentation
   ↑              ↑
        composition/app
```

`infrastructure` và `presentation` không import lẫn nhau. `src/composition` là composition root duy nhất nối repository implementation vào use case. Chạy `npm run check:architecture` để kiểm tra quy tắc này tự động.

## Cấu hình môi trường

File `.env` đã được chuyển từ hai web frontend sang tên biến chuẩn Expo. Có thể tạo `.env.local` để ghi đè khi chạy local:

```dotenv
EXPO_PUBLIC_AUTH_API_URL=https://auth.goatsports.click
EXPO_PUBLIC_ADMIN_API_URL=https://admin.goatsports.click
EXPO_PUBLIC_CLIENT_API_URL=https://goatsports.click
EXPO_PUBLIC_API_URL=https://api.goatsports.click
EXPO_PUBLIC_KEYCLOAK_URL=https://keycloak.goatsports.click
EXPO_PUBLIC_KEYCLOAK_REALM=goatsports
EXPO_PUBLIC_KEYCLOAK_CLIENT_ID=goatsports-main
EXPO_PUBLIC_BACKEND_CALLBACK_URL=https://api.goatsports.click/auth-service/callback
EXPO_PUBLIC_FRONTEND_CALLBACK_URL=goatsports://auth/callback
```

Các biến `EXPO_PUBLIC_*` được đóng gói vào ứng dụng và không được dùng để chứa secret/private key.

Mặc định iOS/web dùng `http://localhost:7070`; Android Emulator dùng `http://10.0.2.2:7070`. Thiết bị thật phải dùng IP LAN hoặc API HTTPS có thể truy cập từ điện thoại.

## Chạy dự án

```bash
npm install
npm run check
npm run android
```

Backend hiện dùng cookie phiên giống các web gốc, vì vậy mọi request đều gửi với `credentials: include` và tự refresh một lần khi gặp HTTP 401. Trên native, `accessToken` và `refreshToken` còn được lấy từ `Set-Cookie`, lưu mã hóa bằng `expo-secure-store` rồi gắn lại vào request. Cách này giữ phiên ổn định khi Android Emulator gọi `10.0.2.2` nhưng backend local phát cookie cho `localhost`.

Google trên APK cần thêm bước chuyển phiên từ trình duyệt sang ứng dụng. Cấu hình
URL và mở được callback chưa đủ để APK nhận cookie đăng nhập. Ba frontend web
chỉ khai báo luồng cookie trình duyệt; chưa tìm thấy hợp đồng đổi mã cho mobile.
Xem [đối chiếu và hợp đồng cần xác nhận](./docs/google-login-native.md).
# GoatSports-Mobile
