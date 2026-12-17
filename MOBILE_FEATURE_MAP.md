# GOAT Sports Mobile — Feature Map

> Cập nhật lần cuối: 2026-12-17. Đây là điểm bắt đầu khi đồng bộ tính năng từ
> `GoatSports-Frontend-Auth`, `GoatSports-Frontend-Admin` và `GoatSports-Frontend-Client`.
> Bảng này ghi nhận trạng thái tại phiên bản đã đối chiếu. Khi FE thay đổi, cần đọc lại
> route, UI và API liên quan; riêng nhãn `Đã có` không chứng minh mobile đã theo kịp FE.
> Xem đối chiếu từng nhóm chức năng tại [MOBILE_PARITY_AUDIT.md](./MOBILE_PARITY_AUDIT.md).

## Camera QR check-in Android — bổ sung 2026-12-17

- Camera native trên Emulator đã đọc QR vé thật và gọi API: vé hết hạn/mã sai
  được báo đúng, có thể quét lại; nhập mã dự phòng vẫn khóa vé đã dùng.
- Bổ sung **Mở cài đặt camera** khi quyền không thể hỏi lại, cập nhật quyền khi
  quay về app và dừng camera khi app ra nền. Đã kiểm bật quyền lại và giải phóng
  camera khi đổi tab/ra nền. Check/lint/contracts đạt.
- Chưa thử điện thoại thật hoặc xác nhận nhận sân thành công bằng QR còn hạn.
  Chi tiết: [biên bản QR Android](./ANDROID_QR_CHECKIN_TEST_2026-12-17.md).

## Lịch chọn ngày trên Android — bổ sung 2026-12-17

- Thay ô gõ ngày trong bộ lọc chủ sân/Admin bằng `DateField`: chọn ngày/tháng/năm,
  Hôm nay, xóa ngày tùy chọn, chặn khoảng ngược; hiển thị DD/MM/YYYY và giữ ISO
  cho API. Theme xanh sáng/tối, không bật bàn phím khi chọn ngày.
- Áp dụng cả lịch sử check-in, quy tắc giá, form và lịch giải đấu, bài tuyển người,
  ngày/giờ hoạt động CLB. Các giờ liên quan có bộ chọn giờ/phút bằng chạm.
- Ngày lọc đơn Admin ở trước phần báo cáo. Lịch trong bảng lọc/form giữ được bảng
  đang mở; đóng/Back không chọn ngày mới, ngày bắt buộc không có Xóa.
- Đã đăng nhập web deploy và đối chiếu Android thật: cùng khoảng 17/12 có 23 đơn
  chủ sân, 960 đơn Admin; kiểm ngày nhuận, theme tối, min/max, xóa lọc và form lồng.
  Check/lint/contracts và export Android đạt. Đợt này chỉ tập trung Android.

Chi tiết tại mục đầu [MOBILE_PARITY_AUDIT.md](./MOBILE_PARITY_AUDIT.md).

## Đối soát vé, đơn Admin và doanh thu — 2026-12-17

Đối chiếu lại source ba FE và web deploy bằng tài khoản demo, không dựa lịch sử
commit. 1.207 file tham chiếu của ba FE khớp mốc 14/12. Chỉ sửa Mobile.

- Check-in có hai tab Đối soát/Lịch sử; tách Mã đặt sân/Mã QR như web. Kết quả
  mở bảng Thông tin nhận sân với cơ sở, khung giờ, khách, tổng/cọc/dư nợ và từng
  giao dịch. Cảnh báo và nút cố định ở cuối bảng, nội dung cuộn trên màn nhỏ.
- Hết nợ: Xác nhận nhận sân. Còn nợ: Đã thu tiền mặt · Nhận sân / Chuyển khoản
  payOS. Vé không hợp lệ khóa cả UI/handler; giữ bằng chứng lookup, chặn bấm lặp,
  hủy QR còn treo trước thu cash, đợi server xác nhận tiền online. Camera/polling
  dừng khi rời màn/đóng bảng.
- Đơn hôm nay tải hết trang size 20, cùng thứ tự giờ/sân/mã như web, xem trước 5
  và mở tất cả theo đúng ngày. Lịch sử tự tải, phân trang, mở chi tiết, dịch nhãn
  phương thức và tách tải/lỗi/rỗng. Khách vãng lai phát hành vé trước đối soát.
- Admin dùng đúng DTO đơn của web: khách, tổng/đã thu, cọc/dư nợ, phương thức/ngày/
  trạng thái thanh toán và QR. Chi tiết chủ sân không thu lại khoản đã thanh toán.
  Thu gọn bộ lọc/báo cáo ở cả hai danh sách; menu theo nhóm/thứ tự web.
- Thống kê user Admin lấy từ API tổng hợp như web, không đếm trang đầu; có nhóm
  Đã khóa. Tìm tên/email/username, về trang đầu, debounce và bỏ phản hồi cũ.
- Doanh thu tự tải, mặc định trọn tháng và có Hôm nay/Tuần/Tháng/Quý/Năm; tổng
  xác nhận gồm ròng giải đấu. Xuất dùng bộ lọc đã áp dụng, kiểm ngày và 366 ngày;
  chi tiết ngày/giờ/giao dịch mở khi cần để gọn trên mobile.
- Đã rà 14 màn Owner, 20 Admin, 22 Player qua backend thật ở 390 px sáng/320 px
  tối, 4 form Auth; đối chiếu vé GSVNOHU5 và tổng doanh thu với web deploy.
  14 ca UI fixture cùng check/lint/contracts đạt, export Android/iOS/web 137 route.
  Android Expo Go kiểm Admin, nhận sân/lịch sử/thanh toán và kỳ doanh thu chủ sân;
  đã trả ứng dụng về Tổng quan chủ sân. 3.394 file ngoài Mobile không đổi.

Chi tiết bằng chứng và giới hạn ở đầu [Parity Audit](./MOBILE_PARITY_AUDIT.md).
`/owner-applications/me` của Player vẫn có lỗi backend 503; Google native vẫn
theo giới hạn hợp đồng đã ghi trong `docs/google-login-native.md`.

## Phân quyền và giao diện điện thoại — 2026-12-14

Đọc lại source ba FE và so SHA-256 với mốc 06/12: toàn bộ 1.128 file tham chiếu
vẫn khớp. Không suy luận từ lịch sử Git mới. Chỉ sửa Mobile; kiểm chứng 3.402 file
trong 13 thư mục còn lại không đổi, Git status giữ nguyên.

- Đăng nhập chủ sân từ trang/tab người chơi luôn về `/owner`; admin về route quản
  trị được cấp quyền. Guard người chơi chặn cả phiên khôi phục và liên kết trực tiếp.
- Chủ sân có thanh điều hướng 5 mục, trang Quản lý chia nhóm như web, danh sách cơ
  sở và sân thi đấu riêng. Ngân hàng chuyển sang `/owner/banking`, không đi qua Player.
- Tổng quan có cơ sở đang chọn, doanh thu/ngày, số đơn/thanh toán, tình trạng sân từ
  API sân và toàn bộ trang đơn trong ngày; cập nhật khi focus và mỗi 30 giây.
- Lịch thiếu mã sân có nút chọn sân; tra cứu đơn theo slot dùng đúng giới hạn 20
  bản ghi/trang. Danh sách đánh giá tự tải khi mở. Thông báo owner giữ đúng khu quản lý.
- Admin còn 5 tab; Vai trò ở menu. Menu chia nhóm, có icon/mô tả; căn safe area,
  nhãn gọn, giữ theme xanh sáng/tối. Việt hóa trạng thái nghiệp vụ và bộ lọc.
- Link xem sân ngoài của admin dùng trang công khai `/claim/[id]`, không bị guard
  Player chặn; admin không thấy nút đăng ký/làm chủ sân. Tuyển người thiếu `clubId`
  quay về CLB, không gọi API với `undefined`.
- Đã kiểm tra login mới owner/admin trên Android, 14 màn owner và 20 màn admin
  qua mobile web dùng backend thật, 22 đường dẫn player, bố cục 320/390 px và theme
  tối. Xem kết quả và giới hạn ở mục 14/12 trong `MOBILE_PARITY_AUDIT.md`.
- **Còn lỗi backend quan sát được:** `GET /owner-applications/me` của tài khoản
  Player trả 503 khi thử lại. Mobile hiển thị lỗi tải bằng tiếng Việt và nút thử lại,
  không báo nhầm chưa có hồ sơ. Backend và ba FE web không chỉnh sửa.

## Quy ước

- `Đã có`: màn hình mobile và API/use case đã nối thật.
  Trạng thái này mô tả triển khai, không thay thế kiểm thử giao dịch trên thiết bị/backend.
- `Một phần`: dùng được luồng chính nhưng web còn nhánh nâng cao chưa đưa lên mobile.
- `Chưa có`: tồn tại trên web nhưng chưa được triển khai trên mobile.
- Kiến trúc mobile: `domain → application ← infrastructure`, UI nằm ở `presentation`,
  khởi tạo dependency duy nhất tại `src/composition/create-application.ts`.

## Đồng bộ source hiện tại và kiểm thử live — 2026-12-06

Đã rà trực tiếp route/UI/DTO/API của Auth `1ee7a79e`, Admin `7f362356`, Client
`9762ad6b`; không dùng lịch sử commit mới để suy ra độ đồng bộ. Hash trước/sau xác
nhận 1.128 file source/manifest của ba web FE giữ nguyên. Chỉ sửa Mobile.

- Ghép đội yêu cầu đủ từng người theo thể thức; bỏ đại diện cả CLB không có roster.
  Giữ AI/MANUAL và chọn đồng đội từ CLB/bạn bè/đăng tuyển; gửi đúng partnerIds/teammateClubId.
- Thêm `/player/content-moderation`, xem quyết định/trạng thái/lý do, phân trang,
  khiếu nại 10–2.000 ký tự, kết quả và cập nhật từ thông báo. Nút trong bảng tin
  và thông báo cá nhân dẫn tới đúng màn.
