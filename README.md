# Chuse Shop

Bản demo thiết kế web bán hàng: đơn giản hơn Shopee, có lướt video dọc kiểu TikTok. Bắt đầu với quần áo trẻ em, sau đó là nail & spa. HTML, CSS và JavaScript thuần, không cần build.

## Chạy

Cần Python 3. Từ thư mục gốc:

```
python -m http.server 5178 --directory demo
```

Mở http://localhost:5178. Dữ liệu người dùng (giỏ hàng, shop, voucher) nằm trong localStorage của trình duyệt, nên không đi theo repo.

## File

- `demo/index.html`: khung trang. Sửa CSS hoặc JS thì tăng số `?v=` để trình duyệt tải bản mới.
- `demo/art.js`: dữ liệu mẫu (sản phẩm, sale, khuyến mãi, phí) và hình vẽ SVG.
- `demo/app.js`: giao diện, giỏ hàng, chuyển trang, trang cho người bán.
- `demo/style.css`: giao diện.

## Trang

`#home` đồ trẻ em, `#nail` nail & spa, `#sale` săn sale, `#sp-<id>` chi tiết sản phẩm, `#gian-hang` gian hàng của shop. Người bán: `#ban-hang` (mở shop, danh sách hàng), `#dang-mon`, `#khuyen-mai`, `#danh-muc`, `#ho-so`.

Quyết định đã chốt và việc còn lại: xem [NOTES.md](NOTES.md).
