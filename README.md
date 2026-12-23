# Chuse Shop

Web bán hàng đơn giản hơn Shopee, có lướt video dọc kiểu TikTok. Bắt đầu với quần áo trẻ em, sau đó là nail & spa.

- `web/`: web thật. Tài khoản, đăng hàng, tải ảnh và video, đặt hàng, trang shop, trang quản trị.
- `demo/`: bản thiết kế ban đầu, chạy không cần máy chủ. Giữ lại để tham khảo.

## Chạy web trên máy

Cần Node 22.19 trở lên. Không cần tài khoản Cloudflare.

```
cd web
npm install
npm run dev
```

Mở http://localhost:8790. Dữ liệu nằm trong `web/.wrangler/`, không lên GitHub, nên mỗi máy có dữ liệu riêng.

Khi `npm run dev` đang tắt:

- `npm run sample`: thêm 6 món mẫu vẽ bằng hình.
- `npm run admin -- 0901234567`: cho tài khoản đã đăng ký làm quản trị viên. Tải lại trang sẽ thấy nút "Quản trị".
- `npm test`: chạy thử toàn bộ máy chủ trên một cơ sở dữ liệu tạm.

## Đưa lên mạng

Cần tài khoản Cloudflare đã bật R2 (phải thêm thẻ, có 10 GB miễn phí mỗi tháng). Chạy trong `web/`:

1. `npx wrangler login`
2. `npx wrangler d1 create chuse-shop`, chép `database_id` vào `wrangler.jsonc`.
3. `npx wrangler r2 bucket create chuse-shop-media`
4. `npm run db:live`
5. `npm run deploy`. Web chạy ở địa chỉ `chuse-shop.<tên>.workers.dev`.
6. Đăng ký tài khoản của Chuse trên web, rồi `npm run admin -- <số điện thoại> --live`.
7. Có tên miền: thêm vào Cloudflare, rồi vào Worker `chuse-shop`, Settings, Domains & Routes, Add, Custom domain.

Sau này sửa code thì chỉ cần `npm run deploy`. Thêm file trong `migrations/` thì chạy `npm run db:live` trước.

Đăng nhập băm mật khẩu bằng PBKDF2 100.000 vòng. Gói Workers miễn phí chỉ cho 10 ms CPU mỗi lượt, có thể không đủ. Nếu đăng nhập báo lỗi 1102 thì nâng lên Workers Paid (từ 5 USD một tháng), đừng giảm số vòng băm.

## File trong `web/`

- `src/index.js`: đường dẫn API, link sản phẩm có ảnh và giá khi gửi Zalo, Facebook.
- `src/auth.js` tài khoản, `src/media.js` ảnh và video, `src/shop.js` shop và hàng, `src/orders.js` đơn và voucher, `src/admin.js` quản trị.
- `src/after.js`: sau khi mua (nhận hàng, trả hàng, đánh giá, doanh thu) và việc chạy tự động mỗi giờ; `src/strikes.js`: điểm phạt.
- `src/chat.js` chat, `src/notify.js` và `src/push.js` thông báo, `src/fees.js` thu phí, `src/sweep.js` dọn ảnh mỗi ngày.
- `src/codes.js` mã giảm giá, `public/vouchers.js` bảng chọn, đổi, nhập voucher.
- `src/likes.js`, `public/likes.js` món yêu thích; `public/me.js` mục Tôi: đơn hàng, yêu thích, voucher, đăng nhập.
- `public/talk.js` chat và thông báo, `public/sw.js` nhận báo tin của trình duyệt, `public/policy.js` trang chính sách.
- `public/price.js`, `public/risk.js`, `public/rules.js`, `public/places.js`: công thức giá, dấu hiệu món đáng ngờ, các hạn và mức phạt, tỉnh thành và ngày giao dự kiến. Dùng chung cho trình duyệt và máy chủ.
- `public/app.js` chuyển trang, `shop.js` trang khách, `cart.js` giỏ, đặt hàng, trang đơn, `after.js` các màn sau khi mua, `sell.js` trang người bán, `desk.js` quản trị, `worlds.js` ngành hàng.
- `migrations/`: cấu trúc cơ sở dữ liệu.

Quyết định đã chốt và việc còn lại: xem [NOTES.md](NOTES.md). Chạy demo: `python -m http.server 5178 --directory demo`.