- Khách xem 10 bài công khai trang đầu; tương tác chuyển đăng nhập và giữ liên kết.
  `SESSION_REPLACED` được xử lý riêng, không refresh vòng lặp hoặc báo nhầm bị khóa.
- Admin xem ảnh/tệp, khoe trận/giải, tuyển người và bài gốc trong nội dung báo cáo.
  Owner/Admin dùng tên/điện thoại khách online từ server.
- Owner check-in có QR payOS khoản còn lại và xác minh server, hủy khoản chờ trước
  thu tiền mặt; lịch có chi tiết đơn/giải và lối mở, báo cáo giữ cơ sở/khoảng ngày.
- Sửa lỗi phát hiện khi thử live: Đặt sân cho trận đi qua kiểm tra slot và bảng
  xác nhận trước POST; vé chờ cọc polling để nhận hủy bất đồng bộ; vé hủy chưa trả
  cọc hiện 0đ, không ghi Đã cọc. QR cọc và clipboard vẫn ở trong app.

**Live:** Android native `tram.nt242` ↔ Chrome web deploy `an.dk270`, cầu lông đơn,
ghép được **91%**, chấp nhận hai chiều, chọn sân và đồng bộ đơn. Sau sửa đã kiểm
bảng xác nhận chưa tạo đơn; bấm Thanh toán tạo một đơn `GSC7D3S8`, tổng 182.000đ /
cọc 54.600đ / còn 127.400đ; VietQR thật, clipboard native đúng 54600, hủy thành công.
Chrome chủ sân thấy đơn đúng khách; backend trả CANCELLED và slot AVAILABLE.
Ba phiên ghép và hai đơn của toàn đợt đều đã hủy; không chuyển tiền thật.

Check/lint/contracts/diff-check đạt; export Android/iOS/web **133 route**;
**6/6 smoke UI, 46 request giả lập** đạt. Chi tiết ID, ảnh, bằng chứng hash và giới
hạn tại [MOBILE_PARITY_AUDIT.md](./MOBILE_PARITY_AUDIT.md), mục 06/12. Chưa kiểm nhận
cọc bằng tiền thật, check-in/hoàn tiền thật, iOS thật hoặc mọi thể thức qua live.
Các mục 03/11 trở về trước bên dưới là lịch sử; mô tả CLB đại diện cũ đã được thay.

## Thao tác tại bước VietQR giống web — 2026-11-03

Đọc lại Client `booking-create.component.{html,ts,scss}` theo ảnh phản hồi. Mốc
Mobile đầu đợt `4c4110d`; chỉ sửa Mobile, ba FE web giữ nguyên.

- Bỏ Mở trang thanh toán, Kiểm tra thanh toán thủ công và Lưu/chia sẻ QR ở bước
  chờ cọc. Không mở browser/deeplink từ `BookingPayment`, kể cả thiếu ảnh QR.
- Hiện QR, Đang chờ, số tiền chính thức từ booking và Sao chép, hướng dẫn đối
  soát, spinner/đồng hồ và Hủy thanh toán như web. Sao chép dùng `expo-clipboard`
  `~8.0.8` tương thích SDK 54; chép số nguyên chưa định dạng, có phản hồi thành công/lỗi.
- Tiếp tục polling 2 giây/app resume và resolve booking từ server. Chỉ hiện Kiểm
  tra lại khi đã nhận tiền nhưng kết quả giữ sân chưa xác minh xong, đúng nhánh web.
- Hủy có Thanh toán để tiếp tục chờ và Xác nhận hủy. QR vé nhận sân vẫn giữ chức
  năng lưu/chia sẻ; chỉ QR thanh toán cọc ẩn thao tác này.

Đã qua check/lint/contracts, export Android/iOS/web 132 route, 12 ca UI/177 request
mô phỏng và Android Expo Go SDK 54/React Compiler (QR, clipboard native, đúng tập
nút). Không tạo/hủy hoặc thanh toán trên backend thật. Artifact:
`.expo/verification/payment-web-parity-screens`; chi tiết trong Parity Audit.

## Trang chủ và thanh toán cọc theo web — 2026-11-03

Đọc lại ba nguồn Auth `e210c56`, Admin `24bcfff`, Client `552c118`. `git ls-remote`
ngày 03/11 xác nhận cả ba HEAD local vẫn trùng `origin/main`; lần pull cuối trong
reflog là 29/10 lúc 13:39 (Asia/Saigon). Ba FE chỉ được đọc, không fetch/pull,
sửa file/index hoặc commit. Mốc Mobile đầu đợt: `937bd8e`.

- Home dùng thẻ sân đầy đủ như web: ảnh/fallback, yêu thích, khoảng cách, đánh giá
  hoặc Chưa có đánh giá, khu vực, số sân/tiện ích, giá và **Đặt sân**. Cuộn ngang
  tối đa 8 sân; giữ thứ tự AI và lời giải thích, dùng metadata từ venue-service.
  Gợi ý rỗng/lỗi hoặc hydrate lỗi chuyển sang sân gần nhất, không dựng thẻ thiếu dữ liệu.
- Chọn môn theo thứ tự web, có Tất cả môn; phục hồi địa điểm đã lưu hoặc xin GPS,
  chọn lại địa chỉ/ghim. Bán kính dương không bị giới hạn 100 km: trên ngưỡng này
  dùng tìm gần nhất; từ 20.050 km dùng tìm toàn cầu như web. Xem tất cả giữ bộ lọc.
- Thêm lối tắt ghép trận/CLB/giải, mục CLB của tôi, giải mở đăng ký xếp theo hạn,
  hoạt động người theo dõi/bạn bè, lối đăng kèo và xem tất cả. Tải/lỗi/rỗng riêng,
  làm mới khi quay lại Home; thay tài khoản xóa dữ liệu cá nhân cũ. Đăng xuất vẫn
  nằm ở Tài khoản, không đặt thêm ở cuối Home.
- **Thay thế lựa chọn luồng checkout của đợt 30/10**: chọn slot → Xác nhận và
  thanh toán cọc → Thanh toán → VietQR ngay trong cùng bảng. Không bắt chuyển sang
  chi tiết vé rồi bấm thanh toán lần nữa. Hiện tên cơ sở, sân/môn/sức chứa, địa chỉ,
  ngày/thứ, bắt đầu/kết thúc/thời lượng, VietQR/đối soát, tổng tiền, cọc dự kiến 30%
  và còn lại trước POST. Sau tạo đơn, mọi số tiền dùng dữ liệu backend.
- Kiểm lại cơ sở/sân/slot/giá trước POST, khóa thao tác lặp. Giữ đơn đã tạo khi gắn
  kèo hoặc thanh toán lỗi; thử lại không POST thêm đơn. Gắn booking vào kèo trước
  checkout; đồng bộ BOOKED/CANCELLED và giữ ngữ cảnh khi mở vé/kèo.
- QR hỗ trợ cả ảnh `data:image/...` và chuỗi EMV; lưu/chia sẻ QR, đồng hồ giữ chỗ,
  polling và app resume, kiểm tra thủ công, thử lại lỗi thanh toán, xác nhận hủy
  và giải phóng slot. Phân biệt nhận tiền với giữ được sân, tiền về muộn/hoàn,
  chưa xác minh xong, hết hạn/hủy/thất bại; không báo giữ sân chỉ từ payment SUCCEEDED.

Mã nghiệp vụ: `src/application/home-venues.ts`, `booking-checkout.ts`.
UI: `venue-picks.tsx`, `home-community.tsx`, `venue-checkout.tsx`, `booking-payment.tsx`.
Contract mới: `scripts/contracts-home-checkout-2026-11-03.cjs`.
Đã qua check/lint/contracts, export Android/iOS/web 132 route, **23 ca smoke/384
request** và **20 ca hồi quy tìm sân/224 request**. Android Expo Go SDK 54/React
Compiler đã kiểm thẻ Home, chọn lịch, dossier/cọc/còn lại, QR, xác nhận từ server
và mở vé trong experience mô phỏng riêng. Không thay APK hoặc ghi backend thật;
iOS mới kiểm bundle. Chi tiết artifact và giới hạn xem mục cùng ngày trong Parity Audit.

Bổ sung sửa lỗi từ ảnh Home ngày 03/11:

- Các khối lịch cá nhân có `gap: 12`, tách tiêu đề, nút Vé đặt sân của tôi và trạng
  thái rỗng; nhóm sân thường chơi và các lịch có cùng khoảng cách.
- Thiếu GPS không còn chặn API sân: tải danh sách theo môn, không gắn khoảng cách.
  Có tọa độ nhưng không có sân trong bán kính cũng có danh sách khám phá kèm thông
  báo rõ, không gọi đó là sân gần nhất. Đây là bổ sung cho mobile theo phản hồi mới.
- Vị trí dùng cache tối đa 5 phút, GPS High trên Android, giới hạn chờ 12 giây và
  fallback cache có cảnh báo sai số; nút Thử lại GPS không cần mở bản đồ.
- Check/lint/contracts và export web đạt; 7 ca UI/158 request mô phỏng đạt. Android
  đã xác nhận khoảng cách và thẻ GOAT bằng API thật chỉ đọc, không chỉnh GPS hay
  tạo giao dịch. Artifact: `.expo/verification/home-location-fix-screens`.

## Chi tiết sân — bố cục và chức năng theo web, 2026-10-30

Đọc lại Client `552c118` (trùng main remote): `venue-detail.component.{ts,html}`,
`venue-facility-layout-view.component.*`, `booking-create.component.ts` và hợp đồng
review/slot/booking. Ba thư mục FE web chỉ đọc, không sửa/commit.

- Ảnh nằm ngay sau tiêu đề; có vuốt ảnh, ảnh nhỏ, bộ đếm và xem toàn màn hình với
  trước/tiếp/đóng, ảnh lỗi/không có ảnh có dự phòng. Tên, sao kèm số đánh giá hoặc
  chưa có đánh giá, địa chỉ/bản đồ và môn/tiện ích hiển thị dưới ảnh.
