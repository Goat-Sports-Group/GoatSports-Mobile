# Đối chiếu ba FE với GoatSports-Mobile

Ngày đối chiếu gần nhất: **2026-12-17** (Asia/Saigon). Chỉ sửa `GoatSports-Mobile`.
Ba FE web và các backend giữ nguyên. Không fetch/pull, commit, push hoặc deploy.

## Camera QR check-in Android — bổ sung 17/12/2026

Đã kiểm bằng **CameraView native trên Android Emulator**, đưa ảnh QR vé thật vào
nguồn camera, tra cứu API thật. QR `GSVNOHU5` đã hết hạn: Android và API web cùng
báo lỗi hết hạn; mã sai cũng bị từ chối. Nhập mã vé vẫn mở đúng thông tin và khóa
xác nhận vé đã dùng. Chưa có vé QR còn hiệu lực để kiểm giao dịch nhận sân hoàn tất.

Sửa đường khôi phục quyền: **Mở cài đặt camera** khi Android không cho hỏi lại,
đọc lại quyền khi về app, dừng camera khi ra nền. Đã kiểm bật quyền trong Cài đặt,
mở camera lại, chuyển Lịch sử và đưa app ra nền; camera được giải phóng đúng.
Check/lint/contracts đạt. Không thực hiện nhận sân/thu tiền trên dữ liệu thật.

Xem [biên bản và giới hạn kiểm thử QR](./ANDROID_QR_CHECKIN_TEST_2026-12-17.md).

## Chọn ngày bằng lịch trên Android — bổ sung 17/12/2026

Thay các `FormField` nhập ngày bằng `DateField` dùng lịch trong app. Đã đăng nhập
web deploy để thử lịch ở Đơn đặt sân của chủ sân và Admin trước khi đối chiếu Android.
Chỉ sửa Mobile; đợt này tập trung **Android**, không kiểm giao diện iOS/mobile web.

| Phạm vi | Thay đổi |
| --- | --- |
| Chủ sân | Từ/đến ngày của đơn sân, doanh thu, đánh giá, lịch sân; ngày lịch sử check-in; ngày hiệu lực quy tắc giá; các ngày đăng ký/bắt đầu/kết thúc/xếp sân giải đấu |
| Admin | Từ/đến ngày của đơn sân, tài chính, bộ lọc người dùng và nhật ký. Ngày lọc đơn đặt lên trước cơ sở/báo cáo để thấy ngay trên điện thoại; nút bộ lọc nhật ký có nhãn truy cập |
| Người chơi | Ngày chơi của bài tuyển người; ngày và giờ bắt đầu/kết thúc hoạt động CLB tách thành điều khiển chọn, bỏ ô gõ chuỗi ISO |
| Giờ trong các form liên quan | `TimeField` chọn giờ/phút bằng chạm ở quy tắc giá, giải đấu, bài tuyển người và hoạt động CLB; xác nhận mới cập nhật form, đóng giữ giá trị cũ |

Lịch tuần bắt đầu Thứ hai, có chuyển tháng/chọn tháng/năm, Hôm nay, ngày đang chọn
và Xóa cho bộ lọc tùy chọn. Ngày bắt buộc không có Xóa. Khóa các ngày ngoài phạm
vi Từ/Đến; hiển thị **DD/MM/YYYY**, gửi API vẫn **YYYY-MM-DD**. Mở lịch ẩn bàn phím,
không dùng ô nhập text; giữ theme xanh sáng/tối, nút đóng và Back không thay ngày.
Không thêm thư viện hay yêu cầu cài lại APK để dùng lịch.

Kiểm chứng:

- **Web deploy và Android + API thật:** khoảng 17–17/12/2026 ở chủ sân cùng trả
  **23 đơn**; Admin cùng bộ lọc API trả **960 đơn** và Android hiển thị đúng 960.
  Doanh thu Android áp dụng ngày chọn trả **792.000đ / 23 đơn / 4 đơn đã trả**.
- Android Expo Go SDK 54: chọn khoảng ngày, xóa hai đầu, Back/đóng, khóa ngày kết
  thúc trước ngày bắt đầu, chọn năm/tháng và **29/02/2024**, lịch sáng/tối không
  có `EditText`; kiểm doanh thu, đánh giá, lịch sử check-in, lịch sân, bộ lọc Admin.
- Lịch lồng trong form quy tắc giá, bộ lọc người dùng và nhật ký đóng về đúng form.
  Chọn giờ quy tắc **07:01** cập nhật đúng khi bấm Xác nhận giờ. Chỉ sửa bản nháp;
  không lưu quy tắc/giải/hoạt động hoặc gửi bài thật.
- `npm run check`, `npm run lint` (0 warning), `npm run test:contracts`,
  `git diff --check` đạt; `expo export --platform android` thành công.
  Contract mới kiểm ngày lịch hợp lệ, năm nhuận, thứ tự tuần, min/max và giữ đúng
  ngày ở Asia/Ho_Chi_Minh, America/Los_Angeles, Pacific/Auckland.

Ảnh, XML Android, kết quả theo ca, baseline web/API và log nằm tại
`.expo/verification/android-date-picker-2026-12-17/` (gitignored).
Các kết quả kiểm iOS/mobile web ở những mốc bên dưới là lịch sử của đợt trước.

## Đối soát vé, chi tiết đơn và doanh thu theo web deploy — 17/12/2026

Đọc lại route, menu, màn hình, DTO/API của Auth, Admin, Client và ghi chú mobile.
So nội dung SHA-256 với bản tham chiếu 14/12: **Auth 130, Admin 560, Client 517
file đều khớp** (gồm các file ngoài source trong baseline). Không suy luận từ lịch
sử commit. Tài khoản demo lấy từ MD người dùng gửi; không lưu mật khẩu, cookie
hoặc token vào source/báo cáo/fixture.

| Khoảng lệch xác nhận | Sửa chỉ trong Mobile |
| --- | --- |
| Check-in gộp QR/mã vé và khách vãng lai thành ba tab khác web | Hai tab Đối soát/Lịch sử; trong Đối soát có Mã đặt sân/Mã QR, hướng dẫn và nút Tra cứu/Mở máy quay. Khách vãng lai giữ ở một bảng riêng mở từ Đơn hôm nay |
| Kết quả tra cứu nằm trong trang, thiếu cơ sở và bảng tiền | Bảng Thông tin nhận sân: điều kiện nhận, mã, khách/điện thoại, sân/cơ sở/ngày/giờ, tổng tiền/cọc/còn chưa thanh toán, từng giao dịch và trạng thái tiếng Việt |
| Hiện lựa chọn Không thu/Tiền mặt/Online cho cả vé đã dùng hoặc chưa trả đủ | Không còn chọn Không thu khi còn nợ. Hai nút Đã thu tiền mặt · Nhận sân / Chuyển khoản payOS; hết nợ mới có Xác nhận nhận sân. Vé không hợp lệ khóa cả tác vụ UI và handler |
| Lý do khóa nút bị khuất khi màn hẹp | Cảnh báo và nút cố định ở cuối bảng; phần thông tin cuộn riêng. Nút đóng 44 px, giữ theme xanh sáng/tối và safe area |
| Thiếu đơn hôm nay; giữ thứ tự API thay vì giờ chơi | Tải toàn bộ trang, size 20; xếp theo giờ bắt đầu, tên sân tiếng Việt, mã đơn đúng web; xem trước 5 đơn, mở chi tiết và danh sách cùng ngày |
| Lịch sử phải bấm tải, hiện mã kỹ thuật và không mở được đơn | Tự tải khi mở/đổi ngày/focus, tên khách/sân/giờ/phương thức/tiền đã thu, phân trang và mở chi tiết; tách tải/lỗi/rỗng, có thử lại |
| Chưa giữ bằng chứng của lần lookup, có thể tạo QR lặp khi bấm nhanh | Lưu phương thức/mã cùng kết quả; bỏ phản hồi lookup cũ; chặn tạo QR và xác nhận trùng. Camera dừng khi đổi tab/rời màn, polling dừng khi đóng bảng/rời màn |
| Admin dùng DTO đơn của Player, bỏ thông tin giao dịch | Dùng đúng OwnerBooking như web Admin; danh sách có khách/điện thoại/tổng/đã thu; chi tiết có tiền cọc, dư nợ thực, phương thức/ngày/trạng thái từng giao dịch và QR |
| Thống kê Người dùng đếm trang đầu; tìm kiếm chỉ theo họ tên | Dùng GET admin/stats/users như web, không xin 1.000 user để đếm; thêm Đã khóa và xếp 2 cột trên màn hẹp. Tìm cả fullName/email/username, debounce, về trang đầu và bỏ phản hồi cũ; nhãn Bộ lọc/Thêm người dùng rõ cho trình đọc màn hình |
| Chi tiết đơn chủ sân hiện khoản còn lại danh nghĩa dù đã trả | Tách khoản phải thu khỏi remainingAmount danh nghĩa; không hiện thu lại tiền cho đơn đã thanh toán. Thu tiền mặt tải lại đơn và hủy QR khoản còn lại đang chờ trước khi thu |
| Bộ lọc/báo cáo đẩy danh sách đơn xuống quá xa | Tìm mã/khách ở trên; mở/thu gọn bộ lọc và báo cáo, báo rõ khi đang lọc; bảo vệ phản hồi cũ và tải lại khi focus |
| Menu chưa theo đủ nhóm/thứ tự web | Admin tách Tổng quan / Sân và đặt sân / Tài chính / Cộng đồng / Hệ thống. Menu chủ sân bổ sung lối trực tiếp tới lịch/giá, đơn sân, check-in; giữ 5 tab chính |
| Doanh thu mở ra trống, mặc định chỉ tới hôm nay, tổng không gồm giải | Tự tải khi mở/focus; kỳ Hôm nay/Tuần/Tháng/Quý/Năm theo web, mặc định trọn tháng. Tổng xác nhận = tiền sân + phần ròng của giải; các chỉ tiêu giải hiển thị riêng |
| Sửa bộ lọc báo cáo rồi xuất làm lệch dữ liệu đang xem | Giữ bộ lọc đã áp dụng cho tiêu đề và xuất PDF/Excel; kiểm ngày lịch thật và giới hạn 366 ngày; lỗi số liệu phụ hiện riêng; các bảng theo ngày/giờ/giao dịch mở khi cần để gọn trên điện thoại |

Kiểm chứng bằng tài khoản demo và API HTTPS thật:

- Chrome web deploy: **13 màn Owner, 18 Admin, 14 Client**. Mobile web: **14
  Owner, 20 Admin, 22 Player**, mỗi nhóm ở 390 px sáng và 320 px tối; 4 form Auth.
  Ghi lại từng route, lỗi JS/HTTP, tràn ngang và ảnh; không xem số đếm route là
  kiểm thử đầy đủ mọi thao tác ghi trong màn đó.
- Bundle mobile được phục vụ từ file cục bộ trong origin hợp lệ bằng Playwright;
  **API và cookie thật, không mock HTTP** trong lượt tour này. Các ca ghi như thu
  tiền/check-in/tạo khách vãng lai được kiểm riêng bằng fixture, không ghi vào
  dữ liệu demo đang deploy.
- Vé **GSVNOHU5**: web và mobile đều tổng **450.000đ**, cọc **135.000đ**, khoản còn
  lại **315.000đ** đã thu; dư nợ **0đ**, hai giao dịch Thành công, vé đã dùng và
  nút nhận sân bị khóa. Lịch sử thật có tên khách, phương thức, thời gian và khoản
  thu 315.000đ. Cùng **23 đơn hôm nay**, 5 đơn đầu xếp đúng web.
- Kỳ **01–31/12/2026**, tất cả cơ sở: web/mobile cùng tiền sân **6.816.000đ**,
  ròng giải **−10.100.000đ**, tổng xác nhận **−3.284.000đ**. Không thay số liệu để
  che khoản ròng âm. Tài khoản bị khóa mở đúng form khiếu nại trên web và mobile;
  không gửi khiếu nại thật.
- **14/14 ca UI fixture**: vé đã dùng/320 px tối, vé không hợp lệ còn nợ, xác nhận
  một lần kèm bằng chứng, hủy QR trước thu tiền mặt, lỗi hủy chặn nhận sân, payOS
  đợi server, đóng bảng dừng xác nhận, lịch sử/tải lại/phân trang/mở đơn, khách
  vãng lai phát hành vé trước check-in, chi tiết Admin, kỳ/tổng doanh thu/ngày lỗi,
  thống kê user từ server và tìm cả tên/email/username ở 320 px tối.
  Có stub camera worker/WebSocket; không coi đây là kiểm camera thật.
- `npm run check`, `npm run lint` (0 warning), `npm run test:contracts`,
  `git diff --check` đạt. Export Android/iOS/web **137 static route**; hash source
  không đổi trong lúc export. Contract bổ sung kiểm khoản phải thu/vé dùng rồi,
  phân trang/thứ tự, kỳ tuần/quý/năm nhuận và ngày không hợp lệ.
