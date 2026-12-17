# Kiểm thử QR check-in trên Android — 17/12/2026

**Kết quả:** bộ đọc QR qua camera hoạt động và gửi nội dung vé đến API thật.
Vé demo `GSVNOHU5` trả **“Mã QR đã hết hạn.”** giống API web; đây không phải
lỗi không đọc được QR. Chưa xác nhận được toàn bộ luồng nhận sân thành công
bằng một vé QR còn hiệu lực trong lượt kiểm này.

## Môi trường và cách kiểm

- Android Emulator `Medium_Phone`, Android 12/API 31, x86_64; Expo Go SDK 54.
- Đăng nhập chủ sân bằng tài khoản demo trong tài liệu người dùng cung cấp.
  Đọc dữ liệu từ `https://api.goatsports.click`, đối chiếu web Admin đã deploy.
- Vẽ ảnh QR từ **đúng `qrCode` của vé** do API trả về; dùng nguồn camera
  `imagefile` của emulator để CameraView đọc ảnh. Không gọi giả
  `onBarcodeScanned`, không thay nội dung phản hồi API, không sửa backend.
- Camera VirtualScene ban đầu bị đen và báo timestamp không tăng; camera mặc
  định Android cũng gặp lỗi. Đã đổi nguồn camera khi khởi động emulator để kiểm
  bộ đọc native. Cần căn ảnh đầu vào để toàn bộ mã nằm trong khung camera.

## Kết quả quan sát

| Trường hợp | Kết quả |
| --- | --- |
| Camera đọc QR thật của `GSVNOHU5` | API trả “Mã QR đã hết hạn.”; camera dừng, có thể mở lại |
| Đối chiếu cùng QR qua API với phiên web | `POST /owner/check-ins/lookup` trả HTTP 400, cùng thông báo hết hạn |
| Quét QR chứa chuỗi không phải vé | Hiện “Mã QR không hợp lệ hoặc đã bị thay đổi.”; không mở xác nhận nhận sân |
| Quét lại sau lỗi | Đọc được mã mới; không bị kẹt cờ đã quét |
| Từ chối quyền camera | Hiện hướng dẫn quyền; vẫn chuyển sang nhập mã đặt sân được |
| Android không cho hỏi lại quyền | Sau sửa, hiện **Mở cài đặt camera**; bấm mở đúng trang thông tin ứng dụng Android |
| Bật Camera trong Cài đặt rồi về app | Không cần cài lại/reload bundle; mở lại camera được, `dumpsys media.camera` xác nhận có client Expo |
| Chuyển sang Lịch sử | Camera được giải phóng; `dumpsys` không còn client Expo |
| Đưa app về nền rồi quay lại | Camera được giải phóng và giữ trạng thái dừng khi quay lại |
| Đọc xong QR lỗi | Camera được giải phóng, có thể bấm mở để quét lần tiếp theo |
| Nhập mã `GSVNOHU5` dự phòng | Mở đúng sân, khách, ngày giờ; tổng 450.000đ, cọc 135.000đ, còn chưa thanh toán 0đ |
| Vé đã dùng | Hiện cảnh báo đã nhận sân trước đó; nút xác nhận có `enabled=false` trong cây giao diện Android |

Vé `GSVNOHU5` là đơn 17/12/2026, 16:00–17:00, đã hoàn tất. Kiểm vào khoảng
22:23–22:31 giờ Việt Nam. Các vé QR thực tế tìm được trong lượt kiểm này đều đã
hết hạn; các đơn tương lai được đọc để tìm mẫu chưa cung cấp QR dùng được.

## Phần đã sửa trong Mobile

`src/presentation/screens/owner/owner-check-in-screen.tsx`:

- Xử lý `canAskAgain=false` bằng nút mở Cài đặt và hướng dẫn bật quyền Máy ảnh.
- Đọc lại quyền khi mở màn hình/quay về app và trước khi mở camera.
- Dừng camera khi app ra nền, ngoài việc dừng khi đổi màn hình hoặc đọc xong vé.

`npm run check`, `npm run lint`, `npm run test:contracts` và `git diff --check`
đều đạt. Không thêm thư viện, không thay API hoặc cấu trúc QR.

Đã tổng hợp **12 kiểm tra Android đạt** trong `result-summary.json`. Đối chiếu
hash 3.402 file và trạng thái Git của các repo ngoài Mobile: không thay đổi.
Sau kiểm đã khởi động lại emulator bằng các tùy chọn ban đầu, bỏ nguồn ảnh thử,
giữ quyền camera được cấp và đưa app về màn hình check-in của chủ sân.

## Phạm vi còn chưa kiểm chứng

- Chưa thử camera điện thoại thật: lấy nét, ánh sáng, rung và từng hãng máy.
- Chưa thử xác nhận nhận sân thành công bằng vé QR còn hiệu lực. Không tạo đơn,
  thu tiền, tạo thanh toán hay gửi `POST /owner/check-ins` trên dữ liệu thật.
- Kết quả này chứng minh camera → giải mã → tra cứu → xử lý phản hồi và quyền;
  không được xem là bằng chứng toàn bộ giao dịch check-in đã hoàn tất.

Ảnh, cây giao diện, phản hồi đối chiếu đã loại nội dung QR và kết quả kiểm nằm ở
`.expo/verification/android-qr-check-in-2026-12-17/` (được gitignore). Không ghi
mật khẩu hay token đăng nhập vào tài liệu này. Chỉ sửa source/tài liệu Mobile.