- Thay các nút dài xếp dọc bằng nhóm nút biểu tượng: Nhắn tin/Lưu sân/Chia sẻ/Tìm
  bạn chơi. Chia sẻ chứa URL công khai của sân; web có sao chép nếu không hỗ trợ
  share, đóng share sheet không báo lỗi. Nhắn tin giữ subject VENUE/id, không nhắn
  chính chủ, khách đăng nhập rồi trở lại đúng ngày/sân/slot/kèo đang chọn.
- Có thanh đặt sân cố định ở cuối màn hình: Chọn giờ cuộn đến lịch, khi chọn slot
  hiện ngày/giờ/tạm tính và Đặt sân. Giữ ref cuộn cả khi loading để tránh mất ref
  trên web preview. Lối mở GOAT AI chuyển lên tiêu đề riêng ở chi tiết sân, tránh
  launcher nổi che nút đặt sân hoặc tab đánh giá; các màn khác giữ widget hiện có.
- Tổng quan/sơ đồ/đánh giá nằm trước lịch đặt. Mô tả, toàn bộ nhóm tiện ích cơ bản
  (gộp WC), số sân/giờ mở cửa, điện thoại/email/chỉ đường và chính sách hoàn tiền.
  Sơ đồ rộng có thể vuốt ngang, chữ lớn hơn và trạng thái hoạt động/bảo trì/tạm ngưng.
- Chọn ngày bằng 5 ngày nhanh hoặc lịch, từ hôm nay đến 30 ngày tới. Thẻ sân con có
  môn/sức chứa/trạng thái; sân ngưng bị khóa. Khung giờ chia sáng/chiều/tối, phân biệt
  đã qua/đã đặt/giữ chỗ/bảo trì/giải đấu, làm mới và retry khi lỗi; phản hồi cũ không
  ghi đè sân/ngày mới. Tự cập nhật thời gian mỗi 30 giây, không giữ slot đã qua.
- Tóm tắt ngày, sân, giờ, đơn giá, thời lượng và tạm tính theo số giờ thực tế. Xác nhận
  trước tạo đơn, đọc lại lịch/giá trước POST; slot bị chiếm hoặc thay giá/giờ yêu cầu
  chọn lại. Có khóa nhấn lặp; chuyển tiếp sang chi tiết đơn để dùng luồng cọc/QR và
  thanh toán hiện có. Giữ `matchmakingSessionId`; số tiền trong đơn do backend trả.
- Đánh giá đọc đủ metadata phân trang (không đoán còn trang từ số dòng), giữ trang
  đã tải khi chuyển tab/lỗi tải thêm, retry rõ ràng. Ghi đánh giá tiếp tục tại vé đã
  chơi, theo luồng hiện có. Dữ liệu venue có các danh sách null vẫn hiển thị được.

Kiểm tra hợp đồng mới tại `scripts/contracts-venue-detail-ui-2026-10-30.cjs`;
typecheck/kiến trúc/lint và export Android/iOS/web. Smoke mới **22/22, 196 yêu cầu
API giả lập**; hồi quy **12/12, 123 mock requests**. Artifact tại
`.expo/verification/venue-detail-ui-2026-10-30`, `venue-detail-ui-screens` và
`venue-detail-parity-regression`. Các thao tác ghi dùng fixture, chưa kiểm giao dịch
backend thật; iOS kiểm bundle, không thay APK đang cài.

Android Expo Go SDK 54 bật React Compiler đã kiểm trực tiếp: nhóm nút mới, gallery/
toàn màn hình, favorite, cuộn từ footer đến lịch, calendar, sân/slot, xác nhận tạm tính
2 giờ, sơ đồ, review và chuyển sang vé sau POST giả lập. Nút AI ở tiêu đề đã kiểm
không che tab đánh giá/footer. Ảnh native và `native-result.json` nằm cùng thư mục
`venue-detail-ui-screens`; phiên preview dùng storage/session/WebSocket/HTTP cô lập.

## Tìm sân theo luồng web — 2026-10-30

Đối chiếu lại Client `552c118`, `venue-search.component.{ts,html,scss}`,
`venue-card.component.{ts,html}` và `venue-search.api.ts`; ba FE web chỉ đọc.
Mobile trước đó đã có API tìm sân nhưng các nút phụ chiếm phần lớn màn hình,
thiếu sắp xếp, yêu thích và nhiều thông tin trên thẻ sân.

- Gom từ khóa, môn và ba thao tác Bộ lọc/Gần tôi/Bản đồ vào một khối gọn.
  Danh sách xuất hiện ngay sau phần tìm kiếm; menu thêm chứa sân ngoài hệ thống,
  đề xuất sân, sân đã lưu và tải lại. Bộ lọc mở trong panel riêng, hủy không áp dụng.
- Có tỉnh/thành phố, quận/huyện/phường, giá từ/đến, đánh giá tối thiểu và bán kính
  khi có tọa độ. Kiểm tra giá/rating/radius trước gọi API. GPS áp dụng ngay,
  bỏ vị trí vẫn giữ các điều kiện khác; tìm theo vùng bản đồ bỏ giới hạn radius.
- Giữ từ khóa, môn, giá, rating, tọa độ/bán kính/vùng, trang và sắp xếp trong URL;
  reload/đăng nhập từ nút yêu thích khôi phục bộ lọc. Lỗi có thử lại, rỗng có xóa lọc;
  bỏ qua phản hồi tìm kiếm cũ. Phân trang 12 sân, đổi điều kiện trở về trang đầu.
- Ba cách sắp xếp Độ gần nhất/Đánh giá cao/Giá thấp nhất áp dụng trên trang kết quả
  hiện tại, đúng với web; API chưa có trường sắp xếp toàn bộ danh sách. Khoảng cách
  và giá chưa biết được xếp cuối; giá 0 và tọa độ 0 vẫn hợp lệ.
- Thẻ sân có ảnh/fallback, lưu yêu thích, khoảng cách nếu có, sao kèm số đánh giá
  hoặc nhãn chưa có đánh giá, địa chỉ, giờ mở cửa, môn, số sân, tiện ích và Đặt sân.
  Giá chưa có hiển thị Liên hệ. Xem nhanh trong panel có chỉ đường/gọi sân;
  lưu/bỏ lưu đồng bộ với danh sách, chặn nhấn lặp và phản hồi trạng thái cũ.
- Bản đồ native căn theo kết quả/GPS, có tâm và vòng bán kính, ghim sân và chọn xem
  nhanh. Đọc lại biên sau camera ổn định để nút tìm trong vùng dùng được ngay,
  kể cả khi map provider không phát region-complete cho thay đổi camera tự động.
  Sân ngoài hệ thống giới hạn vùng tối đa 3 độ, có xem thông tin, nhu cầu đặt online,
  liên hệ/tìm người chơi và hồ sơ claim. Web preview mở Google Maps và danh sách sân
  ngoài hệ thống; không hiển thị nút tìm vùng tương tác khi không có bản đồ native.

Kiểm tra: hợp đồng tìm sân/adapter, typecheck, kiến trúc, lint và export Android/iOS/web.
Smoke giao diện mới: **20/20 tình huống, 221 yêu cầu API giả lập**, gồm URL, lọc, GPS,
sắp xếp, phân trang, yêu thích/đăng nhập, lỗi/thử lại, phản hồi chậm và sân ngoài.
Hồi quy **12/12, 125 mock requests**, gồm form đề xuất Plus Code từ menu mới và
chọn sân cho bài tuyển người. Android Expo Go SDK 54/React Compiler đã kiểm trực
tiếp bố cục, favorite/xem nhanh, sort, lọc giá/rating, map, tìm trong vùng và xóa lọc.
Không thay APK đang cài; iOS kiểm bundle, chưa kiểm giao dịch backend thật.
Artifact nằm trong `.expo/verification/venue-search-ui-2026-10-30` và
`venue-search-ui-screens`; chỉ dùng fixture HTTP/session/WebSocket khi thử thao tác ghi.

## AI ghép trận theo luồng web — 2026-10-30

Nguồn Client vẫn là `552c118`, đã xác minh lại `origin/main`; web chỉ đọc. Mobile cũ
đã nối API nhưng form một trang chưa tương ứng luồng thiết lập của web, còn bắt buộc
hồ sơ, chênh ELO cố định và thiếu `teammateClubId` khi chọn đồng đội từ CLB.

- Chia thiết lập thành 3 bước cho đánh đơn, 4 bước khi có đồng đội: Môn & hình thức,
  Đồng đội (nếu cần), Thời gian & nơi chơi, Tiêu chí ghép. Có tiến độ, tóm tắt,
  quay lại/đi tiếp và kiểm tra dữ liệu từng bước; đổi bước đưa nội dung về đầu màn hình.
- Chọn ngày bằng lịch và chọn giờ trong panel. Ưu tiên lịch rảnh còn tới từ hồ sơ;
  không có hồ sơ dùng ngày mai, mức Trung bình/ELO 1200 và cho chọn trình độ như web.
  Có hồ sơ thì khóa trình độ/ELO theo hồ sơ; chỉnh được phong cách và chênh ELO 0–2000.
- Chọn GPS hoặc địa chỉ/ghim, phạm vi 2–50 km. Vị trí ghép trận không thay vị trí
  gợi ý sân đã lưu ở Home; chỉ xin GPS khi tìm mà chưa có nơi chơi.
- Đồng đội từ bạn bè/CLB có thể giữ lựa chọn khi đổi nguồn; gửi đúng `partnerIds`
  và `teammateClubId`, đại diện CLB chỉ gửi `clubId`. Thiếu người mở composer Cộng đồng
  với đúng môn/hình thức. Lịch trùng trận đã chốt được cảnh báo với khoảng đệm 1 giờ.
- Đưa giải thích AI xuống dưới thiết lập, tên 7 tiêu chí bằng tiếng Việt, hỗ trợ
  khóa trọng số camelCase/snake_case. Hàng chờ có thời gian tìm, giờ/môn/đội từ server,
  danh sách đối thủ thủ công và dừng tìm; bỏ phản hồi cũ sau thao tác hàng chờ.
- Ghép kèo gần đây có trạng thái tiếng Việt, lỗi/thử lại/phân trang; kèo khôi phục
  nằm trong danh sách, mở chi tiết để tiếp tục đặt sân/kết quả. Giữ luồng sân ngoài,
  cọc/vé/chat/kết quả hiện có; không thay thuật toán hoặc huấn luyện mô hình backend.