- Android Emulator / Expo Go SDK 54 với source hiện tại: đăng nhập Admin, xem
  Tổng quan/Tài khoản/Hồ sơ/Đơn sân/Quản trị và thanh toán của vé GSVNOHU5; đăng
  xuất rồi đăng nhập chủ sân, kiểm bảng nhận sân/cảnh báo/nút khóa, cuộn tới hai
  giao dịch, lịch sử, các tab và doanh thu tháng/Hôm nay. Để lại ứng dụng ở Tổng
  quan chủ sân. Không thay APK, không dùng fixture trong lượt native này.
- Thống kê user thật trên web/mobile: tổng **356**, ACTIVE **347**, PENDING **0**,
  BLOCKED **2**; giữ nhóm trạng thái của API, không suy ra nhóm còn lại bằng phép
  trừ. Tìm email chủ sân trả 1 người; số tổng trên các ô vẫn là toàn hệ thống.

Giới hạn: Player `GET /owner-applications/me` vẫn trả **503** ở cả hai kích cỡ;
UI có lỗi/thử lại, backend giữ nguyên. 401 của khách trên `/auth/me`/refresh và
phản hồi tài khoản bị khóa là kết quả mong đợi. Google native vẫn cần hợp đồng
chuyển phiên backend như [ghi chú hiện có](./docs/google-login-native.md).
Không chuyển tiền, check-in mới, gửi tin nhắn/thông báo, duyệt/khóa/xóa dữ liệu
thật; iOS chỉ kiểm bundle, không khẳng định đã kiểm QR vật lý.

Artifacts gitignored: `.expo/verification/mobile-parity-2026-12-17/` có ảnh và
kết quả tour, `fe-content-comparison.json`, `release-source-hashes.json`,
`release-export.log`, `outside-mobile-unchanged.json`, `ui/results.json` và log
từng ca fixture. Snapshot trước/sau xác nhận **3.394 file trong 12 thư mục ngoài
Mobile không đổi**, không thêm file, Git status giữ nguyên.

## Phân quyền, từng tab và bố cục mobile — 14/12/2026

Đọc route, guard, menu, DTO và API hiện tại của cả ba FE. Đối chiếu SHA-256 với
baseline 06/12: **Auth 122, Admin 536, Client 470 file đều khớp**, không dùng thứ tự
commit. Snapshot trước/sau đợt này xác nhận **3.402 file trong 13 thư mục ngoài
Mobile không đổi**, không thêm file, Git status giữ nguyên.

| Lỗi/khoảng trống xác nhận | Thay đổi chỉ trong Mobile |
| --- | --- |
| Owner theo `redirect=/player/...` về giao diện người chơi | Kiểm tra workspace trước redirect; owner về `/owner`, admin về trang có quyền, Player giữ đích hợp lệ. Guard Player chặn owner/admin trước khi mount dữ liệu. Owner guard trả đúng home theo vai trò |
| ADMIN được phép mọi chuỗi đường dẫn, nên redirect sang Player vẫn lọt | Chỉ cho các route quản trị đã khai báo, menu và quyền; giữ quyền theo từng chức năng cho vai trò tùy chỉnh |
| Owner chỉ có danh sách nút dài, không có tab riêng | 5 mục Tổng quan/Lịch sân/Đơn sân/Check-in/Quản lý; safe area, vùng chạm tối thiểu 44–52 px, menu chia nhóm có icon và mô tả |
| Lịch phải tìm qua trang sửa cơ sở; ngân hàng dùng Player | Thêm `/owner/venues`, `/owner/courts`, `/owner/menu`, `/owner/banking`; chọn cơ sở/sân giữ ngữ cảnh; thiếu `courtId` dẫn chọn sân thay vì gọi URL lỗi |
| Tổng quan thiếu số liệu vận hành của web | Chọn cơ sở, doanh thu/ngày và số đơn đã thanh toán từ API; tình trạng sân từ GET courts và các trang booking trong ngày, ưu tiên tạm ngưng/bảo trì, xử lý đúng biên kết thúc; focus/polling 30 giây |
| Chi tiết lịch truy vấn 100 đơn/trang nhưng backend chỉ chấp nhận 1–20 | Dùng 20 và duyệt đầy đủ `meta.pages` cho chi tiết slot và trạng thái sân |
| Đánh giá mở ra luôn 0 cho đến khi tự tìm | Tự tải khi focus/bộ lọc hợp lệ; ngày và trạng thái dễ đọc |
| Admin có 6 tab, menu phẳng; nhiều mã trạng thái tiếng Anh | Giữ 5 tab, Vai trò trong menu; nhãn Tài khoản gọn ở màn 320 px, chia nhóm chức năng và dịch nhãn trạng thái/bộ lọc, giữ code API |
| Link xem sân ngoài của admin đi vào Player | Dùng `/claim/[id]` chung; ẩn đăng ký chủ sân và tác vụ Player đối với back-office; quay lại đúng workspace |
| Mở tuyển người trực tiếp không có `clubId` gọi `/clubs/undefined` | Chuyển về danh sách CLB trước khi mount màn tuyển người |
| API hồ sơ lỗi vẫn hiện “Chưa có hồ sơ” | Tách tải/lỗi/rỗng; thông báo tiếng Việt và Tải lại hồ sơ |

Phạm vi rà từng nhóm:

- **Auth:** login email/username, đăng ký Player/Owner, OTP, quên mật khẩu, callback,
  tài khoản bị khóa và redirect theo quyền; đọc source và chạy contract, không đăng ký
  tài khoản/đổi mật khẩu thật.
- **Owner:** đủ 13 mục web deploy: tổng quan, tin nhắn, đăng ký, cơ sở, sân, lịch/giá,
  đơn sân, check-in, giải, doanh thu, ngân hàng, đánh giá, thông báo. Mobile web kiểm
  14 màn chính gồm menu/báo cáo, Android kiểm các tab và luồng lịch, ngân hàng,
  doanh thu, báo cáo, tin nhắn, hồ sơ. Lịch có thêm ba tab Khung giờ/Quy tắc giá/Tạo lịch.
- **Admin:** đủ 18 mục web deploy; mobile web 20 màn gồm quyền/menu. Mở từng màn,
  theo dõi HTTP/lỗi JS, không gửi thông báo, trả lời chat, duyệt/khóa/xóa dữ liệu.
  Android đăng nhập admin từ tab Đơn sân, xem Tổng quan/Tài khoản/Hồ sơ/Đơn sân/Quản trị;
  mở thẳng Player vẫn trở về Tổng quan nền tảng.
- **Player:** 5 tab chính cùng thông báo, ghép trận, CLB/giải, bảng tin, bạn bè/chat,
  hồ sơ/thể thao/ngân hàng, sân lưu, chặn người, tuyển người, kiểm duyệt cá nhân,
  hồ sơ chủ sân, trợ giúp/chính sách (22 đường dẫn). Không vào hàng chờ ghép trận,
  không tạo/hủy đơn hoặc thực hiện thanh toán.

Kiểm thử giao diện dùng **bundle thật + API HTTPS thật**, không mock dữ liệu.
Chrome kiểm web đã deploy ở 1440 px; mobile export chạy cục bộ qua interception
HTML/asset trong origin web hợp lệ để cookie/CORS hoạt động, các request API đi
thẳng backend. Kiểm 390 px và các màn chính ở **320 px**, sáng/tối, không tràn ngang.
Android Emulator dùng Expo Go SDK 54 với source hiện tại, tài khoản demo từ MD người
dùng cung cấp. Đã đăng xuất admin và để app ở Tổng quan chủ sân như ngữ cảnh ban đầu.

Tài khoản nhiều cơ sở đã kiểm đổi lựa chọn: Bình Thạnh trả **135.000đ / 9 đơn / 1
đã thanh toán**, Tân Bình trả **210.000đ / 11 đơn / 2 đã thanh toán**. Dữ liệu đổi
đúng theo cơ sở; số Bình Thạnh khớp dashboard web deploy. Bảng tổng hợp cuối ở
`result-summary.json`: 14 route owner, 20 admin, 22 player và 4 form Auth; 401 của
khách chưa đăng nhập là phản hồi bình thường, 503 hồ sơ Player được ghi riêng.

Giới hạn/lỗi ngoài phạm vi:

- Player `GET /venue-service/api/v1/owner-applications/me` trả **503** qua hai lần thử;
  owner đang có hồ sơ tải được. Mobile đã hiển thị lỗi đúng, backend giữ nguyên.
- iOS mới kiểm bundle; không kiểm camera/QR quét thật, giao dịch tiền, gửi hồ sơ
  hoặc các hành động ghi quản trị trong đợt này. Các contract cũ không thay thế live.
- Lượt thử dev web có lỗi socket Metro; lượt phục vụ static ban đầu sai fallback
  cho route dạng thư mục gây hydration warning, và một lượt tour trùng lúc export
  gặp 404. Đã sửa harness, chạy lại các màn ảnh hưởng bằng static bundle. Không coi
  các lượt đó là kết quả đạt của ứng dụng.

Artifacts gitignored: `.expo/verification/role-mobile-2026-12-14/` chứa baseline,
hash kiểm chứng, kết quả từng route và ảnh web/native, `final-export.log`.
Không lưu mật khẩu/token/cookie vào source, báo cáo hoặc fixture. Kiểm chứng cuối:
`npm run check`, `npm run lint`, `npm run test:contracts`, `git diff --check`;
Expo export Android/iOS/web **137 static route**. Contract mới kiểm redirect/guard,
quyền tùy chỉnh, thông báo owner, tình trạng sân/biên giờ và phân trang tối đa 20.

## Rà lại source sau khi ba FE chuyển Git — 06/12/2026

Đọc lại route, UI, DTO, repository/API và các file tiến trình mobile. Không dùng
thứ tự/ngày commit của repository mới để kết luận chức năng còn thiếu. Các object
snapshot cũ vẫn đọc được nên dùng **diff nội dung cây source** với mốc 03/11,
kèm kiểm tra file hiện tại và API thực. Hash SHA-256 trước/sau xác nhận **1.128
file source/manifest** của ba FE web không đổi, không có file source mới và Git
status của cả ba giữ nguyên.

| Nguồn đang đọc | HEAD tham chiếu | File source/manifest kiểm tra |
| --- | --- | --- |
| Frontend Auth | `1ee7a79e` | 122 |
| Frontend Admin | `7f362356` | 536 |
| Frontend Client | `9762ad6b` | 470 |
| Mobile trước đợt sửa | `feb9f20` | Working tree sạch lúc bắt đầu |

| Khoảng trống/lỗi xác nhận từ source hoặc kiểm thử | Đã bổ sung/sửa trên mobile |
| --- | --- |
| Ghép đội còn cho phép đại diện cả CLB mà không chọn đủ người | Bỏ nhánh `CLUB_SIDE`; mọi hình thức yêu cầu đủ từng đồng đội, gửi `partnerIds` và `teammateClubId`; giữ AI/MANUAL, nguồn CLB/bạn bè/tuyển người |
| Client có quyết định kiểm duyệt và khiếu nại cá nhân | `/player/content-moderation`: phân trang, lý do/nội dung/trạng thái hiện tại, kết quả khiếu nại, form 10–2.000 ký tự, chống gửi lặp, tải lại theo focus/thông báo; thông báo CONTENT_REPORT/CONTENT_APPEAL mở đúng màn |
| Client mở bảng tin cho khách | Khách xem tối đa 10 bài/trang đầu, tìm/lọc bài công khai; thao tác tương tác chuyển đăng nhập và giữ liên kết quay lại; không tải tab riêng của tài khoản |
| Phiên đăng nhập bị thay thế được xử lý như hết hạn/bị khóa | `SESSION_REPLACED` không refresh lại; thông báo đúng lý do. Sự kiện WebSocket kiểm tra `/me` để tab dùng chung cookie mới vẫn hoạt động; khôi phục phiên không refresh với lỗi thu hồi rõ ràng |
| Admin xem báo cáo chỉ thấy văn bản và số lượng tệp | Hiện ảnh/tệp, môn, nội dung khoe trận/giải, bài tuyển người và bài gốc được chia sẻ một cấp |
| Owner/Admin còn dùng thông tin khách vãng lai | Thêm `customerName`/`customerPhone` từ server cho đơn online; giữ fallback dữ liệu cũ |
| Owner check-in chỉ chọn nhãn Online | Tạo QR payOS khoản còn lại, polling và xác minh server trước check-in ONLINE; chuyển tiền mặt hủy các khoản đang chờ trước khi xác nhận |
| Lịch owner thiếu chi tiết slot có đơn/giải | Xem khách, liên hệ, nguồn, trạng thái cọc/tiền còn lại, mở vé hoặc giải; tải lỗi có thử lại; không cho sửa slot đã đặt |
| Báo cáo owner không giữ ngữ cảnh cơ sở/ngày | Nhận `venueId/fromDate/toDate`, kiểm tra ngày; lối mở báo cáo từ từng cơ sở; danh sách đơn nhận query từ liên kết |
| Thử live: Đặt sân cho trận POST ngay, bỏ qua xác nhận | `prepareMatchVenueCheckout` chỉ GET kiểm tra slot, mở đúng sân/ngày/slot/kèo và tự mở bảng xác nhận. Chỉ POST khi bấm Thanh toán; tiếp tục dùng checkout khóa lặp, tiền server, đăng ký booking vào kèo trước payment |
| Thử live: vé có thể còn chờ thanh toán sau khi hủy; vé hủy chưa trả tiền hiện Đã cọc | Polling vé PENDING_PAYMENT để nhận thay đổi bất đồng bộ; vé CANCELLED/EXPIRED chưa có depositPaymentId hiện Chưa thanh toán cọc và 0đ |

