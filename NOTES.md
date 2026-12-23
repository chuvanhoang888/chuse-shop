# Ghi chú dự án

Cập nhật 23/12/2026.

## Đã chốt

- Web giống Shopee nhưng đơn giản, dễ dùng, đẹp, chuyển động sống động.
- Mỗi ngành hàng một phong cách: đồ trẻ em dễ thương; nail và đồ người lớn sang trọng; đồ điện tử sau này khác nữa.
- Về lâu dài cho shop khác tự đăng hàng và tự tạo danh mục. Lợi thế là phí sàn thấp.
- Phí 6% mỗi món bán được (`CHUSE_FEE` trong `demo/art.js`), tính trên tiền hàng sau giảm. Chưa trừ thử phí cổng thanh toán, hoàn hàng, hỗ trợ khách.
- Voucher, freeship và giảm khi mua nhiều của Chuse chỉ áp cho hàng Chuse.
- Shop khác tự chọn và tự cài khuyến mãi của mình, tự chịu phần giảm.
- Khuyến mãi cộng dồn giảm hơn nửa giá thì chỉ cảnh báo shop, không chặn.
- Mở shop và đăng món phải rõ ràng như Shopee nhưng càng dễ càng tốt.
- Đồ trẻ em có chuyển động hoạt hình với chú vịt riêng của Chuse (`duck` trong `demo/art.js`). Đang thử ở 3 chỗ: thêm vào giỏ, lục túi áo, giỏ trống. Trang nail và trang người bán không dùng vịt.
- Ngành hàng nằm trong một danh sách `WORLDS` ở `demo/art.js`; menu, chân trang và bảng ngành tự vẽ theo đó. Máy tính: từ 4 ngành thì có nút "Tất cả". Điện thoại: từ 3 ngành thì gom thành một nút. Mỗi ngành mới vẫn cần trang riêng trong `PAGES` (`demo/app.js`) và giao diện riêng trong `demo/style.css`.
- Shop khác không được thêm mục vào menu chung; danh mục riêng chỉ nằm trong gian hàng của họ.
- Nút vào shop nằm trên đầu trang (máy tính) và ở thanh dưới (điện thoại): "Bán hàng" khi chưa có shop, "Shop của tui" khi đã có trên máy tính. Số đỏ là số việc shop phải sửa. Nút "Quản trị" (hình khiên) cũng ở đầu trang; bản thật chỉ hiện với tài khoản của Chuse. Nút quan trọng không được chỉ nằm ở chân trang.
- Trang quản trị trong demo ở `#quan-tri`: duyệt hàng, duyệt và khóa shop, hàng của Chuse, phí và ngành hàng. Shop không tự duyệt hàng của mình. Hàng chỉ lên trang khách khi cả món lẫn shop đều được duyệt. Trả lại hay khóa phải ghi lý do.
- Mức phí và ngành hàng chỉnh ở trang quản trị; `CHUSE_FEE` chỉ là số mặc định. Ngành thêm mới hiện trang "Sắp mở" cho tới khi có giao diện riêng.
- Tìm kiếm trả về cả dịch vụ nail. Nút "Xem thử menu 6 ngành" ở chân trang chỉ để xem trước, bỏ đi khi làm bản thật.

## Web thật (`web/`)

- Chạy trên Cloudflare: Workers, D1 (dữ liệu), R2 (ảnh, video, giấy tờ).
- Khách mua không cần tài khoản. Bản đầu chỉ trả tiền khi nhận hàng, phí ship một mức 25.000đ cho mỗi shop gửi (chỉnh ở Quản trị, Cài đặt).
- Giá, khuyến mãi và kho do máy chủ tính lại khi đặt. Khách bấm hai lần vẫn chỉ ra một đơn. Hủy hay hoàn đơn thì hàng về lại kho.
- Kho theo từng màu và size.
- Chuse duyệt hồ sơ shop một lần. Shop đã duyệt thì đăng hay sửa món nào cũng bán ngay (chốt 23/12/2026, thay cho cách duyệt từng món trong demo).
- Món phải chờ người xem: có cách liên hệ ngoài, nhắc nhãn hiệu hoặc nhân vật, giá dưới 30.000đ, hoặc từng bị gỡ. Luật nằm trong `web/public/risk.js`. Máy chỉ đọc chữ và giá, không hiểu ảnh.
- Quy trình bám theo Shopee, rút gọn (chốt 23/12/2026). Các con số nằm trong `web/public/rules.js`, là số Chuse chọn, không phải số chính thức của Shopee, trừ 15 ngày trả hàng và 30 ngày đánh giá:
  - Shop nhận đơn trong 2 ngày, giao cho shipper trong 3 ngày, quá hạn thì đơn tự hủy và shop bị 1 điểm. Đơn đang giao tự hoàn thành sau 14 ngày; khách bấm "Đã nhận được hàng" thì xong sớm hơn.
  - Trả hàng trong 15 ngày. Shop có 3 ngày trả lời; từ chối, im lặng hoặc không hoàn tiền thì Chuse xử. Hoàn tiền xong thì đơn đó không tính phí.
  - Đánh giá trong 30 ngày, chỉ người đã nhận hàng, sửa một lần, có hỏi mặc chật, vừa hay rộng. Shop trả lời được, không ẩn được; chỉ Chuse ẩn được.
  - Điểm phạt giữ 90 ngày: bị gỡ món 2 điểm; trễ hạn, tự hủy đơn, thua khiếu nại 1 điểm. Từ 12 điểm thì ngưng đăng món mới. Hàng của Chuse không tính điểm.