Helper kiểm tra/payload: `src/application/matchmaking-setup.ts`; UI dùng
`components/matchmaking-setup.tsx`, `match-schedule-fields.tsx` và screen hiện có.
Kết quả kiểm chứng và giới hạn ghi tại phần AI ghép trận trong Parity Audit.

Đã qua check/lint/contracts, export Android/iOS/web 132 route, 17 ca smoke mới
(223 request) và 12 ca hồi quy (122 request), không lỗi JS/thiếu fixture. Android
đã xem đủ ba bước, calendar/giờ, hồ sơ/ELO, queue/dừng trong experience giả lập riêng.
iOS mới kiểm tra bundle; không ghi backend thật hoặc cài thay APK đang dùng.

## Bảng tin và tuyển thành viên CLB — 2026-10-30

Mốc mobile trước đợt này: `f2c46c3`. Đã đọc lại Feature Map, Parity Audit, route và
các hợp đồng liên quan của ba FE. Auth `e210c56`, Admin `24bcfff`, Client `552c118`
vẫn là HEAD mới nhất trên `origin/main`, xác minh bằng `git ls-remote` ngày 30/10.
Reflog cho biết lần pull gần nhất của cả ba là ngày 29/10 lúc 13:39 (Asia/Saigon).
Không fetch/pull, sửa file, index hoặc commit trong ba thư mục web.

| Nhóm | Loại | Bổ sung trên mobile |
| --- | --- | --- |
| Thẻ trận/giải ở bảng tin | Sửa thiếu dữ liệu | Giữ đầy đủ `highlight.subtitle` từ server: thứ/ngày/giờ bắt đầu–kết thúc/sân; trạng thái kết quả, VS hoặc tỷ số kể cả 0, bên thắng, độ phù hợp/thống kê, tên CLB và người được gắn thẻ |
| Bố cục bảng tin | Cập nhật | Tên/avatar tác giả, thời gian đăng/quyền riêng tư/đã sửa, tiêu đề ngoài thẻ nền xanh đậm, số thích/bình luận/chia sẻ và hàng 4 thao tác; menu chứa sửa/xóa/báo cáo/chặn/chia sẻ liên kết; bộ lọc chủ đề thu vào panel, lối tắt cá nhân cuộn ngang |
| Chi tiết và bài chia sẻ | Cập nhật | Mở bài từ feed/deep link vẫn thấy đủ thẻ trận/giải/media/tuyển người; bài chia sẻ có tác giả và nội dung gốc, mở được bài gốc; nguồn không còn hiển thị có giải thích, chỉ nguồn công khai có nút chia sẻ; tăng số chia sẻ, sửa/xóa lời dẫn, bỏ lưu trong tab Đã lưu loại bài khỏi danh sách |
| Tuyển người và kết nối | Bổ sung | Mở composer tuyển người ngay trên bảng tin, xem/tạo Kèo của tôi, nhắn tin đúng người đăng kèo; gửi/chấp nhận kết bạn trên thẻ và đồng bộ nút ở các bài cùng tác giả; giữ chỉ đường/đặt sân/chọn CLB hiện có |
| Soạn bài | Sửa luồng | Đăng/sửa bài chỉ có ảnh/video hoặc kèo không cần lời dẫn; sửa bài chia sẻ chỉ cho đổi lời dẫn/riêng tư; API gửi `content: null` nếu trống; giới hạn 5000 ký tự, 10 tệp, 30 người và 1000 ký tự cho bình luận |
| Tải dữ liệu | Sửa lỗi | Phân biệt đang tải/lỗi/rỗng; thử lại đúng trang, gộp trang không trùng; bỏ phản hồi cũ khi đổi lọc/bài, không tải lại feed toàn bộ chỉ vì hồ sơ môn vừa tải xong; Môn của tôi chưa có hồ sơ hướng tới thêm môn, không hiển thị nhầm mọi môn; tên tác giả dùng state bất biến để cập nhật đúng với React Compiler |
| Tuyển thành viên CLB | Bổ sung | Panel hồ sơ có lối chơi, số trận, thắng–hòa–thua, tỷ lệ thắng từ 0–1, lịch rảnh và phạm vi di chuyển; ghi chú tối đa 280 ký tự; hồ sơ ẩn không có nút mời/thêm theo dõi, vẫn quản lý được bản theo dõi có sẵn; nhãn lời mời tiếng Việt và tải lỗi/thử lại |

Kiểm chứng: check/lint/contracts; export Android/iOS/web 132 route; 22 nhóm smoke
Edge với 305 request mô phỏng, không lỗi JS/thiếu fixture, gồm 320 px tối và 768 px
sáng. Android emulator với Expo Go SDK 54 đã xác minh tác giả, lịch/sân/VS/97%,
mở chi tiết và menu tác vụ trong experience riêng, mock HTTP/WebSocket và storage.
Chi tiết source và artifact ở phần 30/10 trong `MOBILE_PARITY_AUDIT.md`.
Chưa kiểm thử UI iOS hoặc giao dịch/backend thật; không tạo commit.

## Đồng bộ lần pull mới nhất — 2026-10-29 (lịch sử)

Mốc mobile trước đợt này: `850212d`. Đối chiếu toàn bộ diff từ các snapshot ngày
20/10 đến Auth `e210c56`, Admin `24bcfff`, Client `552c118`. Reflog ghi nhận cả ba
được pull ngày 29/10 lúc 13:39 (Asia/Saigon). `git ls-remote origin refs/heads/main`
xác nhận HEAD của từng thư mục trùng nhánh main trên remote; không fetch/pull,
sửa file hoặc commit trong ba FE.

| Nhóm | Loại | Bổ sung trên mobile |
| --- | --- | --- |
| Xóa tài khoản | Mới | Cài đặt → Đăng nhập & bảo mật: kiểm tra blockers, lối đi xử lý việc dang dở, giải thích 30 ngày, mã email 6 số và gõ `XÓA`, gửi yêu cầu rồi đăng xuất; lỗi kiểm tra không mở bước xác nhận |
| Quyền riêng tư | Mới | `/player/policy?tab=privacy`: dữ liệu, mục đích, người được xem, thời gian lưu, bảo vệ và quyền xóa tài khoản theo nội dung FE Client |
| Phiên đăng nhập | Cập nhật | Nhận `ACCOUNT_BLOCKED`, `ACCOUNT_INACTIVE`, `ACCOUNT_DELETION_PENDING` từ gateway và `SESSION_REVOKED` qua topic riêng; kết thúc phiên, gọi logout/xóa cookie trước khi về trang khách; ngăn kết quả restore/reload cũ khôi phục phiên đã thoát |
| Auth | Cập nhật | Giữ redirect qua đăng ký/OTP/đăng nhập, nhận đích Owner và Admin đúng quyền; Google inactive mở xác thực, giữ redirect; thông báo `accountRestored` khi đăng nhập hủy yêu cầu xóa |
| Thông báo | Cập nhật | `/notifications/since` với `after/afterId`, tải mọi trang khi nối lại/mở lại app, loại trùng và bỏ kết quả sau đổi phiên; không bật toast cho backlog; số chưa đọc lấy lại từ server; REFUND làm mới ngân hàng/khoản hoàn |
| Admin người dùng | Cập nhật | Lọc/nhãn `PENDING_DELETION`, `DELETED`; chi tiết chỉ xem, ẩn thao tác thay đổi tài khoản |
| Sân ngoài hệ thống | Mới | Tìm trong khung bản đồ/khu vực, phân biệt marker, thông tin/điện thoại/chỉ đường/website, nhu cầu muốn đặt online, sân đã nhận quản lý mở cơ sở đối tác |
| Đề xuất sân | Mới | Player gửi tên/môn/địa chỉ/vị trí/điện thoại/ghi chú; định vị địa chỉ và Plus Code, bỏ ghim cũ khi sửa địa chỉ; Android/iOS chọn ghim trên bản đồ |
| Admin sân ngoài | Mới | Tab khu vực nhập OpenStreetMap, preset hoặc tìm địa danh/chọn khung bản đồ native, tiến độ nền và polling, phân trang sân theo khu vực, xác nhận xóa vùng; hàng chờ duyệt/từ chối với sân lân cận; sân tiềm năng, soạn/sao chép/chia sẻ lời mời và ghi lịch sử mời |
| Nhận quản lý sân | Mới | `/claim/[id]` và `/player/claim/[id]` công khai; link đăng ký chủ sân giữ đích hồ sơ; Owner/Player đã đăng nhập mở hồ sơ tương ứng, điền sẵn sân và gửi `claimedExternalVenueId`; Admin đối chiếu vị trí/nhu cầu/hồ sơ nhận trùng |
| Tuyển người | Cập nhật | Chọn/gỡ sân đối tác hoặc sân ngoài, mở composer từ sân, resolve ID qua API, lưu `playerCall.venue`; thẻ bài có sân, chỉ đường và mở đặt sân đối tác |
| Ghép trận sân ngoài | Cập nhật | Chọn sân không bắt buộc court ID, hiển thị liên hệ/chốt sân; tiến trình 5 bước, không cọc/vé/check-in; mở nhập kết quả sau giờ chơi và trong hạn, giải thích điều kiện hai bên cùng tỷ số để tính ELO |
| CLB | Sửa quyền | Quản lý không kỷ luật quản lý khác/chủ CLB/chính mình, không gỡ lệnh cấm do chủ CLB đặt; chủ CLB giữ quyền tương ứng |
| Avatar, nhật ký | Cập nhật | Giữ ảnh xem trước và thử URL trong lúc storage chuyển file; nhãn nghiệp vụ CLB/giải và vai trò workflow hủy sân/hoàn tiền theo FE Admin |