Auth không thêm nghiệp vụ xác thực so với snapshot cũ; thay đổi còn lại chủ yếu
là hiệu ứng web. Các hiệu ứng con trỏ/GSAP không phải chức năng mobile cần sao chép.
QR cọc vẫn hiển thị trong app; không mở browser để trả cọc.

## Kiểm thử backend thật và Chrome deploy — 06/12/2026

- Android Emulator / Expo Go **SDK 54**, React Compiler, source thật và API HTTPS
  thật; experience kiểm thử riêng, không mock HTTP/cookie/WebSocket và không thay APK.
- Chrome đăng nhập `an.dk270` ở `https://www.goatsports.click/home`; mobile dùng
  `tram.nt242`. Cầu lông đơn, 07/12/2026, rảnh 19:00–22:00, bán kính 20 km.
  Hai phía ghép được **91%**, cùng session, chấp nhận hai chiều, gợi ý sân và lựa
  chọn sân đồng bộ. Đã chạy ba phiên để kiểm cả hai thứ tự vào hàng chờ và kiểm lại
  checkout sau sửa; cả ba phiên đều đã hủy khi kết thúc.
- Session chạy lại sau sửa: `38b19cea-5164-4592-90e1-e7bf93e0aad2`. Mobile được
  phân công đặt sân. Bảng xác nhận mở đúng Sân B, Trung Tâm Cầu Lông Phú Nhuận,
  07/12, 19:00–20:00; **bookingId vẫn null trước khi bấm Thanh toán**.
- Booking `GSC7D3S8` (`55658bf1-e9d6-4ace-9521-326fc1d69ca6`): tổng **182.000đ**,
  cọc **54.600đ**, còn lại **127.400đ**. Native tạo đúng một booking, đăng ký kèo,
  tạo payment/attempt và nhận VietQR trong cùng bảng. Clipboard native đọc đúng
  `54600`. Đã xác nhận hủy trên native; backend trả CANCELLED và slot 19:00–20:00
  trở lại AVAILABLE. Vé mở lại hiện Chưa thanh toán cọc 0đ.
- Đơn `GS1C1ZTO` của lượt phát hiện lỗi trước sửa cũng đã CANCELLED. Chrome phía
  đối thủ nhận trạng thái hủy; Chrome Admin chủ sân `huong.nguyenthimai` thấy đúng
  cả hai đơn do mobile tạo, đúng tên khách và trạng thái chưa thanh toán/đã hủy.
- API thật `GET /social/reports/decisions/me?page=1&size=10` trả 200. Không gửi
  khiếu nại thật, sửa hồ sơ hay thao tác kiểm duyệt trên dữ liệu demo.

Kiểm chứng tự động: `npm run check`, `npm run lint` (0 warning),
`npm run test:contracts`, `git diff --check` đạt. Contract mới
`scripts/contracts-sync-2026-12-06.cjs` kiểm tất cả hình thức/đội đủ người, đọc slot
trước checkout, quyền người đặt sân, khiếu nại/phân trang/thông báo, phiên bị thay,
khoản thu check-in và vé hủy chưa trả cọc. Expo export Android/iOS/web thành công,
**133 route**. Chrome smoke bundle mới: **6/6 ca, 46 request mô phỏng**, không lỗi
JS/endpoint thiếu: kiểm duyệt/phân trang/khiếu nại/lỗi-thử lại, khách xem bảng tin,
guard dữ liệu riêng, QR khoản còn lại chờ server rồi check-in, chi tiết lịch/khách.
Camera worker được stub trong smoke web; không coi đó là kiểm thử camera.

Artifact (gitignored) tại `.expo/verification/live-parity-2026-12-06/`:
`result-summary.json`, `web-baseline.json`, `web-unchanged-verification.json`,
`native-final-network.log`, `live-*.json`, ảnh `native-*`/`web-*`/`owner-*`,
`ui/results.json` và `final-export.log`. Không lưu mật khẩu/cookie/token demo vào
source, báo cáo hoặc fixture. Tài khoản lấy từ file MD người dùng cung cấp.

Giới hạn: **không chuyển tiền thật**, nên chưa xác nhận nhận cọc thành công,
check-in/hoàn tiền thật hoặc toàn bộ nghiệp vụ sau trận. Đôi/đội các môn đã kiểm
contract, chưa chạy toàn bộ ma trận live. iOS chỉ kiểm bundle. Một GET từ Chrome
từng lỗi mạng và thành công khi thử lại; backend có lúc trả `MATCHED` kèm
`session: null` sau hủy, nên không dùng nhãn status đơn lẻ để khẳng định còn kèo.
Google native SSO vẫn theo giới hạn hợp đồng ghi trong `docs/google-login-native.md`.

## Mốc đối chiếu 03/11/2026 (lịch sử)

Các snapshot và quyết định bên dưới thuộc đợt 03/11 hoặc trước đó; nhánh ghép CLB
đại diện và lối tắt tạo đơn ghép trận đã được thay bằng triển khai 06/12 ở trên.

| Nguồn | Snapshot | Phạm vi |
| --- | --- | --- |
| GoatSports-Frontend-Auth | `e210c56` | Diff từ `ecc14af`: redirect qua đăng ký/OTP, đích staff, Google inactive, accountRestored |
| GoatSports-Frontend-Admin | `24bcfff` | Diff từ `de3c6dd`: sân ngoài/import/gợi ý/tiềm năng/lời mời/claim, trạng thái user, phiên, notification, nhật ký |
| GoatSports-Frontend-Client | `552c118` | Diff từ `fc38c63`: xóa tài khoản/privacy/phiên, sân ngoài/gợi ý/claim, tuyển người, ghép trận offline, CLB, avatar/refund |
| GoatSports-Mobile trước đợt rà | `850212d` | Mốc trước lần bổ sung ngày 29/10; lần đối chiếu 20/10 trước đó dùng `f895f46` |

Đây là bảng đối chiếu triển khai ở source. “Có” nghĩa là đã có màn hình/thao tác và
use case/API tương ứng. Kết quả này không thay thế kiểm thử toàn bộ nghiệp vụ với
backend đang chạy và thiết bị Android/iOS thật. Changelog mới/cũ nằm ở đầu
[MOBILE_FEATURE_MAP.md](./MOBILE_FEATURE_MAP.md).

## VietQR — bỏ thao tác thừa, theo đúng web — 03/11/2026

Mobile đầu đợt `4c4110d`. Đọc lại Client `booking-create.component.{html,ts,scss}`
và ảnh người dùng. Web chờ cọc bằng QR tại chỗ; không có CTA mở trang thanh toán,
kiểm tra thủ công khi đang chờ hoặc lưu/chia sẻ QR cọc. Các nút đó đã được bỏ khỏi
`BookingPayment`, cùng import/call `WebBrowser` và nhánh dùng `checkoutUrl`.

UI hiện QR ảnh/EMV, Đang chờ, số tiền, Sao chép, hướng dẫn, spinner/đồng hồ và Hủy
thanh toán. Sao chép số nguyên `Math.round(booking.depositAmount)` bằng
`expo-clipboard ~8.0.8`, báo thành công/lỗi tại hàng số tiền trong modal. Không
làm thay đổi tổng tiền, idempotency hoặc request thanh toán. `BookingQr` có tùy
chọn ẩn nút lưu và cỡ hiển thị riêng cho payment; QR nhận sân giữ mặc định cũ.

Polling 2 giây và app resume vẫn tự cập nhật/resolve booking. Không báo thành công
chỉ vì payment SUCCEEDED. Nhánh unresolved mới có Kiểm tra lại như web. Hủy có
Thanh toán để quay về chờ hoặc Xác nhận hủy, xử lý giao dịch thành công trong lúc
hủy vẫn theo kết quả server. Thiếu QR hiển thị placeholder, không gợi mở browser.

Kiểm chứng:

- `npm run check`, `npm run lint`, `npm run test:contracts`, `git diff --check` đạt.
- Export Android/iOS/web 132 route: `.expo/verification/payment-web-parity-2026-11-03`,
  log `payment-web-parity-export.log`.
- 12/12 ca UI, 177 request mô phỏng: đúng tập nút, copy 90000 và tiền backend
  120000, clipboard lỗi, polling tự xác nhận/hoàn muộn, hủy/tiếp tục/đua hủy, thiếu
  QR không mở trang ngoài, EMV, unresolved/kiểm lại, giữ lưu QR vé nhận sân và
  320 px theme tối. Không lỗi JS/thiếu fixture hoặc mở window. Script
  `.expo/verification/smoke-payment-web-parity.py`; kết quả/ảnh/request trong
  `.expo/verification/payment-web-parity-screens`.
- Android Expo Go SDK 54/React Compiler: QR, Sao chép native và phản hồi, đúng tập
  nút như web, Hủy vẫn nhìn thấy. `android-payment-web-qr.png`,
  `android-payment-web-copied.png` và `native-result.json` trong thư mục trên.
  Preview dùng slug/HTTP/session/theme/location/WebSocket riêng và đồng hồ cố định.

Các thao tác ghi chỉ dùng fixture; không tạo/hủy đơn, chuyển tiền hoặc sửa backend
thật. Không thay APK/commit. iOS mới kiểm bundle. Ba FE web không sửa/commit.
Phần mô tả nút mở trang thanh toán trong các đợt trước bên dưới đã được thay thế.

## Trang chủ và đặt sân/thanh toán cọc — 03/11/2026

Mobile trước thay đổi: `937bd8e`. Đọc lại Feature Map/Audit, các màn Home cá nhân/
cộng đồng, thẻ sân, chi tiết sân, booking-create và use case checkout/resolve của
Client; redirect/OTP của Auth; route/API claim và duyệt chủ sân của Admin.
Auth `e210c56`, Admin `24bcfff`, Client `552c118` vẫn trùng HEAD remote qua
`git ls-remote origin refs/heads/main` ngày 03/11. Lần pull cuối: Admin 29/10
13:39:08, Auth 13:39:20, Client 13:39:32 (Asia/Saigon). Không fetch/pull, sửa
source/index hay commit trong ba FE web; các thay đổi lần này chỉ nằm ở Mobile.

| Sai lệch thấy khi đối chiếu ảnh và code web | Đã sửa trên Mobile |
| --- | --- |
| Home dựng lại một DTO rút gọn; chỉ có ảnh/tên/giá/sao 0.0 và Xem sân | Dùng đầy đủ Venue đã hydrate: ảnh/fallback, lưu sân, khoảng cách, review count/Chưa có đánh giá, khu vực, số sân, tiện ích và Đặt sân; cuộn ngang 8 sân, lý do gợi ý ở dưới thẻ |
| AI rỗng hoặc hydrate lỗi không có cùng fallback với web | Giữ thứ tự AI và chỉ dùng sân hydrate thành công; kết quả rỗng/lỗi chuyển sang danh sách gần nhất, lọc/sắp theo khoảng cách |
| Home thiếu Tất cả môn, chặn bán kính >100, không tự lấy vị trí ban đầu | Thứ tự môn/Tất cả môn như web, khôi phục địa điểm hoặc GPS, cảnh báo sai số; trên 100 km chuyển tìm gần nhất, từ 20.050 km bỏ radius; Xem tất cả giữ vị trí/môn/bán kính |
| Thiếu phần Cộng đồng của bạn và lối đăng kèo khi rỗng | CLB/thành viên/vai trò/lịch gần nhất; giải REGISTRATION_OPEN size 8 sort registrationCloseDate,asc; feed followingOnly + withFriends size 8 có tác giả/avatar; lỗi/thử lại/rỗng và làm mới khi focus; kèo Home limit 4 có composer/xem tất cả |
| Xác nhận chỉ tạm tính; cọc/còn lại xuất hiện sau khi tạo đơn và chuyển màn | Cùng nhóm thông tin với web: cơ sở/sân/môn/sức chứa/địa chỉ, lịch/thời lượng, VietQR/đối soát, tổng tiền/cọc dự kiến 30%/còn lại; sau tạo dùng tiền server |
| Tạo đơn rồi phải mở thanh toán thêm một lần trong vé | Một nút Thanh toán kiểm lại sân/slot/giá, tạo giữ chỗ, gắn kèo nếu có rồi tự lấy VietQR trong cùng bảng; QR đặt đầu nội dung để nhìn thấy ngay |
| Thử lại nhánh lỗi có thể mất đơn giữ chỗ hoặc ngữ cảnh kèo | Phiên checkout giữ booking đã tạo và khóa request lặp; gắn kèo lỗi thì chưa gọi payment, thử lại giữ nguyên booking; BOOKED/CANCELLED và liên kết vé/kèo giữ sessionId |
| QR ảnh bị đưa vào bộ mã hóa QR như văn bản | Dùng trình hiển thị hỗ trợ ảnh data URI và chuỗi EMV; lưu/chia sẻ QR, link thanh toán dự phòng chỉ nhận HTTP(S) |
| Thiếu hủy giao dịch ngay trong checkout, chưa rõ kết quả tiền về muộn | Hủy có xác nhận và gọi cancel payment hoặc cancel hold khi chưa có payment; payment SUCCEEDED khi đua hủy vẫn resolve booking; phân biệt confirmed/refunded/unresolved, có theo dõi hoàn tiền, không báo giữ được sân từ trạng thái tiền đơn lẻ |