- Thời gian giao (chốt 23/12/2026):
  - Mỗi món chọn "Có sẵn" hoặc "Đặt trước" 5 đến 15 ngày. Đơn có món đặt trước thì hạn giao shipper dài theo món lâu nhất, thay cho 3 ngày.
  - Mỗi shop đặt số ngày giao cho cùng tỉnh và tỉnh khác, mặc định 1 đến 2 và 3 đến 5 ngày. Không đặt riêng từng tỉnh, để shop nhỏ khỏi ngại.
  - Tỉnh tính theo 34 tỉnh thành mới; gõ tên cũ (Bình Dương, Phú Yên) vẫn nhận ra. Không nhận ra thì tính như tỉnh khác.
  - Đơn lưu ngày đã hẹn, shop đổi cài đặt không ảnh hưởng đơn cũ. Đây là ước lượng của shop, chưa lấy từ đơn vị giao hàng. Trễ ngày hẹn chưa bị điểm phạt.
- Trả hàng và đánh giá đính kèm được 3 ảnh, khách không cần tài khoản. Hoàn tiền là shop tự chuyển khoản, web không giữ tiền.
- Khách báo cáo được món của shop khác. Báo cáo không tự gỡ hàng, để shop đối thủ không lợi dụng.
- Đang đóng đăng ký shop mới. Bật ở Quản trị, Cài đặt khi xong thủ tục sàn.
- Nail & Spa đang ẩn. Bật ở Cài đặt thì hiện trang "sắp mở".
- Giấy tờ của shop chỉ chủ shop và quản trị viên xem được.
- Tủ đồ gia đình Tết, đặt lịch và bảng giá nail chỉ có trong demo, chưa làm ở web thật.

## Mục Tôi của khách

- `/tai-khoan`: tổng quan, đơn hàng lọc theo trạng thái, yêu thích, voucher. Điện thoại có nút Tôi ở thanh dưới, giỏ hàng chuyển lên góc trên.
- Không cần tài khoản vẫn xem được đơn đặt và món đã lưu trên máy đó. Đăng nhập thì món đã lưu chuyển vào tài khoản và xóa khỏi máy. Mỗi tài khoản lưu tối đa 300 món.

## Mua ngay và voucher

- Mua ngay đi thẳng tới đặt hàng với đúng một món, giỏ giữ nguyên. Đổi số lượng ngay trong đơn.
- Mỗi gói hàng (mỗi shop) dùng một voucher: của shop, voucher mỗi ngày của Chuse, hoặc mã. Freeship tính thêm ngoài voucher.
- Web tự chọn cái giảm nhiều nhất. Bằng nhau thì dùng voucher của shop trước để khách giữ lại cái của mình. Khách bấm vào dòng voucher trong giỏ hoặc lúc đặt hàng để đổi, bỏ, hay nhập mã.
- Shop tự tạo mã ở Khuyến mãi, Chuse tạo mã cho hàng Chuse cũng ở đó. Mã chỉ dùng cho hàng của shop tạo ra nó, shop chịu phần giảm. Đơn tối thiểu ít nhất gấp đôi mức giảm. Tối đa 20 mã đang chạy mỗi shop.
- Mã hiện cho mọi khách, hoặc mã kín chỉ người biết mới nhập được.
- Mỗi mã dùng một lần cho mỗi số điện thoại và mỗi tài khoản. Đơn hủy hoặc giao không được thì lượt được trả lại; trả hàng sau khi đã nhận thì không.
- Voucher hết hiệu lực lúc bấm đặt thì đơn dừng lại và web chọn cái tốt nhất còn lại, không âm thầm tính giá cao hơn.

## Chat, thông báo, dọn ảnh