API mới nằm trong `external-venue-repository.ts`, `user-repository.ts` và
`notification-repository.ts`; dependency được khởi tạo ở `create-application.ts`.
Lời mời dùng `EXPO_PUBLIC_CLIENT_API_URL` hiện có, không tự đoán domain.
Web preview chọn vị trí/khu vực bằng geocoding và mở bản đồ ngoài; thao tác ghim/
khung tương tác dùng bản đồ native trên Android/iOS. Các kết quả kiểm chứng đợt này
được ghi tại [MOBILE_PARITY_AUDIT.md](./MOBILE_PARITY_AUDIT.md).

Kiểm chứng: check/lint/contracts thành công; export Android/iOS/web 132 route;
smoke Edge 12 nhóm ca và 119 request giả lập, không lỗi JavaScript. Chưa kiểm thử
các luồng mới với backend/thiết bị native thật. Xem chi tiết và artifact tại Audit.

## Rà lại dữ liệu và thao tác theo web — 29/10/2026

- Vé đặt sân dùng cùng 7 nhóm trạng thái của Client, có số vé, phân trang 12 vé,
  cuống ngày chơi, tên sân/cơ sở, giờ và mã vé. Dòng tiền thể hiện cọc hoặc số tiền
  hoàn theo yêu cầu hủy; không dùng tổng giá sân thay cho cọc/hoàn. Phân biệt mất cọc
  do không đến, hủy không hoàn cọc, chờ hoàn và đã hoàn. Lỗi tải có nút thử lại.
- Chi tiết vé tách tổng tiền sân, cọc và tiền trả tại sân; thông báo hiệu lực QR,
  ngày nhận sân, đặt lại sân, tiến trình hủy/hoàn và phản hồi chủ sân. Có nút nhận/
  thử hoàn tiền, mở ngân hàng kèm đích quay lại vé; tải lại khi trở về và theo dõi
  khoản hoàn đang xử lý. Hủy bằng bảng xác nhận; lý do tối đa 1000 ký tự,
  đánh giá tối đa 2000 ký tự theo web.
- Home có đường dẫn rõ tới toàn bộ vé; sân thường chơi chỉ tính lượt đủ điều kiện
  và đã tới ngày chơi, xếp theo lần chơi gần nhất. Loại lịch hết hạn/giải nháp,
  không lặp booking của kèo AI; thêm việc phản hồi/chọn sân/đặt cọc/nhập tỷ số.
- Chat tải trạng thái online/lần hoạt động gần nhất khi mở phòng và nối lại,
  không lấy sự kiện online của chính người xem làm trạng thái đối phương.
- Duyệt hồ sơ chủ sân của Admin đổi từ workflow cũ sang API `/admin/owner-applications`
  cho xem/duyệt/từ chối, cùng đường dẫn và payload với FE Admin hiện tại.

Phạm vi rà và kết quả kiểm chứng nằm ở phần cuối `MOBILE_PARITY_AUDIT.md`.

## Bổ sung sau khi dò lại cả ba FE — 2026-10-20 (lịch sử)

Nguồn chỉ đọc: Auth `ecc14af`, Admin `de3c6dd`, Client `fc38c63`.
Mốc mobile trước lần rà soát này: `f895f46`. “Mới” và “Cập nhật” ở đây mô tả thay đổi
so với mốc mobile đó, không phải thời điểm chức năng xuất hiện lần đầu trên web.

| Nhóm | Loại thay đổi trên mobile | Nội dung đã nối |
| --- | --- | --- |
| Đăng ký | Cập nhật | Chọn PLAYER/VENUE_OWNER, gửi `accountType`, kiểm tra tên/email/họ tên trước khi mã hóa mật khẩu |
| Giao diện | Mới | Sáng/tối/theo máy, đổi nhanh trên header/Auth, lưu lựa chọn trên thiết bị; dùng nút đổi giao diện trên header trong các màn Cài đặt |
| Xem công khai | Mới | Khách xem Home/sân/CLB/giải/chính sách/hỗ trợ; thao tác riêng cần đăng nhập, giữ đường dẫn và query để quay lại |
| OAuth | Cập nhật | Route `/auth/callback`, kiểm tra lại phiên và chuyển theo vai trò, chuyển trường hợp bị khóa về form khiếu nại |
| Thông báo | Cập nhật | Tất cả/chưa đọc, phân trang, đọc/xóa/đọc tất cả, mở đúng đơn/bài viết/tác giả/CLB/giải/kèo; Owner có `/owner/notifications` riêng |
| Home Player | Mới | Việc cần làm, lời mời bạn bè/CLB/đội, lịch sân–sinh hoạt–giải–kèo sắp tới, sân thường chơi từ lịch sử gần đây, bài tuyển người |
| Danh sách CLB | Cập nhật | Nổi bật theo hồ sơ, lọc môn/tỉnh thành, sắp xếp phù hợp/thành viên/tỷ lệ thắng, yêu cầu chờ duyệt, lịch sinh hoạt có phân trang |
| Hồ sơ CLB | Cập nhật | Ảnh đại diện khi tạo, ảnh đại diện/bìa khi sửa, thư xin tham gia, phân trang hoạt động, chỉ cấp UI quản trị cho thành viên ADMIN đang ACTIVE |
| Bạn bè | Cập nhật | Gợi ý theo môn, hồ sơ thể thao người khác, thu hồi lời mời, hủy kết bạn/chặn/bỏ chặn, mở bài theo tác giả |
| Bảng tin | Cập nhật | Mở bài từ liên kết/thông báo, thống kê và lọc tác giả, lọc môn của tôi, giữ hashtag từ query, chọn riêng tư khi chia sẻ; sửa trang đầu/tiếp theo theo API 0-based của FE Client |
| Giải Player | Cập nhật | Hiển thị điều kiện eligibility; khách đọc được thông tin/lịch/BXH, đăng nhập để đăng ký |
| Ghép trận và cọc | Cập nhật | Thông tin mô hình/trọng số, xem tiếp lịch sử, mở session từ thông báo; gắn đơn với kèo có thử lại, chỉ đồng bộ BOOKED sau khi booking ghi nhận tiền; phân biệt tiền về muộn cần hoàn |
| Chat | Cập nhật | Chụp ảnh gửi tin nhắn; giữ cách đánh số trang riêng theo FE Client và FE Admin/Owner |
| Owner | Cập nhật | Tìm/resolve địa chỉ cho hồ sơ/cơ sở; xem trước báo cáo đơn/doanh thu/hóa đơn PDF; tổng giải và số suất đang giữ từ API summary |
| Nhật ký Admin | Cập nhật | Mở cảnh báo đăng nhập từ notification/deep link và xử lý bằng panel cảnh báo sẵn có |
| Tỷ lệ thắng | Sửa lỗi | API trả tỷ lệ 0–1; CLB/hồ sơ thể thao hiển thị phần trăm đúng |
| Ngân hàng & hoàn tiền | Cập nhật hiển thị | Tài khoản đã liên kết và khoản hoàn xuất hiện trên trang chính; form liên kết chỉ mở khi bấm nút. Bộ chọn ngân hàng dạng dropdown, cuộn đủ danh sách, tìm tên không dấu/mã/BIN và giữ riêng lựa chọn với từ khóa. Trạng thái bằng tiếng Việt, thêm mô tả/ngày hoàn và tự tải lại khi quay vào màn hình |

Phần PDF trên Android/iOS dùng bảng mở/chia sẻ file của thiết bị. Google SSO vẫn cần
cấu hình callback và trao đổi phiên phía backend hoạt động trên thiết bị thật.

## Auth

| Chức năng web                                | Mobile | Route / ghi chú                                                                           |
| -------------------------------------------- | ------ | ----------------------------------------------------------------------------------------- |
| Đăng nhập bằng tài khoản, RSA password       | Đã có  | `/login`                                                                                  |
| Google SSO | Một phần | `/login`, mở trình duyệt/callback; native còn thiếu hợp đồng chuyển phiên từ backend. Xem `docs/google-login-native.md`; không coi mở callback là đăng nhập native hoàn chỉnh. |
| Đăng ký                                      | Đã có  | `/register`                                                                               |
| Xác thực OTP, gửi lại OTP                    | Đã có  | `/verify`                                                                                 |
| Quên/đặt lại mật khẩu                        | Đã có  | `/forgot-password`                                                                        |
| Khôi phục phiên, refresh cookie/token native | Đã có  | `SessionManager`, `NativeSessionCookieStore`                                              |
| Điều hướng theo vai trò                      | Đã có  | `ADMIN → /dashboard`, Owner → `/owner`, Player → `/player/home`; vai trò tùy chỉnh vào trang đầu được cấp quyền, guard cả deep link, tải quyền thực từ `/auth/me` |
| Hiện/ẩn mật khẩu                             | Đã có  | Tự động trên mọi `FormField` có `secureTextEntry`                                         |
| Tài khoản chưa kích hoạt / bị khóa           | Đã có  | `/login`: nhận `ACCOUNT_INACTIVE` và chuyển OTP đúng email; `ACCOUNT_BLOCKED` mở form gửi thư bằng `appealToken` dùng một lần, có validation/trạng thái thành công; hỗ trợ callback Google và xóa token khỏi URL |

## Platform Admin