Đợt này **thay thế quyết định giữ checkout khác web của 30/10**. Những mô tả
30/10 bên dưới là lịch sử triển khai, không còn mô tả luồng thanh toán hiện tại.

Kiểm chứng 03/11:

- `npm run check`, `npm run lint`, `npm run test:contracts`, `git diff --check` đạt.
  Contract mới `scripts/contracts-home-checkout-2026-11-03.cjs` chạy helper/adapter
  thật: hydrate/order/fallback, radius/Tất cả môn, tiền dự kiến/tiền server, kiểm
  lại sân/slot/giá, khóa lặp, gắn kèo lỗi giữ nguyên booking, query cộng đồng.
- Export Android/iOS/web **132 route** tại `.expo/verification/home-checkout-2026-11-03`;
  log `home-checkout-export.log`.
- **23/23 ca smoke, 384 request giả lập**: hủy trước tạo không POST; dossier/cọc/còn
  lại; một nút tới QR; QR ảnh và chuỗi EMV; xác minh booking sau payment; hoàn do
  tiền về muộn; unresolved rồi kiểm lại; hủy/đua hủy; payment hoặc attempt lỗi vẫn
  dùng một booking; gắn kèo lỗi trước payment và retry; tiền backend thay dự kiến;
  giá thay đổi chặn POST; nhấn lặp; Home đầy đủ/favorite/Đặt sân, gợi ý rỗng/hydrate
  lỗi, radius >100/Tất cả môn/URL, khách đăng nhập để lưu, DTO cộng đồng và tác giả;
  320 px theme tối và 768 px. Không lỗi JS/thiếu fixture hoặc cảnh báo key trùng.
  Script `.expo/verification/smoke-home-checkout.py`; ảnh/request/result tại
  `.expo/verification/home-checkout-screens`.
- **20/20 ca hồi quy tìm sân, 224 request giả lập**, bao gồm lọc/sort/GPS/URL/lỗi/
  phân trang/favorite/phản hồi chậm/sân ngoài và mở chi tiết để đặt sân. Wrapper
  `run-home-checkout-search-regression.py` dùng bundle mới; assertion mở chi tiết
  dùng tiêu đề Đặt sân ngay vì fixture tìm kiếm chỉ có Venue summary, không có courts.
  Kết quả `.expo/verification/home-checkout-search-regression/results.json`.
- Android emulator/Expo Go SDK 54 bật React Compiler đã kiểm Home card/favorite,
  mở sân, calendar/ngày mai/slot, dossier, tổng 300.000đ/cọc 90.000đ/còn lại 210.000đ,
  tự lấy QR ảnh, server xác nhận rồi mở vé GSDETAIL. Preview có slug riêng; cookie,
  theme, vị trí, HTTP và WebSocket được cô lập. Ảnh `android-home-full-card.png`,
  `android-checkout-dossier.png`, `android-checkout-costs.png`, `android-checkout-vietqr.png`,
  `android-checkout-confirmed.png`, `android-checkout-ticket.png` và `native-result.json`
  trong thư mục smoke trên. Đã phát hiện và sửa key trùng giữa các khối Home khi
  thêm phạm vi tài khoản, sau đó chạy lại native thành công.

Giới hạn: không đặt/cọc/hủy hoặc sửa dữ liệu backend thật; iOS mới kiểm bundle,
chưa kiểm UI trên iOS. Không build/cài thay APK và không tạo commit. Đây là đợt
đồng bộ Home/checkout theo source web, không phải xác nhận mọi nghiệp vụ toàn app
đã được kiểm tích hợp với backend.

### Bổ sung sửa lỗi Home từ ảnh đối chiếu — 03/11/2026

`PersonalAgenda` thiếu khoảng cách giữa các con của Card nên tiêu đề, nút Vé đặt
sân của tôi và EmptyState dính nhau; đã thêm `gap: 12` riêng cho các Card lịch cá nhân.
`loadHomeVenues` trước đó trả rỗng ngay khi không có tọa độ, vì vậy GPS lỗi dẫn đến
không gọi API sân. Hiện đã tải sân theo môn khi chưa có vị trí, ẩn khoảng cách và
giải thích chế độ này. Nếu tọa độ có nhưng không có sân trong bán kính, tải danh
sách khám phá với thông báo riêng, không gán nhãn gần nhất cho những sân đó.

Đã kiểm emulator: GPS đang ở tọa độ mặc định ngoài khu vực sân, network provider
không có fix. `getDevicePosition` dùng vị trí gần đây tối đa 5 phút; GPS High trên
Android khi cần fix mới; thời gian chờ tối đa 12 giây và cache coarse có nhãn sai
số. Từ chối quyền, tắt dịch vụ hoặc không có fix vẫn xem được sân; có Thử lại GPS.

Kiểm chứng: check/lint/contracts (thêm `scripts/contracts-device-position.cjs`),
export web và 7/7 ca UI, 158 request mô phỏng: GPS lỗi, từ chối quyền, retry thành
công chuyển gợi ý gần, không có sân trong bán kính, API lỗi/thử lại, spacing và
320 px. Native trong experience đang dùng đã xem thẻ GOAT từ API thật và khoảng
cách lịch chơi, chỉ đọc, không chỉnh GPS/phiên hoặc đặt sân/lưu yêu thích.
Script/ảnh/kết quả: `.expo/verification/smoke-home-location-fix.py`,
`check-home-location-live.py`, `home-location-fix-screens/result.json`,
`native-live-result.json`, `android-agenda-spacing-live.png` và
`android-home-venue-loaded-live.png`. Ba FE web tiếp tục giữ nguyên.

## Chi tiết sân — đồng bộ và điều chỉnh cho mobile, 30/10/2026


Nguồn Client vẫn `552c118`, đã xác minh main remote. Đọc chi tiết sân, gallery,
sơ đồ tiện ích, public reviews, trạng thái slot và bước tạo đơn/checkout trên web.
Không sửa hoặc commit ba thư mục FE web.

| Sai lệch trước thay đổi | Mobile sau thay đổi |
| --- | --- |
| Ba nút full-width đứng trước ảnh, nút dấu ba chấm thực chất là share | Ảnh lên trước, nhóm biểu tượng nhắn tin/lưu/chia sẻ/tìm bạn chơi; nhãn đúng tác vụ, share chứa URL thật |
| Chỉ xem ảnh đầu tiên | Duyệt toàn bộ ảnh, thumbnails, đếm ảnh, vuốt và viewer toàn màn hình, ảnh lỗi/thiếu có fallback |
| Đặt sân chỉ nằm cuối danh sách dài; AI nổi có thể che nút/tab | Footer đặt sân luôn thấy, Chọn giờ cuộn đúng lịch cả sau loading; GOAT AI ở tiêu đề của chi tiết sân, không che nội dung/CTA |
| Ngày là chuỗi kỹ thuật, không giới hạn ngày đặt; thiếu trạng thái đã qua | Lịch và 5 ngày nhanh, hôm nay–30 ngày tới; nhóm sáng/chiều/tối, disable slot đã qua/đặt/giữ chỗ/bảo trì/giải đấu, tự cập nhật thời gian, làm mới/thử lại |
| Tạm tính luôn bằng giá/giờ, bấm đặt tạo đơn ngay | Thời lượng × giá/giờ, tóm tắt và xác nhận; đọc lại slot/giá trước tạo đơn, từ chối lịch hoặc giá vừa đổi, giữ context ghép trận và chặn nhấn lặp |
| Login từ chi tiết chỉ giữ venue id | Giữ ngày, sân con, timeSlotId và matchmakingSessionId; trở lại tự chọn slot còn khả dụng |
| Reviews bỏ metadata, lỗi trang đầu chỉ toast, tải thêm dùng chung busy favorite | Public review page đầy đủ; state tải/lỗi/rỗng riêng, giữ dữ liệu và retry trang lỗi, kết thúc đúng totalPages, cache khi đổi tab |
| Tiện ích cơ bản bị giới hạn 4, sơ đồ nhỏ/không hiện đúng trạng thái bảo trì | Đủ nhóm tiện ích theo web, gộp WC, sơ đồ rộng vuốt ngang và chữ lớn, trạng thái rõ; giữ preview của chủ sân |
| Sao 0.0 dù chưa có đánh giá, mô tả lặp, liên hệ ít tương tác | Chưa có đánh giá/Liên hệ cho dữ liệu thiếu; địa chỉ fallback, điện thoại/email/chỉ đường, mô tả và refund policy theo tab |

Ở mốc 30/10, checkout là chọn slot → xác nhận → tạo đơn → chi tiết đơn/thanh toán
cọc. Luồng này đã được thay bằng checkout cùng bảng như web trong đợt 03/11 ở trên.
Viết đánh giá vẫn gắn với vé đã chơi.

`contracts-venue-detail-ui-2026-10-30.cjs` kiểm ngày thật/phạm vi, past/blocked slots,
thời lượng/giá, guard tạo booking, redirect/context, tiện ích và metadata reviews.
Typecheck/kiến trúc/lint và bundle Android/iOS/web đạt; smoke **22/22, 196 mock
requests**, hồi quy **12/12, 123 mock requests**. Kết quả/ảnh/request log ở
`.expo/verification/venue-detail-ui-screens` và `venue-detail-parity-regression`.
Thao tác ghi chỉ dùng fixture, không thay APK; iOS mới kiểm bundle, chưa kiểm giao
dịch backend thật.

Native Expo Go SDK 54/React Compiler đã kiểm gallery, favorite, footer cuộn đúng
lịch, calendar, đổi sân/slot, xác nhận 2 giờ × đơn giá, sơ đồ, review và tạo đơn giả
lập/chuyển vé. Khi kiểm Android phát hiện launcher AI che tab đánh giá, đã chuyển
lối mở AI sang tiêu đề ở riêng chi tiết sân và kiểm lại tab/footer. Các màn còn lại
giữ widget nổi. Kết quả/ảnh native nằm trong `venue-detail-ui-screens`.

## Tìm sân — đồng bộ bố cục và nhánh chức năng 30/10/2026

Nguồn Client `552c118`: màn tìm sân, thẻ sân, hợp đồng API tìm kiếm và nhánh sân
ngoài hệ thống. Ba thư mục FE web giữ nguyên, không sửa/commit.

| Sai lệch trước thay đổi | Mobile sau thay đổi |
| --- | --- |
| Sáu nút lớn xếp dọc trước danh sách | Từ khóa/môn/toolbar trong một khối; filter trong panel; thao tác phụ vào menu, danh sách xuất hiện sớm hơn |
| Không có sắp xếp hoặc lưu ngay trên thẻ | Ba kiểu sắp xếp trên trang hiện tại như web; favorite có xác thực, khóa khi đang ghi, đồng bộ danh sách/xem nhanh và bỏ qua status cũ |
| GPS chỉ lấy tọa độ, phải áp dụng lại; vùng bản đồ có thể còn radius | Gần tôi áp dụng ngay, chỉnh bán kính, bỏ vị trí giữ điều kiện khác; bbox loại radius khỏi request nhưng giữ tâm để tính khoảng cách |
| URL chỉ nhận môn/thành phố/quận | Đọc/ghi đủ điều kiện, bbox, tọa độ, trang, sort; giữ filter khi reload/đăng nhập từ favorite, đổi filter về trang 0, mỗi trang 12 sân |
| Thẻ thiếu review count, khoảng cách, tiện ích, số sân, CTA | Thêm đầy đủ thông tin có trong DTO, chưa có đánh giá/Liên hệ cho dữ liệu thiếu, ảnh dự phòng, xem nhanh/chỉ đường/gọi/Đặt sân |
| Lỗi chỉ toast rồi hiện danh sách rỗng hoặc cũ | Loading/error/empty tách riêng; thử lại/xóa lọc, phản hồi cũ không ghi đè điều kiện mới |
| Camera map chỉ có initialRegion; bấm ghim đi thẳng chi tiết | Căn theo kết quả/GPS, chọn ghim mở xem nhanh, tâm/vòng bán kính; đọc biên map sau camera ổn định; giữ chức năng chọn sân trong bài tuyển người |
| Sân ngoài/đề xuất luôn chiếm diện tích đầu màn hình | Menu hoặc map toolbar, preview/contact/demand/claim/tìm người chơi; giới hạn vùng 3 độ, giữ form gợi ý và geocoding/Plus Code |

