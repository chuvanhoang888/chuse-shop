# Ghi chú dự án

Cập nhật 22/12/2026.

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
- Tìm kiếm trả về cả dịch vụ nail. Nút "Xem thử menu 6 ngành" ở chân trang chỉ để xem trước, bỏ đi khi làm bản thật.

## Chưa làm

- Tài khoản, máy chủ, thanh toán, tên miền.
- Trang đơn hàng cho shop.
- Tồn kho theo từng màu (hiện chỉ theo size).
- Khối lượng gói hàng để tính phí ship.
- Trang duyệt hàng riêng cho Chuse (hiện là nút "Duyệt thử").
- Trang riêng trên máy chủ cho từng sản phẩm, để link gửi Zalo, Facebook hiện ảnh và giá.
- Thử trên điện thoại thật, với ảnh và video thật.

## Cần hỏi luật sư

- Trần giảm giá 50% có tính tổng các khuyến mãi cộng dồn không.
- Mốc bắt buộc xác thực người bán: 1/7/2026 hay 1/1/2027 (các nguồn nói khác nhau).
- Thủ tục đăng ký sàn, thuế, giấy công bố hợp quy cho đồ trẻ em (Thông tư 21/2017/TT-BCT và bản sửa đổi 2026).