| Chức năng web                                        | Mobile        | Route / ghi chú                                                                                        |
| ---------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------ |
| Dashboard, thống kê, xu hướng, thời tiết, bản đồ     | Đã có         | `/dashboard`: API stats Auth/Venue/Club, kỳ 7/30/90 ngày, so kỳ trước, tài chính và sức khỏe; `/dashboard/map`: bản đồ/thời tiết/hồ sơ chi tiết |
| Người dùng: danh sách, lọc, tạo, chi tiết            | Đã có         | `/users`, `/users/[id]`; bỏ sửa hồ sơ/avatar người khác theo web mới, sửa hồ sơ cá nhân vẫn ở Player Settings |
| Vai trò, mật khẩu, xác thực, khóa/mở khóa user       | Đã có         | `/users/[id]`; khóa thu hồi phiên theo API admin, liên kết cơ sở theo chủ sân |
| Vai trò và gán quyền                                 | Đã có         | `/roles`, `/roles/[id]`                                                                                |
| Hồ sơ chủ sân: danh sách/chi tiết/duyệt/từ chối      | Đã có         | `/applications`, `/applications/[id]`                                                                  |
| Nhật ký hệ thống, KPI, lọc, phân trang               | Đã có         | `/logs`                                                                                                |
| Thông báo realtime, đọc/xóa                          | Đã có         | `/notifications` (ẩn khỏi tab, mở từ dashboard)                                                        |
| Đơn đặt sân, lọc trạng thái/từ khóa/ngày, phân trang | Đã có         | `/bookings`; đã đổi từ `/bookings/my-history` sang `/admin/bookings`, chi tiết dùng API admin          |
| Xử lý yêu cầu hủy/hoàn tiền                          | Đã có ở Owner | Web hiện cung cấp API này cho chủ sân; admin xem trạng thái, owner duyệt tại `/owner/bookings/[id]`    |
| Export người dùng                                    | Đã bỏ theo web | Web đã bỏ export users; mobile gỡ nút và API cũ, không gọi endpoint không còn được sử dụng |
| Export booking                                       | Đã có         | Admin `/bookings`: lọc cơ sở/sân con, job báo cáo Excel/PDF, polling và tải/chia sẻ; Owner vẫn có báo cáo riêng |
| CRUD permission riêng                                | Đã có         | `/permissions`, mở từ `/roles`; tìm kiếm, phân trang, tạo/sửa/xóa                                      |
| Cơ sở trên nền tảng, đình chỉ/gỡ đình chỉ            | Đã có         | `/platform-venues`; tìm kiếm, lọc ACTIVE/INACTIVE/SUSPENDED, phân trang, lý do 10–500 ký tự            |
| Kiểm duyệt đánh giá cơ sở                            | Đã có         | `/platform-reviews`; lọc sân/sao/trạng thái, ẩn/hiện lại/gỡ, xác nhận trước khi gỡ vĩnh viễn           |
| Kiểm duyệt báo cáo và khiếu nại                      | Đã có         | `/moderation`; hàng đợi/phân trang, ẩn/gỡ/khôi phục/cảnh cáo/bác báo cáo, duyệt/từ chối khiếu nại      |
| Hộp thư hỗ trợ chủ sân                               | Đã có         | `/messages`, `/messages/[id]`; inbox SUPPORT, chờ trả lời/chưa đọc, tham gia phòng hỗ trợ theo ownerId |
| Vai trò quản trị tùy chỉnh và menu theo quyền         | Đã có         | `/admin-menu`; guard trang và menu theo permissions như web; ADMIN mở tất cả, SUPPORT/tri thức AI chỉ ADMIN |
| Tài chính toàn sàn                                   | Đã có         | `/platform-finance`; thu/hoàn/chi, kỳ/trạng thái/từ khóa/người, chi tiết hoàn, nhắc nhận, chi lại khoản hoàn lỗi, báo cáo nền |
| CLB và giải đấu toàn sàn                              | Đã có         | `/platform-community`; lọc môn/tên/trạng thái, phân trang, thành viên CLB chỉ xem |
| Gửi thông báo hệ thống                               | Đã có         | `/broadcasts`; nhóm ALL/PLAYER/VENUE_OWNER, số người nhận, xem trước/xác nhận, khóa idempotency giữ khi thử lại, polling tiến độ |
| Giám sát hệ thống và AI                              | Đã có         | `/system`; dịch vụ/metrics, lưu lượng 1h/24h, sự cố, hạ tầng/consumer lag, công việc nền, AI và cảnh báo đăng nhập thất bại |
| Tri thức trợ lý GOAT AI                               | Đã có         | `/assistant-knowledge`; hàng chờ/bỏ qua/FAQ, duyệt/sửa nháp, nguồn SYSTEM/EXTERNAL/MODEL/NONE, tự học, soạn lại, gỡ FAQ |
| AI hỗ trợ kiểm duyệt                                 | Đã có         | `/platform-reviews`, `/moderation`; nhãn/mức/lý do, lọc đánh giá AI gắn cờ, xem nội dung gốc; quyết định vẫn do quản trị viên |
| Hộp thư khiếu nại tài khoản                          | Đã có         | `/account-appeals`, quyền `GET_USERS`; chưa đọc/tất cả/đã xử lý, phân trang Auth từ 1, mở thư/đọc, phản hồi email kèm tùy chọn xử lý, mở khóa có xác nhận; menu hiển thị số chưa đọc `99+` |
| Thống kê hoạt động cộng đồng                         | Đã có         | `/community-analytics`, quyền `GET_PLATFORM_STATS`; kỳ 7/30/90 ngày, KPI/so kỳ trước, biểu đồ chọn chỉ số/ngày, heatmap 7×24, môn/hashtag/bài viết/thành viên nổi bật, tỷ lệ bài tuyển đủ người |

## Player / Client

| Chức năng web                                          | Mobile   | Route / ghi chú                                                                                                                                                                                                                                                               |
| ------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trang chủ và sân đề xuất                               | Đã có    | `/player/home`                                                                                                                                                                                                                                                                |
| Tìm sân theo từ khóa/môn, phân trang                   | Đã có    | `/player/venues`                                                                                                                                                                                                                                                              |
| Bộ lọc bản đồ/vị trí/bán kính/giá/rating               | Đã có    | Thành phố/quận, khoảng giá, rating, GPS/bán kính và bounds; bản đồ native, liên kết bản đồ trên web                                                                                                                                                                           |
| Chi tiết sân, ảnh, tiện ích, sân con                   | Đã có    | `/player/venues/[id]`                                                                                                                                                                                                                                                         |
| Tổng quan sân, mô tả, bản đồ, chính sách hoàn tiền     | Đã có    | Tab `Tổng quan` trong chi tiết sân                                                                                                                                                                                                                                            |
| Sơ đồ diện tích/tiện ích theo layout chủ sân           | Đã có    | Tab `Sơ đồ tiện ích`, render zones/courts/facilities theo tọa độ                                                                                                                                                                                                              |
| Danh sách đánh giá công khai                           | Đã có    | Tab `Đánh giá` tải từ Venue Service, xem thêm theo trang                                                                                                                                                                                                                      |
| Ảnh sân từ Storage Service                             | Đã có    | Resolve object key thành presigned/public URL trước khi render native image                                                                                                                                                                                                   |
| Chọn ngày, xem slot trống                              | Đã có    | `/player/venues/[id]`                                                                                                                                                                                                                                                         |
| Tạo đơn đặt sân                                        | Đã có    | Từ `/player/venues/[id]`                                                                                                                                                                                                                                                      |
| Thanh toán cọc PayOS và polling                        | Đã có    | Chi tiết đơn: tạo payment/attempt, idempotency như web, QR/browser, polling và kiểm tra khi quay lại app                                                                                                                                                                      |
| Lịch sử đặt sân, lọc, phân trang                       | Đã có    | `/player/bookings`; UPCOMING lọc trên server, NO_SHOW, chờ thanh toán/hoàn tiền, số lượng theo tab, tải lại khi quay về từ chi tiết                                                                                                                                           |
| Vé không đến, chính sách/ước tính hoàn cọc, cọc về trễ | Đã có    | `/player/bookings/[id]`; NO_SHOW không thu khoản còn lại, chính sách từ đơn, ước tính theo mốc giờ và depositPaymentId, polling REFUND_PROCESSING, chuyển đến ngân hàng                                                                                                       |
| Chi tiết vé/đơn, yêu cầu hủy                           | Đã có    | `/player/bookings/[id]`                                                                                                                                                                                                                                                       |
| QR check-in / tải QR                                   | Đã có    | Chi tiết đơn: render QR/dữ liệu ảnh, chia sẻ PNG native, tải trên web                                                                                                                                                                                                         |
| Đánh giá sau booking                                   | Đã có    | Đơn COMPLETED, POST `/venue-service/api/v1/player/reviews` theo web hiện tại                                                                                                                                                                                                  |
| Sân yêu thích                                          | Đã có    | Lưu/bỏ lưu ở chi tiết, danh sách `/player/saved-venues`; cần backend hỗ trợ `/follows/venues/me`                                                                                                                                                                              |
| Thông báo realtime                                     | Đã có    | `/player/notifications`                                                                                                                                                                                                                                                       |
| Xem hồ sơ, đăng xuất                                   | Đã có    | `/player/profile`; Cài đặt có 4 mục theo web, tách Hoạt động/Hỗ trợ và mục chủ sân theo vai trò                                                                                                                                                                                                                                                             |
| Sửa hồ sơ/avatar/mật khẩu                              | Đã có    | `/player/settings?tab=personal` và `?tab=security`; thông tin cá nhân, avatar, đổi/tạo mật khẩu RSA; cập nhật phiên giữ màn hình hiện tại                                                                                                                                                                     |
| Tài khoản ngân hàng/nhận hoàn tiền                     | Đã có    | `/player/banking`; liên kết, mặc định/ngừng dùng, claim refund; RSA + AES-256-GCM như web                                                                                                                                                                                     |
| Hồ sơ môn thể thao                                     | Đã có    | `/player/sports`; CRUD, tọa độ/kỹ năng/vị trí/phong cách, lịch riêng từng ngày, discoverable, lịch sử ELO                                                                                                                                                                     |
| Bạn bè, tìm player, gửi/duyệt lời mời                  | Đã có    | `/player/friends`                                                                                                                                                                                                                                                             |
| Chặn người dùng                                        | Đã có    | `/player/friends?tab=blocked`; chặn/bỏ chặn trong Bạn bè và chat. Route `/player/blocked-users` chuyển hướng về tab Đã chặn, bỏ màn hình trùng. Đã bỏ UI theo dõi người chơi, chuyển sang bạn bè theo web; API follow cũ vẫn giữ để tương thích                                                                                                                                   |
| Chat trực tiếp/nhóm và chat công việc                  | Đã có    | Tạo nhóm, STOMP tin/typing/presence, ảnh, receipt trong message, unread window/cursor/reconnect/mute/xóa/chặn; BUSINESS/SUPPORT. Đối chiếu lại: web chưa có endpoint quản trị nhóm riêng hoặc topic receipt độc lập, không tự tạo API mới |
| Câu lạc bộ                                             | Đã có    | Giữ các luồng quản trị/scouting; thêm tab Album ảnh (upload clubs/gallery, xóa theo quyền), lịch sử trận/giải/phân trang/lọc giải và chia sẻ thành tích |
| Scouting / tuyển thành viên CLB                        | Đã có    | `/player/club-scouting?clubId=...`; chỉ chủ/quản lý CLB hoạt động, lọc bán kính/trình độ/vị trí/ngày, shortlist/ghi chú, quan hệ thành viên, mời/thu hồi lời mời                                                                                                              |
| Giải đấu                                               | Đã có    | Client tìm/lọc, giải đã tham gia, đăng ký cá nhân/đội, mời/thêm/bỏ thành viên, checkout phí, lịch và BXH; chủ sân tổ chức ở `/owner/tournaments`                                                                                                                              |
| AI ghép trận | Đã có | `/player/matchmaking`: AI/MANUAL; mọi đội chọn đủ từng đồng đội từ CLB/bạn bè; partnerIds/teammateClubId; không còn CLB_SIDE. Đặt sân cho trận kiểm tra lại slot và mở bảng xác nhận trước POST. Live cầu lông đơn native ↔ Chrome deploy đạt 91%. |
| Bảng tin, đăng bài, thích bài | Đã có | `/player/feed`: bài/media/mentions/tuyển người/hashtag; khách xem 10 bài công khai trang đầu và đăng nhập để tương tác. Nút Kiểm duyệt nội dung của tôi mở quyết định/khiếu nại cá nhân. |
| Trợ lý GOAT AI                                         | Đã có    | Bong bóng logo nổi trong workspace Player, mở khung chat tại chỗ như web, nằm trên thanh tab; thu nhỏ giữ bản nháp/lịch sử, đóng xóa bản nháp; header/trạng thái/4 gợi ý nhanh, lỗi có nút thử lại; giữ conversationId, nguồn trích dẫn, thẻ dữ liệu/kế hoạch/buổi tập, link và phản hồi. `/player/assistant` vẫn hỗ trợ deep link |
| Gợi ý sân và quyền riêng tư                            | Đã có    | Home: GPS/môn/bán kính, cảnh báo vị trí ước lượng khi sai số >1.500 m; tìm địa chỉ/ghim trên bản đồ native, nhớ lựa chọn trên thiết bị và thử lại tên vị trí một lần; fallback khi AI lỗi; Settings → Bảo mật: bật/tắt cá nhân hóa |
| Trang chính sách/liên hệ/tiêu chuẩn sân                | Đã có    | `/player/policy`; form thật `/player/support` và `/support` công khai từ đăng nhập, 5 chủ đề, validation, điền sẵn tên/email, trạng thái đã gửi và gửi yêu cầu khác                                                                                                           |