Hợp đồng mới trong `scripts/contracts-venue-search-ui-2026-10-30.cjs` kiểm parse/
serialize, số 0, lỗi số/giá/tọa độ/bounds, radius/bbox, GPS, null khi sort, tọa độ
đồng bộ cùng một sân và adapter public/page 0. Typecheck/kiến trúc/lint đạt;
export Android/iOS/web gồm 132 route. Smoke mới đạt **20/20, 221 mock requests**;
ảnh và request log tại `.expo/verification/venue-search-ui-screens`.
Hồi quy **12/12, 125 mock requests**, bao gồm Plus Code/đề xuất qua menu mới và
chọn sân trong bài tuyển người. Native Expo Go SDK 54 bật React Compiler đã kiểm
bố cục, favorite/xem nhanh đồng bộ, sort, lọc giá/rating, map/bbox và reset. Đã phát
hiện và sửa trường hợp region-complete không phát sau camera tự căn: nút tìm vùng
được mở sau khi đọc biên native thật; kết quả bbox được xác nhận trên Android.
Không thay APK đang cài. Kết quả native/ảnh nằm cùng `venue-search-ui-screens`;
hồi quy tại `.expo/verification/venue-parity-regression`.
Các thao tác ghi dùng fixture, không thay thế kiểm thử giao dịch backend thật;
iOS hiện mới kiểm bundle. Sắp xếp chỉ trong trang hiện tại vì web/API cũng vậy.

## AI ghép trận — đồng bộ luồng thiết lập 30/10/2026

Đọc lại Client `matchmaking.component.{ts,html,scss}`, model/DTO matchmaking và
các adapter mobile; Client `552c118` vẫn trùng `main` remote, working tree web sạch.
Không sửa hoặc commit các FE web. Phạm vi này bổ sung UI/hợp đồng bị bỏ sót ở bản
mobile trước, không đổi thuật toán xếp hạng phía ai-service.

| Sai lệch trước thay đổi | Mobile sau thay đổi |
| --- | --- |
| Form một trang, giải thích trọng số đứng trước việc thiết lập | Wizard 3/4 bước giống web, tóm tắt từng bước, lùi/tiến có validation; đưa trọng số xuống sau stage; trở về đầu nội dung khi đổi bước/bắt đầu tìm/nhận kèo |
| Bắt buộc tạo hồ sơ mới tìm được, không dùng lịch rảnh/radius từ hồ sơ | Không có hồ sơ chọn trình độ/ELO khởi đầu như web; có hồ sơ khóa skill/ELO, điền bán kính/phong cách/tọa độ và lịch rảnh tới gần nhất; mặc định không hồ sơ là ngày mai 18:00–20:00 |
| Chênh ELO luôn 300, không sửa phong cách, mode chọn ở đầu form | Bước Tiêu chí ghép có bốn trình độ, ELO chỉ xem, chênh ELO 0–2000, ba phong cách, AI tự chọn/Tôi sẽ chọn; payload dùng giá trị đã chọn, hồ sơ giữ Elo/skill thật |
| Ngày/giờ là ô nhập chuỗi kỹ thuật; chỉ có GPS | Calendar/panel giờ/phút, kiểm ngày thật/giờ hợp lệ/end sau start; tìm địa chỉ/ghim/GPS và bán kính 2–50 km; picker ghép trận không tự khôi phục/ghi đè vị trí Home |
| Chọn người trong CLB nhưng gửi mỗi partnerIds | Gửi teammateClubId theo nguồn của người đã chọn, giữ lựa chọn bạn bè khi đổi nguồn và bỏ người thuộc CLB cũ khi đổi CLB; CLB đại diện đúng vai trò/môn và không gửi partnerIds/teammateClubId |
| Thiếu lối Đăng tìm người và cảnh báo lịch đã chốt | Link composer giữ sportType/format và kiểm mã thể thức; chặn giờ trùng CONFIRMED/CHECKED_IN/RESULT_PENDING/DISPUTED với đệm 1 giờ trước/sau như web |
| Trọng số hiện elo_score/schedule_score; trạng thái hiện mã tiếng Anh | 7 nhãn Việt/diễn giải/thanh trọng số, hỗ trợ camelCase/snake_case; RULES dùng mặc định như web, LEARNED dùng trọng số trả về và thông tin AUC/version |
| Hàng chờ thiếu search info, nhầm lịch của chính người xem khi đồng đội đưa vào | Dùng search.sportType/playDate/startTime/endTime/queuedBy/members/queuedAt của server; đồng hồ/đội/người dẫn, thủ công chọn ứng viên, polling/app resume; version và khóa thao tác loại phản hồi hàng chờ cũ |
| Lịch sử dễ báo rỗng khi lỗi, không giữ đúng trang retry; kèo khôi phục chiếm form | Danh sách kèo gần đây, lỗi/thử lại đúng offset/dedup, mở chi tiết; kèo khôi phục không tự thay màn thiết lập, deep link vẫn vào chi tiết; giữ các nhánh cọc/sân ngoài/kết quả/chat/chia sẻ |

Contract: `scripts/contracts-matchmaking-ui-2026-10-30.cjs` chạy helper và adapter thật
với HTTP giả lập, kiểm mặc định/khóa hồ sơ, lịch rảnh, teammateClubId/CLB đại diện,
ngày/giờ/ELO/bán kính/tọa độ, cảnh báo lịch và chuẩn hóa trọng số. UI native được
kiểm trong experience riêng, không dùng phiên/tùy chọn thật hoặc gửi request backend thật.
Kiểm chứng:

- `npm run check`, `npm run lint`, `npm run test:contracts`, `git diff --check` thành công.
- Export Android/iOS/web **132 route** tại `.expo/verification/matchmaking-ui-2026-10-30`;
  log `.expo/verification/matchmaking-ui-export.log`.
- **17 ca smoke mới, 223 request giả lập**, không lỗi JavaScript/endpoint thiếu fixture:
  wizard đơn/đôi/CLB, hồ sơ/không hồ sơ, skill/ELO/phong cách/mode, payload đồng đội,
  tuyển người giữ thể thức, calendar/giờ lỗi, chọn địa chỉ không đổi vị trí Home,
  hàng chờ do đồng đội đưa vào, hủy bỏ phản hồi cũ, lỗi khôi phục/thử lại, lịch sử
  phân trang/thử đúng offset, kèo khôi phục, lịch trùng, khóa trọng số snake_case,
  320 px tối/768 px sáng và quay về đầu bước, nút cuối không bị bó hẹp.
  Script `.expo/verification/smoke-matchmaking-ui.py`; ảnh/request/result tại
  `.expo/verification/matchmaking-ui-screens`.
- **12 ca hồi quy, 122 request giả lập** qua bộ đồng bộ 29/10, gồm sân ngoài nhập
  kết quả mà không gọi booking/payment. Wrapper `.expo/verification/run-matchmaking-regression.py`
  dùng bundle mới, thêm fixture bạn bè của feed, kỳ vọng trạng thái tiếng Việt và
  stub Worker camera/QR ngoài phạm vi kiểm tra; không tải thư viện QR từ CDN thật.
  Kết quả `.expo/verification/matchmaking-parity-regression`.
- Android emulator/Expo Go SDK 54, bật React Compiler như app: đã kiểm 3 bước,
  chọn ngày trên lịch, giờ 18:00–20:00, ELO 1640 từ hồ sơ, chọn phong cách, mock
  queue và dừng tìm trở lại thiết lập. Source qua junction trong experience
  `matchmaking-native-app`, cookie/tùy chọn/vị trí và HTTP/WebSocket thật được cô lập.
  Script `.expo/verification/check-matchmaking-native.py`; ảnh
  `android-match-step1.png`, `android-match-step2.png`, `android-match-calendar.png`,
  `android-match-step3.png`, `android-match-searching.png`, `android-match-after-cancel.png`
  và `native-result.json` trong thư mục ảnh trên. Đồng hồ hàng chờ cập nhật mỗi giây
  khiến uiautomator không đạt trạng thái idle; màn này được đối chiếu trực tiếp từ
  ảnh và bấm dừng tại nút đã kiểm tra vị trí (`complete-match-native.py`).

Giới hạn: iOS mới kiểm tra bundle, chưa chạy UI trên iOS; API ghi dữ liệu được thử
bằng fixture, không ghép/cọc/đặt sân hoặc sửa hồ sơ thật. Chưa build/cài thay APK
đang dùng. Đợt này chỉ sửa Mobile, không tạo commit.

## Bảng tin và tuyển thành viên CLB — 30/10/2026

Mốc mobile đầu đợt: `f2c46c3`. Ba nguồn vẫn ở đúng các snapshot trong bảng trên,
working tree sạch; `git ls-remote origin refs/heads/main` ngày 30/10 xác nhận trùng
HEAD remote. Reflog ghi lần pull cuối ngày 29/10 lúc 13:39. Không pull/fetch hoặc
ghi vào source/index/commit của FE web. Không có commit upstream mới kể từ lần rà 29/10;
đợt này sửa các nhánh UI/dữ liệu còn thiếu trong triển khai cũ.

| Hợp đồng/hành vi web được đọc lại | Khoảng thiếu trước đợt này | Mobile sau thay đổi |
| --- | --- | --- |
| Client `social-feed.dto.ts`, `post-highlight.component.{ts,html,scss}` | Kiểu `highlight`/UI mới có title, headline, sides; không dùng subtitle/result/stats/tagged | Bổ sung dữ liệu và `post-highlight.tsx`; lịch thứ/ngày/giờ/sân lấy nguyên subtitle do dịch vụ tạo, không suy đoán từ ngày đăng; trạng thái, VS/tỷ số 0, thắng và thành tích giải |
| `community.store.ts`, `post-card.component.{ts,html}`, PlayerDirectory | Mọi tác giả khác đều mang tên Người chơi; người được gắn vào highlight không hiển thị | Directory theo ID có cache/dedup/session, avatar và liên kết tác giả/tagged; cập nhật state bất biến để React Compiler không giữ tên mặc định |
| Post card stats/actions/menu, rich content and share source | Nút trải nhiều dòng; thiếu shareCount, chặn/link/kết bạn; detail chỉ là chữ | `feed-post-card.tsx` dùng thẻ đầy đủ trong feed/detail; menu phụ, 4 thao tác, hashtag mở lọc; bài gốc có tác giả/highlight/media/tuyển người và mở chi tiết; nguồn riêng tư/không còn xem được không mở chia sẻ |
| `player-call.component.{ts,html}`, personal/myCalls | Không có nút nhắn tin ngay trên kèo, lối vào Kèo của tôi | Nối createDirectRoom đúng tác giả, panel kèo cá nhân và composer; giữ filled/reopen, venue directions/booking và CLB |
| `post-composer.component.ts` canPublish, source share edit | Chặn mọi bài không có chữ, không xóa được lời dẫn chia sẻ, thiếu giới hạn | Ảnh/video-only hoặc player-call-only hợp lệ; shared edit chỉ lời dẫn/riêng tư, nhận trống; gửi content null; giới hạn 5000/10/30 và bình luận 1000 |
| Feed loading/error/moreError, sports/trending | Toast tải lỗi dễ thành trạng thái rỗng; phản hồi cũ có thể ghi đè lọc/bình luận | State tải/lỗi/thử lại đúng trang; version cho feed/comments; phân trang 0-based/dedup; hồ sơ môn lỗi/rỗng không trả mọi môn; trending Môn của tôi dùng đúng danh sách môn; bỏ lưu cập nhật tab ngay |
| Client `club.model.ts`, `scouting-player-panel.component.{ts,html}`, scouting-view.model | Không có stats/lịch rảnh/lối chơi; vẫn cho mời hồ sơ ẩn; ghi chú không giới hạn | Panel chi tiết có số trận, W/D/L, winRate ×100, availability theo ngày/khung giờ, bán kính; giới hạn ghi chú 280; điều kiện mời/thêm theo dõi theo profileVisible/quan hệ, giữ quản lý shortlist cũ; nhãn lời mời và lỗi/thử lại |
| Auth sign-in/sign-up/verify, Admin routes/owner-application API | Không có diff mới so với snapshot 29/10 | Đọc lại redirect/accountRestored và route/API hồ sơ; giữ những nhánh đã đồng bộ, không thêm endpoint hoặc quyền suy đoán |

Kiểm chứng ngày 30/10:

- `npm run check`, `npm run lint`, `npm run test:contracts`, `git diff --check`.
  Contract bổ sung: `scripts/contracts-feed-parity-2026-10-30.cjs`, dùng adapter/use case
  thật với HTTP giả lập: giữ highlight đầy đủ, nguồn chia sẻ/quyền xem, nội dung null,
  ảnh-only/kèo-only, shared edit rỗng và các giới hạn soạn bài.
