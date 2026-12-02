# Lịch Âm Dương Việt Nam

Lịch âm dương xem trên điện thoại, cài như app (PWA): https://lichvietnam.github.io

- Ngày âm, Can Chi, Tứ Trụ (năm đổi ở Lập Xuân, tháng theo Tiết), 24 tiết khí, Trực, giờ hoàng đạo, ngày Tam Nương / Nguyệt Kỵ, lễ tết.
- Đổi ngày Âm ⇄ Dương (1800–2200).
- Chạy offline sau lần mở đầu; có bản mới thì app hiện "Có bản mới — chạm để cập nhật".
- **Gia đình của tôi**: ảnh, sinh nhật, ngày giỗ (theo ngày dương hoặc âm), lời chào riêng… chỉ lưu trên máy người dùng, không nằm trong repo. Chuyển máy bằng "Xuất / Nhập file sao lưu".

## Cài vào điện thoại
- iPhone: mở link bằng **Safari** → nút Chia sẻ → **Thêm vào MH chính**.
- Android: mở bằng **Chrome** → **Cài đặt ứng dụng** (hoặc ⋮ → Thêm vào màn hình chính).
- Mở trong Zalo/Facebook thì không cài được — chọn "Mở bằng trình duyệt" trước.

## Sửa code
Code nguồn nằm trong `src/`. Đừng sửa thẳng `index.html` / `sw.js` — hai file này được tạo ra khi build.

```
npm install        # lần đầu
npm test           # kiểm thử thuật toán lịch
npm run build      # tạo index.html + sw.js
```

| Thư mục / file | Nội dung |
|---|---|
| `src/lich.js` | Thuật toán lịch (Hồ Ngọc Đức), Can Chi, Tứ Trụ, tiết khí, Trực, lễ tết |
| `src/app.jsx` | Giao diện chính |
| `src/family.jsx` | Mục "Gia đình của tôi" (IndexedDB, sao lưu) |
| `src/pwa.jsx` | Cài app, báo bản mới |
| `src/themes.js` | 3 giao diện màu, lời chào màn mở đầu |
| `src/index.template.html`, `src/sw.template.js` | Khung cho build |
| `tests/lich.test.mjs` | Kiểm thử (đổi lịch 1800–2199, Tết, nhuận, Lập Xuân, Trực, Giao thừa) |
| `tools/make_icons.py` | Tạo icon + ảnh xem trước |
| `vendor/` | React 18 (nhúng sẵn, không cần CDN) |