- Khách cần tài khoản để nhắn shop. Trang chat tự hỏi tin mới mỗi 5 giây, chuông mỗi 60 giây, chỉ khi đang mở trang.
- Báo tin của trình duyệt không mang nội dung: máy nhận xong mới hỏi web lấy tin. Khóa ký do web tự tạo, lưu trong bảng `secrets`.
- Đơn mới báo chủ shop: chuông, báo về máy đã bật, và khi đang mở web thì kêu “ting” kèm thẻ “Xem đơn” (hỏi tin mới mỗi 30 giây, kể cả khi tab nằm nền). Trình duyệt chỉ cho phát tiếng sau lần chạm đầu tiên vào trang.
- Shop chưa nhận đơn thì được nhắc sau 2 giờ và 12 giờ, gộp mỗi shop một tin, chỉ từ 8 giờ sáng tới 22 giờ. Còn 1 ngày thì nhắc lần cuối. Các mốc nằm trong `public/rules.js`.
- Trang shop và Quản trị hiện khung “Bật báo tin” cho tới khi bật; bấm “Để sau” thì ẩn một ngày. Nút “Gửi thử” ở trang Đơn hàng.
- Bước sau: báo qua Zalo OA khi đã có đơn thật.
- Mỗi ngày 2 giờ sáng: xóa ảnh và video quá 30 ngày không còn chỗ nào dùng, thông báo quá 60 ngày. Thêm chỗ lưu ảnh mới thì phải thêm vào danh sách trong `src/sweep.js`, nếu không ảnh sẽ bị xóa.

## Bảo mật

Đã có, và có test tấn công trong `test/run.mjs`, nhóm “chống tấn công”:

- Giá, giảm giá, tổng tiền tính lại ở máy chủ. Mọi câu SQL dùng tham số. Mỗi shop chỉ đụng được đơn và hàng của mình.
- CSP chặn script lạ dù có lọt vào trang. Đặt ở hai nơi phải giống nhau: `public/_headers` và `GUARD` trong `src/index.js`. Thêm dịch vụ ngoài (Turnstile, thống kê) thì phải thêm tên miền vào cả hai.
- Đăng nhập: 10 lần sai mỗi số trong 15 phút, chặn mật khẩu dễ đoán, phiên quản trị 7 ngày. Nhà mạng IPv6 tính theo dải /64.
- Một địa chỉ mạng gửi tối đa 600 yêu cầu mỗi phút (`GATE` trong `wrangler.jsonc`), mỗi đơn tối đa 30 món.
- Ảnh và video hàng chỉ tải được khi có shop. Giấy tờ chỉ chủ shop và quản trị viên xem được.

Biết trước, chưa chặn được:

- Bot dùng nhiều địa chỉ mạng vẫn đặt được đơn ảo và mở nhiều tài khoản gom voucher. Cần Turnstile và xác minh số điện thoại.
- Quản trị chỉ có một lớp mật khẩu.
- Người biết số điện thoại của một tài khoản có thể cố tình gõ sai để số đó tạm không đăng nhập mới được. Máy đang đăng nhập không bị ảnh hưởng.
- Shop có thể báo “Khách không nhận” để né phí 6%. Nên xem shop nào có tỷ lệ này cao bất thường.
- Shop tự đặt hàng của mình rồi tự đánh giá 5 sao.

Khi đưa lên mạng: bật xác thực hai lớp cho Cloudflare và GitHub, dùng số điện thoại riêng cho tài khoản quản trị (không phải số công khai của Chuse), bật Bot Fight Mode, đặt cảnh báo chi phí, sao lưu D1 định kỳ ra ngoài, tắt địa chỉ `workers.dev` sau khi có tên miền.

## Chưa làm

- Thanh toán chuyển khoản hoặc ví; kết nối đơn vị giao hàng, phí ship theo cân nặng và nơi nhận.
- Báo qua Zalo, email hoặc SMS. Hiện có chuông trên web và báo tin của trình duyệt. Phần báo tin chưa thử với máy chủ báo tin thật; iPhone phải thêm web vào màn hình chính.
- Quên mật khẩu tự làm. Hiện khách gọi Chuse, quản trị viên tạo mật khẩu tạm.
- Xác minh số điện thoại khi đăng ký và khi đặt hàng, nên có thể có đơn ảo.
- Thu phí tự động. Hiện shop chuyển khoản, quản trị viên đánh dấu “Đã thu” từng tháng.
- Trang Chính sách mới là bản nháp, cần luật sư xem. Điền chủ quản trang web ở Quản trị, Cài đặt trước khi bán thật.
- Nộp giấy công bố hợp quy cho từng món.
- Thử trên điện thoại thật, với ảnh và video thật. Video iPhone (HEVC) có thể không phát được trên một số máy Android.

## Cần hỏi luật sư

- Trần giảm giá 50% có tính tổng các khuyến mãi cộng dồn không.
- Mốc bắt buộc xác thực người bán: 1/7/2026 hay 1/1/2027 (các nguồn nói khác nhau).
- Thủ tục đăng ký sàn, thuế, giấy công bố hợp quy cho đồ trẻ em (Thông tư 21/2017/TT-BCT và bản sửa đổi 2026).