- `npx expo export --platform all --output-dir .expo/verification/feed-parity-2026-10-30`:
  Android/iOS/web thành công, **132 static route**; log `feed-parity-export.log`.
- **22 nhóm smoke Edge, 305 request mô phỏng**, không lỗi JavaScript hoặc endpoint
  thiếu fixture. Bao gồm trận sắp diễn ra, kết quả có tỷ số 0, thành tích giải, bài gốc,
  nguồn riêng tư/không khả dụng, deep link/bình luận lỗi-thử lại-gửi, feed lỗi-thử lại,
  phân trang/thử trang tiếp/không trùng, Môn của tôi rỗng/hashtag, đổi môn có phản hồi
  cũ, nhắn tin kèo, kèo không lời dẫn, chia sẻ riêng tư/preview/count, sửa bài chỉ ảnh,
  xóa lời dẫn chia sẻ, bỏ lưu, kết bạn cùng tác giả, hồ sơ tuyển/ẩn/lỗi và 320 px tối/
  768 px sáng. Script `.expo/verification/smoke-feed-parity.py`; request/ảnh/result
  trong `.expo/verification/feed-parity-screens` (gitignored).
- Android emulator, Expo Go SDK 54: experience `feed-native-app` dùng source mobile
  qua junction, bật React Compiler giống ứng dụng; mock toàn bộ HTTP/WebSocket,
  không đọc/ghi cookie tài khoản hoặc lưu tùy chọn/vị trí thật. Đã xác minh tên tác giả,
  subtitle ngày/18:00–20:00/sân, VS và 97%, mở đầy đủ chi tiết và menu tác vụ.
  Script `.expo/verification/check-feed-native.py`; ảnh `android-feed-top.png`,
  `android-feed-match.png`, `android-feed-detail.png`, `android-feed-menu.png` và
  `native-result.json` trong thư mục ảnh trên.

Giới hạn: iOS được xác minh bundle, chưa chạy UI trên máy iOS; các nhánh mời/kết bạn/
đăng/chia sẻ/bình luận được thử với API giả lập, không ghi dữ liệu backend thật. Đợt
này xác minh các phần bảng tin/tuyển thành viên nêu trên, không tuyên bố toàn bộ
nghiệp vụ mobile/backend đạt parity. Giới hạn Google SSO native và các giao dịch
thật trong những lần audit trước vẫn cần kiểm thử tích hợp.

## Các nhánh bổ sung ngày 29/10/2026 (lịch sử)

| Nguồn và hợp đồng web | Mobile | Kết quả |
| --- | --- | --- |
| Auth: accountRestored, inactive Google, redirect trong sign-up/verify và post-login | Auth routes, AccountStatusPanel, SessionManager | Đã nối; guard AuthLayout cũng giữ đích để tránh mất redirect khi phiên vừa được thiết lập |
| Client user: GET/POST `users/me/deletion`, POST `deletion/code` | AccountDeletion trong `/player/settings?tab=security` | Kiểm tra blockers, hướng dẫn xử lý, không đi tiếp khi kiểm tra lỗi; OTP/Unicode NFC `XÓA`; thông báo ngày purgeAt và logout |
| Client privacy-policy | `/player/policy?tab=privacy` | Nội dung điều chỉnh cho mobile, giữ mốc lưu dữ liệu và các quyền theo source web |
| Gateway codes và STOMP `/topic/user/session/{id}` | HttpClient, StompNotificationStream, RealtimeNotificationBridge | Tách trường hợp không thể refresh; logout/xóa cookie trước trang khách; nhận thu hồi cả khi tài khoản đang không thao tác |
| Notification `/since?after=&afterId=` | NotificationUseCases, adapter, bridge | Duyệt cursor qua mọi trang, loại trùng, chặn phản hồi của phiên cũ, làm mới unread từ server, không toast backlog |
| Refund notification | BankingScreen | Tải lại tài khoản và khoản hoàn đang xem |
| Admin user PENDING_DELETION/DELETED | UsersScreen, UserDetailScreen | Nhãn/lọc và chi tiết chỉ xem, không có nút vai trò/mật khẩu/xác thực/khóa |
| Client venue-search external/demand/want/suggestions | ExternalVenueList, VenueSuggestionForm, claim screen, bản đồ | API thật qua application port; guest đọc, thao tác cá nhân yêu cầu đăng nhập; address/Plus Code và chọn điểm native |
| Admin external summary/import/import-status/list/delete | ExternalVenueImportPanel | Preset/tìm địa danh/chọn khung native, kiểm tra tối đa 3 độ mỗi chiều, poll 4 giây đến trạng thái cuối, PARTIAL hướng dẫn nhập lại, phân trang/xác nhận xóa |
| Admin external suggestions/count/approve/reject, potential/invites | Các panel trong `/platform-venues` | Chỉ render nhóm cho ADMIN hoặc `SUSPEND_VENUE`; kiểm tra sân lân cận, lý do từ chối, soạn lời mời sửa được và chia sẻ/sao chép theo thao tác người dùng |
| Public `/claim/{externalVenueId}`, claimedVenueId, hồ sơ nhận quản lý | `/claim/[id]`, `/player/claim/[id]`, OwnerApplicationsScreen | Nhu cầu/lịch sử kèo, sân đã có đối tác mở đặt sân; link Auth giữ claim, prefill và gửi claimedExternalVenueId; có thể bỏ claim để đăng ký cơ sở mới |
| Admin owner-applications/{id}/external-venue-claim | ExternalClaimReview trên chi tiết hồ sơ | Tên/vị trí sân, khoảng cách/cảnh báo trên 300 m, nhu cầu và hồ sơ khác cùng nhận sân |
| PlayerCallVenue PARTNER/EXTERNAL | Composer, picker, thẻ bài | Nhận sân từ route qua API, chọn/gỡ sân, giữ location dễ đọc, gửi venue và mở chỉ đường/đặt sân đối tác |
| MatchVenueOption.external, proposal.offlineBooking | MatchPanel | Không đòi court ID với sân ngoài, không tạo đơn/cọc/check-in; tiến trình 5 bước và nhập kết quả đúng thời gian, giải thích ELO hai bên xác nhận |
| Club canDiscipline/canLiftBan | ClubDetailScreen | Quản lý chỉ xử lý thành viên thường; lệnh cấm của chủ CLB chỉ chủ được gỡ |
| Storage move avatar, audit club actions/workflow label | SettingsScreen, logs/system | Giữ preview, probe URL tối đa 6 lần; nhãn nghiệp vụ theo FE mới |

Ba reflog ghi pull ngày 29/10 lúc 13:39; HEAD và `origin/main` trùng kết quả
`git ls-remote` cho cả ba nguồn. Không thay đổi source, index hoặc commit của FE.
Các bảng bên dưới giữ phần đối chiếu gốc ngày 20/10; nhánh thay đổi ngày 29/10 được
mô tả riêng ở bảng trên và changelog đầu Feature Map.

## Auth

<!-- Các bảng Auth/Admin/Owner/Client dưới đây ghi nhận lần rà gốc 20/10;
     các nhánh cập nhật 29/10 và kiểm chứng mới được ghi ở trên và cuối tài liệu. -->

| Nhóm trong FE Auth | Mobile | Kết quả rà |
| --- | --- | --- |
| Đăng nhập, RSA, hiện mật khẩu | `/login` | Có sẵn; giữ đường dẫn đích sau đăng nhập |
| Đăng ký người chơi/chủ sân | `/register` | Bổ sung chọn và gửi accountType; kiểm tra đầu vào, RSA hai trường mật khẩu |
| OTP/gửi lại mã | `/verify` | Có sẵn |
| Quên/đặt mật khẩu | `/forgot-password` | Có sẵn |
| Tài khoản chưa kích hoạt/bị khóa, khiếu nại | `/login`, AccountStatusPanel | Có sẵn từ lần đồng bộ trước; giữ token dùng một lần và validation |
| Google, khôi phục/refresh phiên | `/login`, `/auth/callback`, SessionManager | Có route callback và kiểm tra phiên; Google trên APK còn thiếu hợp đồng chuyển phiên trình duyệt sang app, xem [đối chiếu](./docs/google-login-native.md) |
| Sáng/tối/theo hệ thống | ThemeProvider, header và Settings | Bổ sung, lưu lựa chọn; palette dùng chung các workspace |
| Hỗ trợ công khai | `/support` | Có sẵn, form gọi API thật |

## Platform Admin

| Nhóm port/UI FE Admin | Mobile | Kết quả rà |
| --- | --- | --- |
| admin-stats: user/booking/community/social | `/dashboard`, `/community-analytics`, `/dashboard/map` | Có API thống kê, kỳ so sánh, bản đồ và phân tích xã hội |
| user: tìm/lọc/tạo/chi tiết/vai trò/mật khẩu/verify/status/summaries | `/users`, `/users/[id]` | Có; không đưa lại sửa hồ sơ người khác mà web đã bỏ |
| role, permission CRUD/activate/deactivate | `/roles`, `/roles/[id]`, `/permissions` | Có; guard quyền từ `/auth/me` cho cả deep link |
| owner-application: danh sách/chi tiết/xem/duyệt/từ chối | `/applications`, `/applications/[id]` | Có |
| account-appeal: danh sách/đếm/mở/phản hồi/đổi trạng thái | `/account-appeals` | Có từ lần đồng bộ trước |
| admin-booking, report-export | `/bookings` | Có bộ lọc/chi tiết, job PDF/Excel, polling và tải file |
| admin-finance: summary/payments/refunds/payouts/retry/remind/export | `/platform-finance` | Có; bổ sung chọn tab hoàn tiền khi mở từ thông báo |
| admin-venue: cơ sở/đình chỉ/khôi phục/review/moderate | `/platform-venues`, `/platform-reviews` | Có |
| admin-community: CLB/giải/thành viên | `/platform-community` | Có |
| social-moderation: report/appeal/target/action | `/moderation` | Có |
| log: danh sách/thống kê/failed-login/resolve | `/logs`, AlertsPanel | Có; bổ sung mở cảnh báo tại nhật ký từ deep link |
| system-monitor, AI status/trends/incidents/infra/jobs | `/system` | Có |
| broadcast: audience/send/list | `/broadcasts` | Có |
| assistant-knowledge: gaps/answer/dismiss/draft/FAQ/delete | `/assistant-knowledge` | Có |
| chat support: inbox/room/cursor/unread/send/read/mute/clear | `/messages`, `/messages/[id]` | Có; bổ sung camera dùng chung chat |
| notification: page/count/read/read-all/delete/realtime | `/notifications` | Bổ sung lọc chưa đọc, phân trang và đích mở theo quyền |

## Venue Owner từ FE Admin

| Nhóm port/UI | Mobile | Kết quả rà |
| --- | --- | --- |
| venue-owner-dashboard: overview/venues/courts/active/layout/policy | `/owner`, `/owner/venues/[id]`, `/owner/venues/layout` | Có; gợi ý địa chỉ được nối vào sửa cơ sở |
| owner-application: hồ sơ/tài liệu/readiness/liveness/identity/submit | `/owner/applications`, `/player/owner-application` | Có; bổ sung search/resolve địa chỉ |
| owner-schedule: pricing CRUD/slots/generate/status/delete | `/owner/schedule` | Có |
| owner-booking: danh sách/chi tiết/transitions/walk-in/payment/cancel/refund | `/owner/bookings`, `/owner/bookings/[id]` | Có; thêm xem trước PDF báo cáo và hóa đơn |
| owner-check-in: lookup/confirm/walk-in/history | `/owner/check-in` | Có; QR scanner qua camera |
| owner-revenue: report/customer metrics/periodic/generate/export | `/owner/revenue`, `/owner/insights` | Có; thêm xem trước PDF doanh thu |
| owner-review: lọc/phân trang | `/owner/reviews` | Có |
| bank/payout: balance/earnings/withdrawals/withdraw/account | `/player/banking` với Owner | Có; rút số tiền cụ thể và kiểm tra tài khoản mặc định VERIFIED |
| owner-tournament: CRUD/status/rules/teams/fixtures/score/standings/schedule/release/reschedule/revenue | `/owner/tournaments` và chi tiết | Có; bổ sung summary toàn bộ giải/số suất; đổi lịch dùng PUT reservation có sẵn |
| demand-forecast | `/owner/insights` | Có dự báo/khoảng thấp–giữa–cao/backtest |
| chat business/support | `/owner/messages`, `/owner/messages/[id]` | Có |
| notification | `/owner/notifications` | Bổ sung route riêng và đích mở theo Owner |

## Client

