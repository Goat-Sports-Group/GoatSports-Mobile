# Đăng nhập Google trên APK

Đối chiếu ngày 2026-10-20 với ba frontend trong `E:\FE`. Luồng hiện tại của mobile
chưa có bước chuyển phiên từ trình duyệt sang ứng dụng. Việc mở được
`goatsports://auth/callback` chưa chứng minh APK đã nhận được phiên đăng nhập.

## Kết nối tìm thấy trong ba frontend

| Dự án | Mã nguồn | Cách hoạt động |
| --- | --- | --- |
| Frontend-Auth | `src/app/presentation/pages/sign-in/sign-in.component.ts`, hàm `loginWithGoogle` | Mở Keycloak với `response_type=code`, `redirect_uri=environment.backendCallbackUrl`, `state` là URL frontend cần quay về. |
| Frontend-Auth | `src/app/infrastructure/api/auth.api.ts` | Đăng nhập và refresh dùng cookie với `withCredentials: true`; API trả về `User`, không có hợp đồng trao đổi mã dành cho mobile. |
| Frontend-Admin | `src/app/presentation/interceptors/api.interceptor.ts` | Gắn `withCredentials: true`, refresh một lần khi gặp 401 rồi phát lại request. |
| Frontend-Client | `src/app/presentation/interceptors/api.interceptor.ts` | Cùng cơ chế cookie và refresh; `AuthService.loadSession` kiểm tra người dùng khi mở trang. |

Các API phiên đã được xác nhận từ source:

- `GET /auth-service/api/v1/auth/me`
- `GET /auth-service/api/v1/auth/refresh`
- `POST /auth-service/api/v1/auth/login`
- `POST /auth-service/api/v1/auth/logout`

Google quay về `/auth-service/callback`. Handler của URL này thuộc backend,
không nằm trong ba frontend. Không tìm thấy API chuyển phiên trình duyệt sang
mobile trong các kết nối được khai báo tại ba frontend.

## Điểm thiếu trên mobile

`HttpAuthRepository.getGoogleLoginUrl()` dùng cùng luồng web nhưng đặt `state` là
`goatsports://auth/callback`. Sau khi app được mở lại, cả `LoginScreen` và
`AuthCallbackScreen` chỉ gọi `session.reload()` để lấy `/auth/me`.

`openAuthSessionAsync` trả kết quả và URL callback. Mobile không nhận `Set-Cookie`
của request mà trình duyệt đã gửi tới backend callback. `NativeSessionCookieStore`
chỉ lưu được cookie từ response của `HttpClient` trong app. Các request web dùng
`withCredentials` không bổ sung được bước chuyển phiên này cho APK.

Chưa có log `/auth/me` của điện thoại bị lỗi, nên chưa khẳng định đây là nguyên
nhân duy nhất của lần lỗi trong ảnh. Đây là điểm thiếu đã xác định trong source;
cần kiểm thử đăng nhập Google thực tế sau khi có hợp đồng chuyển phiên.

## Hợp đồng backend cần bổ sung hoặc xác nhận

Luồng dưới đây là **đề xuất**, chưa phải API đã có và chưa được gọi từ mobile:

1. Khi bắt đầu Google trên mobile, tạo giao dịch đăng nhập gắn với `state` và
   PKCE challenge của app; giữ backend callback đang đăng ký với Keycloak.
2. Backend callback xác thực tài khoản, thực hiện quy tắc tạo/cập nhật người dùng
   và kiểm tra tài khoản bị khóa như luồng web hiện có.
3. Với giao dịch mobile, backend trả về app một mã dùng một lần, có hạn ngắn,
   gắn với giao dịch. Không gửi access/refresh token qua URL callback.
4. App đổi mã và PKCE verifier qua API HTTPS. Response thành công trả về `User`
   và `Set-Cookie` cho `accessToken`/`refreshToken`, tương tự đăng nhập mật khẩu.
   `HttpClient` hiện có sẽ lưu cookie vào SecureStore.
5. App xác nhận `/auth/me`, sau đó điều hướng theo vai trò và đường dẫn quay lại.

Cần xác nhận endpoint, DTO bắt đầu/đổi mã, tên tham số callback, thời hạn mã và
response khi tài khoản bị khóa trước khi nối luồng này vào mobile. Các thay đổi
hiển thị lỗi và giao diện tối không thay thế bước chuyển phiên.