## Venue Owner

| Chức năng web                          | Mobile | Route / ghi chú                                                                                                                                    |
| -------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace / dashboard                  | Đã có  | `/owner`, guard VENUE_OWNER, cơ sở/sân con/đơn gần đây, chuyển sang Client                                                                         |
| Tin nhắn khách hàng và hỗ trợ quản trị | Đã có  | `/owner/messages`, `/owner/messages/[id]`; BUSINESS/SUPPORT, mở phòng hỗ trợ, ảnh/typing/cursor/mute/xóa, ngữ cảnh sân/giải/vé                     |
| Tạo/theo dõi hồ sơ, xác minh danh tính | Đã có  | `/owner/applications` và `/player/owner-application`; 4 tài liệu, presigned upload, camera/readiness/liveness, polling, VERIFIED, cleanup bản nháp |
| Cơ sở, ảnh, tiện ích, chính sách hủy   | Đã có  | `/owner/venues/[id]`; hiển thị đình chỉ và lý do từ API                                                                                            |
| Sân con, trạng thái vận hành           | Đã có  | CRUD/toggle active trong chi tiết cơ sở                                                                                                            |
| Sơ đồ mặt bằng                         | Đã có  | `/owner/venues/layout`; chỉnh tọa độ/kích thước items và zones, xem trước bằng form mobile                                                         |
| Lịch, time slot, quy tắc giá           | Đã có  | `/owner/schedule`; CRUD rule, tạo slot, đổi trạng thái/xóa; bảo vệ slot đã đặt hoặc dùng cho giải                                                  |
| Đơn sân, thu tiền còn lại, hoàn tiền   | Đã có  | `/owner/bookings/[id]`; allowedTransitions từ server, CASH/PAYOS, duyệt/từ chối hủy, xác nhận hoàn thủ công                                        |
| Check-in QR/mã đơn, walk-in, lịch sử   | Đã có  | `/owner/check-in`; scanner, eligibility, tiền mặt/online, chọn slot walk-in                                                                        |
| Doanh thu, chỉ số khách hàng, export   | Đã có  | `/owner/revenue`; cơ sở/giải, chỉ số khách, Excel; đơn có hóa đơn PDF                                                                              |
| Tài khoản nhận tiền, số dư, rút tiền   | Đã có  | `/player/banking` khi Owner; balance/withdrawals/withdraw, kiểm tra tài khoản VERIFIED mặc định                                                    |
| Đánh giá sân                           | Đã có  | `/owner/reviews`; lọc cơ sở/sao/ngày, phân trang                                                                                                   |
| Tổ chức giải đấu (web bổ sung)         | Đã có  | `/owner/tournaments`; tạo/sửa/thể thức/eligibility, trạng thái, đội, fixture, kết quả/BXH, đặt/đổi/nhả slot thi đấu                                |
| Báo cáo định kỳ và dự báo nhu cầu      | Đã có  | `/owner/insights`; tuần/tháng/quý/năm, chốt kỳ vừa xong, PDF/XLSX/CSV; dự báo từng giờ với khoảng thấp/trung vị/cao, dự báo nối tiếp và backtest |
| Rút một phần số dư và các khoản thu    | Đã có  | `/player/banking` cho Owner; nhập số tiền, kiểm tra min/số dư/tài khoản mặc định VERIFIED, API gửi `{ amount }`; xem earnings |
| Hủy PayOS cho khách vãng lai           | Đã có  | `/owner/bookings/[id]`; hủy khoản BOOKING_REMAINING còn CREATED/PENDING của khách không có playerId, xác nhận và tải lại đơn |

## API đã nối ở mobile

- Auth: `/auth-service/api/v1/auth/*`
- Support: `/auth-service/api/v1/support/requests`
- Admin users/roles/permissions: `/auth-service/api/v1/admin/*`
- User profile: `/auth-service/api/v1/users/*`
- Owner application workflow: `/venue-service/api/v1/admin/owner-applications`,
  `/workflow-service/api/v1/workflows/owner-applications/*`
- Venues/slots/bookings: `/venue-service/api/v1/venues`,
  `/venue-service/api/v1/venue-courts/*/slots`, `/venue-service/api/v1/bookings/*`
- Notification: `/notification-service/api/v1/notifications/*`
- Audit: `/audit-service/api/v1/logs`
- Storage: `/storage-service/api/v1/files/*`
- Owner: `/venue-service/api/v1/owner/*`, `/venue-service/api/v1/owner-applications/*`
- Payment/banking/refunds/payouts: `/payment-service/api/v1/*`
- Club/tournament: `/club-service/api/v1/clubs/*`, `/club-service/api/v1/tournaments/*`
- Social/chat/follow/block/feed: `/social-service/api/v1/social/*`
- Platform venues/reviews: `/venue-service/api/v1/admin/venues/*`, `/venue-service/api/v1/admin/reviews/*`
- Moderation: `/social-service/api/v1/admin/social/reports/*`, `/social-service/api/v1/admin/social/appeals/*`
- Matchmaking: `/ai-service/api/v1/ai/matchmaking/*` (JSON trực tiếp, không luôn có `data`)
- Export: `/report-service/api/v1/reports/export/*`
- Báo cáo nền Admin: `/report-service/api/v1/reports/exports/*`; báo cáo kỳ Owner: `/reports/owner/periodic`
- Dashboard stats: `/auth-service/api/v1/admin/stats/users`, `/venue-service/api/v1/admin/stats/bookings`, `/club-service/api/v1/admin/stats/community`
- Tài chính Admin: `/payment-service/api/v1/admin/finance/*`
- Cộng đồng Admin: `/club-service/api/v1/admin/clubs`, `/club-service/api/v1/admin/tournaments`
- Broadcast: `/notification-service/api/v1/admin/broadcasts/*`
- Giám sát: `/audit-service/api/v1/admin/system/*`, `/ai-service/api/v1/ai/admin/status`
- Tri thức/trợ lý/gợi ý: `/ai-service/api/v1/ai/assistant-admin/*`, `/chatbot/*`, `/personalization/settings`, `/recommendations/venues`
- Dự báo: `/ai-service/api/v1/ai/demand-forecast/venues/{venueId}`
- Realtime: `/social-service/ws`, `/notification-service/ws`; cookie native, topic user/admin riêng

## Kiểm chứng đợt đồng bộ 2026-10-04

- `npm run check`: TypeScript và ranh giới Clean Architecture.
- `npm run lint`: không cho phép warning.
- `npm run test:contracts`: query lặp ID, response AI trực tiếp, payment idempotency/validation,
  API review/admin, hai kiểu phân trang Spring, ghép trận, RSA/AES-GCM giải mã bằng WebCrypto,
  từ chối ciphertext sửa đổi, STOMP frame phân mảnh/nhiều frame/topic/cleanup.
- Expo export Android và web; artifact kiểm tra trong `.expo/verification` (gitignored).
- Smoke read-only: hai tài khoản cung cấp đăng nhập thành công, đúng PLAYER/VENUE_OWNER.
  Auth sport profiles, bank accounts, social feed và AI status trả 200.
- Backend tại lúc kiểm tra: nhiều GET Venue Owner/Owner Application/Club/Tournament/Refund/Payout
  trả 503; GET `/social/follows/venues/me` trả 400 dù trùng API web.
  Cần kiểm thử lại khi dịch vụ backend sẵn sàng. Chưa thực hiện thanh toán/rút tiền,
  thay đổi tài khoản ngân hàng, gửi hồ sơ hay quét camera trên thiết bị thật.