| Nhóm port/UI FE Client | Mobile | Kết quả rà |
| --- | --- | --- |
| Route công khai Home/sân/CLB/giải/chính sách/hỗ trợ | `/player/*` tương ứng | Bổ sung guest guard, chỉ yêu cầu đăng nhập ở thao tác cá nhân |
| Home: việc cần làm/lịch tổng hợp/sân gần đây/bài tuyển người | `/player/home` | Bổ sung các khối cá nhân từ API booking/club/tournament/match/friend; lỗi từng dịch vụ có thể tải lại |
| venue-search: tìm/lọc/detail/slots/geocoding | `/player/venues`, `/player/venues/[id]` | Có; nhận ngày/court từ liên kết, khách không gọi favorite status |
| venue-favorite: status/favorite/unfavorite/saved | `/player/saved-venues`, chi tiết sân | Có |
| booking: create/detail/history/cancel | `/player/bookings`, chi tiết sân/đơn | Có; check-in thực hiện trong workspace Owner |
| payment: create/attempt/status/cancel/result | BookingPayment, chi tiết đơn | Có; bổ sung xác nhận bằng ID khoản tiền đã ghi nhận vào booking, phân biệt tiền về muộn/hoàn; có thể kiểm tra lại |
| bank-account/refund/claim | `/player/banking` | Có mã hóa RSA + AES-GCM, tài khoản mặc định/ngừng dùng, hoàn tiền; tài khoản và khoản hoàn hiện trên trang chính, form liên kết mở riêng bằng nút, trạng thái tiếng Việt, tải lại khi quay vào màn hình. Dropdown ngân hàng có cuộn toàn bộ danh sách, tìm tên không dấu/mã/BIN; từ khóa không làm đổi BIN đã chọn |
| user: cá nhân/avatar/password/search/public user | `/player/profile`, `/player/settings`, Friends/PlayerProfilePanel | Có; menu Cài đặt có 4 nhóm theo web, hồ sơ cá nhân và bảo mật mở riêng qua `tab` |
| player-sport-profile: CRUD/history/profiles-of | `/player/sports`, PlayerProfilePanel | Bổ sung xem hồ sơ người khác; sửa hiển thị tỷ lệ thắng |
| friend/block: accepted/received/sent/send/respond/unfriend/block/unblock | `/player/friends`, `/player/friends?tab=blocked` | Bổ sung thu hồi/hủy kết bạn, profile và gợi ý theo môn; `/player/blocked-users` chuyển hướng về tab Đã chặn, không còn màn hình trùng |
| club: featured/search/mine/pending/upcoming/invitations | `/player/clubs` | Bổ sung nổi bật cá nhân hóa, tỉnh/thành, sort, chờ duyệt, lịch hoạt động phân trang |
| club: create/update/logo/banner/join/leave/disband/owner/member roles/respond/remove/unban | `/player/clubs/[id]`, ClubForm | Có; thêm logo/bìa và thư xin tham gia; admin UI yêu cầu ACTIVE |
| club: photos/activities CRUD/matches/tournaments/relations/share | Chi tiết CLB, Album/History | Có; bổ sung phân trang hoạt động |
| scouting: candidates/shortlist/note/invite/sent/cancel | `/player/club-scouting` | Có |
| tournament: search/mine/details/rules/team/invites/checkout/fixtures/standings/reservations | `/player/tournaments` và chi tiết | Có; thêm xem điều kiện tham gia và nhánh khách |
| social-feed: feed/saved/post/author/tags/comments/like/save/share/report/player-call | `/player/feed` | Bổ sung bài theo ID/tác giả/stats, môn của tôi, riêng tư khi share, hashtag từ query; sửa phân trang 0-based |
| social suggestions | Friends → Gợi ý | Dùng API suggestions hiện có, hành động kết bạn theo UI hiện tại của web |
| chat: direct/business/group/list/room/messages/cursor/unread/send/read/clear/mute/presence | `/player/chat`, `/player/chat/[id]` | Có; thêm camera, giữ idempotency tin nhắn và phân trang Client 0-based |
| AI: queue/status/cancel/history/candidate/model/decide/venue/proposal/booking/result/share/feedback | `/player/matchmaking`, chi tiết đơn | Có; thêm model, tải tiếp history, proposal BOOKED/CANCELLED, retry gắn đơn trước checkout |
| AI: venue recommendation/personalization/chatbot/report-answer | Home/Settings/`/player/assistant` | Có; giữ GPS và vị trí đã chọn, thẻ kế hoạch/buổi tập từ lần đồng bộ trước; bổ sung một số đích link |
| notification/realtime | `/player/notifications` | Bổ sung filter/page/đích mở bài, tác giả, CLB, giải, kèo, đơn, hoàn tiền |
| review/support/policy | Chi tiết đơn/sân, `/player/support`, `/player/policy` | Có |

## Khác biệt có chủ ý và giới hạn kiểm chứng

- Chức năng follow/unfollow/follow-list cũ vẫn còn ở web ports nhưng UI kết nối hiện
  chuyển sang bạn bè. Mobile dùng gửi/duyệt/thu hồi/hủy kết bạn và block, không đưa
  lại các nút follow đã bị loại khỏi UI web.
- Chat FE Client gửi trang đầu `0`, FE Admin gửi `page + 1`; mobile chọn theo
  workspace qua `oneIndexed`. Feed/comments theo FE Client dùng `0`; notification
  dùng `1`. Không áp dụng một quy tắc phân trang chung cho mọi service.
- Sắp xếp CLB thực hiện phía client theo công thức web. Mobile tải/cất cache các
  trang của kết quả lọc rồi chia trang; nút tải lại xóa cache. Kết quả rất lớn có
  thể cần API sort phía backend để tối ưu thêm.
- PDF native dùng hệ thống mở/chia sẻ file, sơ đồ sân sửa bằng form và xem trước;
  các thao tác kéo thả/hover/bố cục nhiều cột của web được chuyển thành thao tác mobile.
- Google SSO, camera/check-in, nhận diện giấy tờ/khuôn mặt, thanh toán/hoàn/rút tiền
  thật và realtime cần kiểm thử tích hợp thiết bị/backend. Đợt này không phát sinh
  giao dịch hoặc sửa dữ liệu backend thật.

## Kiểm chứng đợt này

- `npm run check`: TypeScript và ranh giới Clean Architecture.
- `npm run lint`: ESLint không cho warning.
- `npm run test:contracts`: bao gồm `contracts-parity-2026-10-20.cjs`, các kiểm tra
  trước vẫn giữ; hai kỳ vọng phân trang được cập nhật theo cách gọi FE hiện tại.
- `npx expo export --platform all --output-dir .expo/verification/parity-2026-10-20`:
  bundle Android/iOS/web và 130 static route.
- Smoke giao diện bằng Edge/Playwright, viewport 390×844, mọi API được chặn và mô
  phỏng; ảnh/kết quả lưu ở `.expo/verification/parity-screens-2026-10-20`.
  Đã qua 7 nhóm ca với 131 request mô phỏng, không lỗi JavaScript hoặc API thiếu
  fixture. Danh sách ca nằm trong `result.json`. Chạy lại bộ smoke lần trước trên
  bundle mới cũng qua 89 request, không lỗi JavaScript.

Các artifact `.expo/verification` được gitignore. Contract script trong `scripts`
được lưu cùng source và chạy bằng `npm run test:contracts`.

Kiểm tra bổ sung màn hình ngân hàng trên Android emulator với phiên hiện có:
tài khoản đã liên kết và khoản hoàn hiển thị cùng trang sau khi tải lại app; form
liên kết mở/đóng đúng bằng nút và nút Back. Chỉ kiểm tra hiển thị/đọc dữ liệu,
không liên kết, gỡ tài khoản hay tạo giao dịch thật. Ảnh kiểm chứng nằm tại
`.expo/verification/banking-device-verified.png`.

Dropdown ngân hàng đã kiểm tra thêm trên Android: trạng thái đóng/mở, cuộn danh
sách, chọn bằng BIN ngoài 6 ngân hàng đầu, tìm không dấu, trạng thái không có kết
quả và giữ lựa chọn khi xóa từ khóa/mở lại. Kết quả và ảnh nằm tại
`.expo/verification/bank-picker-result.json`, `bank-picker-open.png` và
`bank-picker-selected.png`; không thực hiện liên kết hoặc giao dịch thật.

## Điều chỉnh giao diện mobile theo ảnh đối chiếu (20/10/2026)

Đọc lại giao diện chat Client/Admin và thành phần nút/theme của Auth; cả ba thư mục
frontend chỉ được đọc và vẫn có working tree sạch. Thay đổi chỉ nằm trong Mobile.

- Phòng chat của Player, Owner và Admin dùng header gọn có avatar, tên, trạng thái
  và menu tùy chọn. Tắt thông báo, chặn/bỏ chặn, xóa chat và thông tin sân/đơn/giải
  nằm trong bảng tùy chọn; thao tác chặn/xóa có bước xác nhận trong ứng dụng.
- Thanh soạn tin cố định ở đáy: biểu tượng thư viện ảnh, camera, ô nhập nhiều dòng
  tự tăng chiều cao có giới hạn và nút gửi. Giữ API chọn/chụp/tải ảnh và gửi tin hiện
  có; tối đa 10 ảnh, khay xem trước nhỏ, bỏ đúng từng ảnh và mở ảnh để xem lớn.
- Tin gửi/nhận phân biệt bằng vị trí và màu, có mốc ngày, trạng thái nhận/đọc,
  mốc chưa đọc và nút về tin mới nhất. Gửi lỗi giữ bản nháp cùng clientMessageId
  để thử lại; khóa thao tác gửi lặp trong khi yêu cầu đang chạy.
- Danh sách hội thoại dùng hàng avatar/tên/tin gần nhất/thời gian/số chưa đọc,
  tìm kiếm có nút xóa, bộ lọc ngang, kéo để tải lại và trạng thái rỗng/lỗi.
- GOAT AI cũng dùng thanh soạn tin ở đáy, tách câu hỏi và câu trả lời, giữ thẻ
  kế hoạch/buổi tập, liên kết, gợi ý và phản hồi hiện có.
- Thành phần dùng chung: vùng bấm nút quay lại/theme tối thiểu 44, nhãn trợ năng,
  bộ lọc ngang không giãn chiều cao, chữ trên nút/avatar phù hợp theme tối,
  viền theo theme và bảng nổi chừa khoảng an toàn dưới màn hình.

Kiểm chứng cho đợt UI: `npm run check`, `npm run lint`, `npm run test:contracts`
và export Android/iOS/web (130 static route) vào `.expo/verification/chat-ui-2026-10-20`.
Smoke trình duyệt mô phỏng API cho cả ba vai trò, có gửi lỗi/thử lại, chọn/tải/bỏ/gửi
ảnh, xem ảnh, mute, xác nhận xóa, chặn/bỏ chặn, tìm/lọc hội thoại, theme tối và GOAT AI.
Đã qua 9 nhóm ca với 73 request mô phỏng, không lỗi JavaScript hoặc API thiếu fixture;
kiểm tra thêm chiều rộng 320/390/768 px, neo tin chưa đọc và ô nhập nhiều dòng.
Ảnh và kết quả tại `.expo/verification/chat-ui-screens`; script kiểm tra nằm trong
`.expo/verification/check-chat-ui.cjs`.

Android emulator đã kiểm tra thanh công cụ, mở/đóng menu, thư viện ảnh hệ thống và
camera; hủy chọn/chụp quay lại đúng phòng chat. Kết quả tại
`.expo/verification/chat-device-result.json`, ảnh tại `chat-device-verified.png`,
`chat-menu-device.png`, `chat-picker-device.png`, `chat-camera-device.png` trong cùng
thư mục. Không gửi tin hoặc thay đổi cuộc trò chuyện thật trong kiểm tra thiết bị.
iOS mới được kiểm tra bundle, chưa chạy giao diện trên thiết bị iOS.

## Sắp xếp lại Tài khoản và Cài đặt (20/10/2026)

- Nhóm Cài đặt trên `/player/profile` có đúng 4 mục, cùng thứ tự với web:
  Hồ sơ cá nhân, Hồ sơ thể thao, Ngân hàng & hoàn tiền, Đăng nhập & bảo mật.
  Menu dùng hàng có biểu tượng và mũi tên; thẻ tài khoản được thu gọn.
- Hồ sơ cá nhân mở `/player/settings?tab=personal`; bảo mật mở
  `/player/settings?tab=security`. Email và ngày tham gia nằm trong hồ sơ cá nhân.
  Đổi giao diện vẫn dùng nút trên header, lưu lựa chọn như trước.
- Sân đã lưu nằm trong Hoạt động; Chính sách & hỗ trợ nằm trong Hỗ trợ;
  Đăng xuất là thao tác riêng. Bỏ lối tắt Người chơi đã chặn khỏi Tài khoản;
  route cũ chuyển đến Bạn bè → Đã chặn và loại bỏ màn hình quản lý trùng.
- PLAYER có mục Đăng ký làm chủ sân trong nhóm riêng. VENUE_OWNER thấy
  Quản lý sân của tôi; tài khoản back office thấy Trang quản trị theo quyền.
  Chủ sân/admin/nhân viên không thấy nút đăng ký làm chủ sân.

Đã qua `npm run check`, `npm run lint`, `npm run test:contracts` và export
Android/iOS/web (130 static route) tại `.expo/verification/settings-ui-2026-10-20`.
Smoke trình duyệt qua 7 nhóm ca với 27 request mô phỏng, không lỗi JavaScript
hoặc API thiếu fixture: menu 4 mục, điều hướng/quay lại, refresh link bảo mật,
thể thao/ngân hàng/sân đã lưu, chuyển hướng Đã chặn, 4 vai trò, chiều rộng 320 px,
theme tối và đăng xuất. Script và kết quả tại
`.expo/verification/check-settings-ui.cjs`, `settings-ui-screens/result.json`.

Android emulator đã mở từng mục Cài đặt và quay lại đúng menu; không lưu hồ sơ,
đổi mật khẩu, đăng xuất hoặc thực hiện giao dịch thật. Kết quả tại
`.expo/verification/settings-device-result.json`; ảnh menu sau kiểm tra tại
`.expo/verification/settings-device-verified.png`. iOS được kiểm tra bundle,
chưa kiểm tra giao diện trên thiết bị iOS. Ba thư mục FE chỉ đọc, không thay đổi.

## Kiểm chứng đồng bộ 29/10/2026

- `npm run check`: TypeScript và ranh giới Clean Architecture thành công.
- `npm run lint`: thành công, không warning.
- `npm run test:contracts`: giữ toàn bộ bộ kiểm tra cũ; thêm
  `scripts/contracts-parity-2026-10-29.cjs` cho endpoint/payload/cursor mới,
  page 0 của sân ngoài, OTP/Unicode xác nhận xóa, điều kiện nhập tỷ số offline,
  query Plus Code, redirect theo vai trò, SESSION_REVOKED qua frame phân mảnh,
  ngăn refresh khi gateway thu hồi và ngăn restore cũ khôi phục phiên đã thoát.
- `npx expo export --platform all --output-dir .expo/verification/parity-2026-10-29`:
  bundle Android/iOS/web thành công, **132 static route**. Log tại
  `.expo/verification/export-parity-2026-10-29.log`.
- Smoke Edge/Playwright ở viewport 390×844, timezone Asia/Ho_Chi_Minh:
  **12 nhóm ca, 119 request mô phỏng**, không lỗi JavaScript hoặc API thiếu fixture.
  Bao gồm toàn luồng register → verify → login → claim prefill; blockers và xác nhận
  xóa; nhập vùng/polling/duyệt sân/sao chép lời mời; user chờ xóa chỉ xem; trận offline
  gửi kết quả mà không gọi booking/payment; thu hồi phiên khi đang ở Cài đặt;
  bài tuyển người giữ venue; đề xuất bằng Plus Code; guard nhân viên không có
  SUSPEND_VENUE; quyền kỷ luật/gỡ cấm CLB; sân đã nhận quản lý; Google inactive giữ
  redirect đến OTP.
- Script smoke: `.expo/verification/smoke-parity-2026-10-29.py`; ảnh, request và
  `result.json`: `.expo/verification/parity-screens-2026-10-29` (gitignored).
- `git diff --check` thành công. Cả ba FE có working tree sạch và HEAD giữ nguyên
  các snapshot đã ghi ở đầu tài liệu. Chỉ Mobile có thay đổi; không tạo commit.

Giới hạn: export native xác minh bundle, chưa chạy các luồng mới trên thiết bị
Android/iOS. Smoke chặn toàn bộ API và WebSocket thật; không gửi hồ sơ, email, lời mời,
xóa tài khoản, nhập/xóa sân hoặc thực hiện giao dịch trên backend thật. Google SSO native
vẫn phụ thuộc hợp đồng chuyển phiên backend đã ghi trong `docs/google-login-native.md`.

## GOAT AI dạng bong bóng theo giao diện web (29/10/2026)

- Bỏ nút ngang GOAT AI trên Home, đặt launcher tròn có logo và chấm xanh trong
  layout Player. Nút nổi trên thanh tab hoặc vùng an toàn dưới màn hình chi tiết,
  giữ vị trí khi cuộn và không tạo lại navigator khi đăng nhập/đăng xuất.
- Bấm mở cửa sổ chat tại chỗ: header xanh đậm, trạng thái, nút thu nhỏ/đóng,
  dòng thông tin dữ liệu, avatar, bong bóng tin nhắn, 4 gợi ý nhanh và ô soạn cố định.
  Bố cục theo chiều rộng màn hình, safe area và IME; hỗ trợ theme sáng/tối.
- Thu nhỏ giữ bản nháp và cuộc trò chuyện; đóng xóa bản nháp và giữ các lượt hỏi.
  Chuyển tài khoản xóa trạng thái chat cũ. Giữ API/conversationId, thẻ dữ liệu,
  nguồn trích dẫn, feedback và deep link cũ; lỗi gửi hiện trong chat để thử lại.
- Khách xem lời chào và đăng nhập trước khi gửi câu hỏi, giữ phạm vi riêng tư hiện có.
- Source web chỉ được đọc: `ai-assistant-modal.component.{html,scss,ts}`.
  Mã dùng chung phía mobile nằm ở `assistant-window.tsx`, `assistant-widget.tsx`
  và `assistant-screen.tsx`.

Smoke trình duyệt dùng API mô phỏng: mở/thu nhỏ/đóng, giữ bản nháp và conversationId,
gợi ý, phản hồi, mở thẻ giữ query, tạo cuộc trò chuyện mới, lỗi/thử lại, guest guard,
chiều rộng 320/390/768/1024 px và theme tối. Ảnh/kết quả tại
`.expo/verification/assistant-widget-screens`; script tại
`.expo/verification/smoke-assistant-widget.py`.

Android emulator đã qua mở khung chat, focus ô nhập/IME, Back hiện lại bong bóng,
thu nhỏ giữ bản nháp, gửi câu hỏi và đóng/mở lại giữ lịch sử. Chạy trong experience
kiểm chứng riêng, mô phỏng toàn bộ API/WebSocket và storage phiên; không dùng hoặc
thay đổi tài khoản thật. Kết quả tại `assistant-widget-screens/native-result.json`,
ảnh `android-bubble.png`, `android-chat-open.png`, `android-keyboard.png`,
`android-reply.png` và `android-conversation-restored.png` trong cùng thư mục.
Thiết lập IME tạm dùng khi kiểm tra đã được khôi phục.

Đã qua check/lint/contracts, gồm contract giữ navigator ổn định khi thêm widget;
export Android/iOS/web tại `.expo/verification/assistant-widget` (132 route).
iOS được kiểm tra bundle, chưa chạy UI trên thiết bị iOS. Ba FE giữ nguyên.

## Rà lại dữ liệu, vé và các chức năng khác theo web (29/10/2026)

Nguồn vẫn là Auth `e210c56`, Admin `24bcfff`, Client `552c118`. Đã kiểm tra lại
HEAD với `git ls-remote origin refs/heads/main`, không fetch/pull hay thay đổi ba FE.

Phạm vi đọc lại gồm route/UI và API: đăng nhập/OTP/phiên, tìm sân/khung giờ/sân ngoài,
đặt sân/thanh toán/QR/hủy/hoàn/đánh giá, ngân hàng, Home/lịch cá nhân, chat/presence,
thông báo, bạn bè/bảng tin/CLB/giải/AI, hồ sơ chủ sân, quyền Admin, sân/doanh thu/
báo cáo Owner. Không coi việc có API hoặc nhãn “Đã có” là bằng chứng đủ cho hành vi UI.

Quét tĩnh các biểu thức HTTP trong infrastructure ghi nhận 9 ở Auth, 196 ở Admin,
186 ở Client. Các đường dẫn dựng động, method dùng chung, getPublic/getText/getBytes
được đối chiếu lại trong adapter mobile. Ví dụ chat/phân trang thành viên dùng helper,
cọc/hoàn cần đọc template, dữ liệu court được lấy từ overview và lịch CLB dùng trang
matches thay cho endpoint recent. File kiểm tra và inventory nằm tại
`.expo/verification/audit-http-parity.cjs`, `http-parity-inventory.json`.
Đây là công cụ hỗ trợ rà source, không phải phép đo bao phủ nghiệp vụ hoặc kiểm thử server.

| Sai lệch tìm thấy | Thay đổi mobile |
| --- | --- |
| Thẻ vé dùng tổng giá sân thay cho cọc/hoàn | 7 tab theo web; cuống ngày, sân/cơ sở, mã vé; tiền cọc, mất cọc do không đến, số tiền hoàn theo trạng thái hủy, hủy không hoàn cọc; tổng số vé và phân trang 12 |
| Lỗi tải dễ bị hiểu thành không có vé/ngân hàng | Trạng thái lỗi riêng và thử lại; retry giữ đúng trang; tải lại số đếm khi quay về danh sách |
| Chi tiết hủy hiển thị mã tiếng Anh và chỉ dẫn sang ngân hàng | Nhãn tiếng Việt, tiền/% hoàn, thời điểm gửi/xét duyệt, mã hoàn, lý do/phản hồi/lỗi; nhận hoặc thử hoàn ngay trên vé; theo dõi REFUND_PROCESSING |
| Thiếu vòng đi ngân hàng rồi trở lại vé | Nhận BANK_ACCOUNT_REQUIRED từ error/code, mở ngữ cảnh hoàn tiền, form khi chưa có tài khoản và nút quay lại đúng vé; focus tải trạng thái mới |
| QR không có thông báo giải thích khi vé không còn hiệu lực | Thông báo theo từng trạng thái; giữ QR ở CONFIRMED/CHECKED_IN/COMPLETED như web; thêm ngày nhận sân và đặt lại sân |
| Luồng hủy dùng Alert, chưa có cùng bước xem dự kiến hoàn trên web/mobile | Bảng xác nhận có chính sách/dự kiến hoàn/lý do, chặn gửi trống, giới hạn 1000 ký tự và lỗi thử lại; đánh giá tối đa 2000 ký tự |
| Home tính vé hoàn tiền là sân thường chơi, lịch có thể trùng/cũ | Chỉ đếm lượt hợp lệ đã tới ngày chơi, xếp theo ngày chơi gần nhất; loại lịch đã hết/giải nháp, không lặp booking của kèo; việc phản hồi/chọn sân/cọc/nhập tỷ số, bỏ nhắc cọc đã hết giữ chỗ |
| Chat chỉ nghe presence realtime, có thể báo online do chính mình | GET presence khi mở/nối lại, chỉ lấy đối phương/thành viên còn trong phòng; nhãn lần hoạt động gần nhất, bỏ sự kiện của mình, giữ realtime mới hơn phản hồi REST chậm; lỗi presence không chặn chat |
| Admin duyệt hồ sơ chủ sân còn gọi workflow cũ | PUT `/admin/owner-applications/{id}/viewed`, POST `/{id}/approve` và `/{id}/reject` với payload đúng FE Admin |

Kiểm chứng bổ sung:

- `npm run check`, `npm run lint`, `npm run test:contracts`. Contract mới tại
  `scripts/contracts-booking-parity-2026-10-29.cjs` kiểm tra nhánh cọc/hoàn/không hoàn,
  quyền claim/QR, lịch/việc cần làm, presence và đường dẫn/payload duyệt hồ sơ.
- Export Android/iOS/web 132 route tại `.expo/verification/booking-parity`.
- 15 nhóm smoke Edge thành công, 195 request mô phỏng, không lỗi JavaScript hoặc
  thiếu fixture. Toàn bộ HTTP/WebSocket được chặn: bộ lọc vé, tiền, phân trang,
  lỗi/thử lại, làm mới số đếm khi quay về, Home và sân thường chơi, claim/polling,
  thiếu ngân hàng/đích quay lại, QR/hủy lỗi/thử lại, đánh giá, lỗi ngân hàng,
  giao diện 320 px theme tối và 768 px; chat presence REST/realtime/sự kiện của mình,
  lỗi service và phản hồi REST chậm. Script `.expo/verification/smoke-booking-parity.py`,
  ảnh/request/kết quả tại `.expo/verification/booking-parity-screens`.
- Chạy lại 12 nhóm smoke đồng bộ 29/10 trước đó, 119 request giả lập, không lỗi JS
  hoặc thiếu fixture. Kết quả `.expo/verification/booking-parity-regression`.
- Android emulator với phiên hiện có: chỉ xem dữ liệu thật, xác nhận Tất cả 5,
  Sắp diễn ra 0, Đã chơi 1; thẻ hiện cọc/hoàn 90.000đ, chi tiết tách tổng 300.000đ,
  cọc 90.000đ và trả tại sân 210.000đ. Ảnh `android-tickets-real.png`,
  `android-ticket-money-refund-real.png`, `android-upcoming-empty-real.png`,
  `android-completed-filter-real.png`; kết quả `native-result.json` trong thư mục ảnh.

Các thao tác hủy/hoàn/đánh giá, lỗi ngân hàng và duyệt hồ sơ được kiểm tra với API
giả lập; không phát sinh giao dịch hoặc sửa dữ liệu backend thật. Chưa kiểm tra UI
trên thiết bị iOS. Google SSO native vẫn cần hợp đồng chuyển phiên backend nêu tại
`docs/google-login-native.md`; không tuyên bố mọi luồng tích hợp đã được xác minh.