- Không lưu tài khoản/mật khẩu kiểm thử vào source hoặc thay đổi `.env`.

## Đợt đồng bộ 2026-10-08

- Nguồn đối chiếu: Auth `3e53139`, Admin `fc7ad19`, Client `44388cb`.
  Ba thư mục web chỉ được đọc; thay đổi nằm trong `GoatSports-Mobile`.
- Bổ sung platform venues/reviews/moderation, support form, BUSINESS/SUPPORT chat,
  ảnh/cursor/mute/receipt, UPCOMING/NO_SHOW, chính sách và trạng thái hoàn cọc,
  scouting, MANUAL/CLB matchmaking, mentions/video/playerCall và luồng bạn bè.
- Bản đồ dashboard native bỏ tọa độ không hợp lệ và fit toàn bộ marker khi dữ liệu thay đổi.
- Contract tests chạy bằng HTTP/WebSocket mock, có kiểm tra endpoint/payload/response và
  validation trước request; không gửi yêu cầu hỗ trợ, xử lý báo cáo hay giao dịch lên backend thật.
- `npm run check`, `npm run lint`, `npm run test:contracts`: đều thành công.
- Expo export Android/iOS/web thành công, có 106 route static. Artifact tại
  `.expo/verification/sync-2026-10-08` (gitignored).
- Smoke giao diện bằng Edge/Playwright với toàn bộ API được giả lập: form hỗ trợ công khai,
  gửi thành công, đình chỉ cơ sở, ẩn đánh giá, hàng đợi báo cáo, inbox/support chat và scouting.
  Không có lỗi JavaScript trong các luồng này; ảnh kiểm tra tại `.expo/verification`.
- Các mục `Một phần` ở bảng trên tiếp tục ghi đúng nhánh web còn thiếu.
  Cần kiểm thử luồng thực trên backend và thiết bị thật, đặc biệt upload video iOS,
  chat hỗ trợ/realtime và hành động quản trị theo quyền tài khoản.

## Đợt đồng bộ 2026-10-16

- Nguồn đối chiếu: Auth `ab5b7f4`, Admin `2840332`, Client `3bfa199`; xem lịch sử và diff từ các commit đã ghi ở đợt trước. Chỉ sửa mobile.
- Thêm dashboard stats, tài chính/báo cáo nền, cộng đồng toàn sàn, broadcast, giám sát và tri thức trợ lý; guard vai trò tùy chỉnh/menu theo quyền, khóa user, kiểm duyệt AI/nội dung gốc, booking lọc cơ sở/sân con và export.
- Hoàn thiện album/lịch sử CLB, chọn đồng đội từ CLB, hashtag/thể thức/CLB tuyển người; thêm GOAT AI, gợi ý sân/quyền riêng tư, báo cáo kỳ/dự báo cho Owner, nhập số tiền rút và earnings.
- Đồng bộ thay đổi cũ: bỏ admin sửa hồ sơ/avatar người khác và export users; giữ sửa hồ sơ cá nhân; hủy PayOS còn chờ của khách vãng lai; chính sách cọc 30%/giữ 15 phút/hủy 60 phút và hotline theo web.
- Phân trang: UI luôn từ 0. Adapter Auth/Owner Application/Notification/social pageable gửi `page + 1`; các endpoint custom Admin finance/venues/reviews/bookings/broadcast, Club và AI giữ số trang như hợp đồng web của từng endpoint. Không đổi toàn bộ HTTP client sang cùng một hệ trang.
- Contract tests bổ sung tại `scripts/contracts-sync-2026-10-16.cjs`, được gọi từ `npm run test:contracts`: vai trò/quyền, stats, page 1/2, tải mọi trang permission, khóa user, album/trận/hashtag, finance filter/export, broadcast idempotency, AI JSON trực tiếp/feedback/settings, báo cáo kỳ/forecast, validation rút tiền và lỗi tải file dạng text.
- Kiểm chứng: `npm run check`, `npm run lint` (0 warning), `npm run test:contracts` đều thành công; `git diff --check` sạch.
- Expo export Android/iOS/web thành công, 124 route static; artifact tại `.expo/verification/sync-2026-10-16` (gitignored).
- Smoke Edge/Playwright ở kích thước 390×844: dashboard/tài chính, chặn deep link của vai trò tùy chỉnh, gửi broadcast có idempotency, duyệt tri thức, giám sát AI, cộng đồng/thành viên, chatbot/feedback, privacy, album/lịch sử CLB, hashtag, chọn đồng đội CLB, GPS/gợi ý và báo cáo/dự báo Owner. Có 86 request giả lập, không có lỗi JavaScript. Script tại `.expo/verification/smoke-sync-2026-10-16.cjs`, ảnh ở `.expo/verification/screens-2026-10-16`.
- Chưa kiểm thử giao dịch trên backend thật hoặc thiết bị Android/iOS thật; export chỉ kiểm tra đóng gói JavaScript/assets, không thay thế chạy camera/GPS/upload/thanh toán/rút tiền trên máy thật. Không đổi `.env` hay gọi thao tác thật trên backend.
- Chat được đối chiếu lại với `chat.api.ts`, `chat.repository.ts` và STOMP service của web: chưa có API quản trị nhóm riêng hay sự kiện receipt độc lập, nên không coi đây là API mobile còn thiếu.

## Đợt đồng bộ 2026-10-20

- Nguồn đối chiếu: Auth `ecc14af` (từ `ab5b7f4`), Admin `de3c6dd` (từ `2840332`), Client `fc38c63` (từ `3bfa199`). Đọc diff, route và API mới; chỉ sửa `GoatSports-Mobile`.
- Thêm luồng đăng nhập chưa kích hoạt/bị khóa và gửi khiếu nại; giữ `data` của lỗi HTTP để nhận mã gửi thư từ backend, không refresh/thử lại tự động request gửi khiếu nại khi mã hết hạn.
- Thêm hộp thư tài khoản và thống kê cộng đồng; khai báo menu/guard theo đúng quyền web. Phản hồi thư dùng endpoint riêng, mở khóa dùng API đổi trạng thái user hiện có; không gộp với khiếu nại nội dung.
- GOAT AI hiển thị kế hoạch và buổi tập, có gợi ý lập lịch; ánh xạ liên kết tìm sân sang mobile, giữ môn/thành phố. Chọn vị trí hỗ trợ geocoding, ghim native, cảnh báo sai số theo mạng; chỉ ghi nhớ vị trí đã xác nhận đủ chính xác. Web chọn bằng tìm địa chỉ và mở bản đồ ngoài như cách hiển thị bản đồ hiện có.
- Đồng bộ nhãn số thông báo `99+`; sửa màn thông báo và use case bắt đầu từ trang 0 để adapter gửi trang 1, tránh bỏ qua trang đầu.
- Contract mới tại `scripts/contracts-sync-2026-10-20.cjs`, được gọi từ `npm run test:contracts`: lỗi Auth/mã gửi thư/validation, inbox/phân trang/đọc/phản hồi/trạng thái, guard quyền, API thống kê/ngày so sánh, liên kết tập luyện, geocoding/lưu vị trí và trang đầu thông báo. Tất cả request được giả lập.
- Kiểm chứng: `npm run check`, `npm run lint` (0 warning), `npm run test:contracts` và `git diff --check` thành công.
- Expo export Android/iOS/web thành công, 128 route static; artifact tại `.expo/verification/sync-2026-10-20` (gitignored).
- Smoke Edge/Playwright 390×844 thành công với 71 request giả lập, không có lỗi JavaScript: hộp thư/mở khóa/phản hồi, thống kê/chọn kỳ/heatmap/trạng thái rỗng, guard deep link theo quyền, đăng nhập bị khóa/gửi thư/chưa kích hoạt/OTP/callback SSO xóa token, thẻ tập luyện/mở tìm sân có bộ lọc, thông báo `99+` và trang 1, GPS sai số lớn không lưu/chọn địa chỉ/khôi phục vị trí sau reload. Script tại `.expo/verification/smoke-sync-2026-10-20.cjs`, ảnh và log request tại `.expo/verification/screens-2026-10-20`.
- Chưa kiểm thử với backend hoặc thiết bị Android/iOS thật; không đổi `.env`, không gửi email, mở khóa tài khoản hay thực hiện giao dịch thật khi kiểm thử.

## Cách cập nhật lần sau

1. Đọc file này, kiểm tra working tree và so nội dung source/hash của ba FE với mốc đã lưu. Khi repository đổi Git, không dùng ngày hoặc chuỗi commit để kết luận chức năng mới/cũ.
2. Kiểm tra route mới trong các file `*-routing.module.ts`.
3. Kiểm tra endpoint mới/đổi trong `src/app/infrastructure/api` và `repositories`.
4. Đối chiếu cả thay đổi ở mục `Đã có` với snapshot trước, bổ sung nhánh mới và cập nhật hợp đồng API; ghi rõ Mới/Cập nhật/Sửa lỗi cùng ngày và commit nguồn.
5. Chạy `npm run check`, `npm run lint`, `npm run test:contracts` trong `GoatSports-Mobile`.

## Điểm vào code mobile

- Route: `src/app/(auth)`, `src/app/(admin)`, `src/app/player`, `src/app/owner`
- Screen: `src/presentation/screens/{auth,admin,client,owner}`
- Contract: `src/domain/models.ts`, `src/application/dto.ts`, `src/application/ports.ts`
- API implementation: `src/infrastructure/repositories`
- Dependency wiring: `src/composition/create-application.ts`

## Lưu ý tương thích Android

- Không dùng `URLSearchParams.size` để quyết định có query string. Hermes trên Android
  có thể không hỗ trợ thuộc tính này dù trình duyệt web có hỗ trợ. Luôn lấy
  `const queryString = params.toString()` rồi kiểm tra trực tiếp `queryString`.
- Lỗi từng gặp: endpoint slot bị gọi thiếu `?date=YYYY-MM-DD`, gateway trả `503` dù
  cùng màn hình web tải bình thường. Đã sửa tập trung trong `HttpClient` cho GET,
  public GET, PUT và DELETE.
