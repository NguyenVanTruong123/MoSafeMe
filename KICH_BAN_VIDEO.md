# Kịch bản video demo MoSafeMe

Bản quay: `video_demo/out/MoSafeMe_demo_khong_loi.mp4`. Dài 2 phút 49 giây, 1920x1080, chưa có tiếng.
Từng cảnh nằm riêng trong `video_demo/out/` để cắt, ghép lại tuỳ ý.

Lời đọc dưới đây đã tính cho vừa thời lượng từng cảnh (đọc khoảng 2,5 chữ mỗi giây, giọng thong thả).
Nếu đọc dài hơn, cắt bớt đoạn cuộn chậm ở cảnh 3 và cảnh 5.

| Thời điểm | Cảnh | File |
|---|---|---|
| 0:00 – 0:14 | 1. Mở đầu: tin nhắn lừa đảo | intro.mp4 |
| 0:14 – 0:25 | 2. Logo, tên, minh hoạ bôi đen | brand.mp4 |
| 0:25 – 0:59 | 3. Tin nhắn giả giáo viên → 🔴, rồi hỏi AI | 3-cap-cuu.mp4 |
| 0:59 – 1:23 | 4. Bôi đen bài có link lạ → 🟡 | 5-link-gia.mp4 |
| 1:23 – 1:50 | 5. Chụp vùng Alt + A, tin rao kèm mã QR → 🔴 | 6-chup-vung.mp4 |
| 1:50 – 2:08 | 6. Bài bình thường, bài đang cảnh báo → không đỏ | 7-khong-bao-oan.mp4 |
| 2:08 – 2:21 | 7. Tiện ích trên Wikipedia | 8-tien-ich.mp4 |
| 2:21 – 2:33 | 8. Bên trong MoSafeMe | how.mp4 |
| 2:33 – 2:42 | 9. Số liệu đánh giá | stats.mp4 |
| 2:42 – 2:49 | Kết | outro.mp4 |

Quay lại: chạy web ở localhost:3000, rồi trong `video_demo/`: `node quay-canh.mjs` (cảnh demo trên trang),
`node quay-tien-ich.mjs` (tiện ích, cần đặt EXT_PAGE), `node render-title.mjs` (cảnh chữ), `node ghep.mjs` (ghép).

---

## 1. Mở đầu (0:00 – 0:14)

**Hình:** các tin nhắn lừa đảo hiện dần, bị đánh dấu đỏ; rồi chữ lớn "Mỗi ngày, hàng trăm tin nhắn. Kẻ gian lẫn trong số đó."

**Lời:**
> Mỗi ngày ta đọc hàng trăm tin nhắn. Kẻ gian lẫn vào đó: giả người quen, giả công an, gửi link và mã QR giả.
> Và thường, khi nhận ra thì tiền đã chuyển đi.

## 2. Giới thiệu (0:14 – 0:25)

**Hình:** logo khiên, tên MoSafeMe, minh hoạ bôi đen một câu rồi bấm khiên ra "Nguy hiểm".

**Lời:**
> MoSafeMe là trợ lý nhận biết lừa đảo ngay trên trang bạn đang đọc. Bôi đen, bấm khiên,
> và bạn biết mức rủi ro, kèm bằng chứng.

## 3. Tin nhắn giả giáo viên, rồi hỏi AI (0:25 – 0:59)

**Hình:** trang mạng xã hội giả lập, mở tin nhắn của "cô chủ nhiệm" báo con cấp cứu, bấm Kiểm tra cuộc trò chuyện.
Ra 🔴 Nguy hiểm: số điện thoại có trong danh sách cảnh báo. Bấm "Trao đổi thêm với AI", gõ
"Lỡ đó đúng là cô giáo thật thì sao? Mình nên làm gì?", AI trả lời cách xác minh.

**Lời:**
> Đây là mạng xã hội giả lập, mọi số liệu là minh hoạ. Cô giáo báo con bị ngất, cần chuyển gấp viện phí.
> MoSafeMe đánh giá Nguy hiểm, vì số điện thoại này có trong danh sách cảnh báo, cùng bốn dấu hiệu
> trong lời lẽ. Còn băn khoăn? Hỏi thẳng AI. AI không nói thay bạn, mà chỉ cách tự xác minh:
> gọi lại số bạn đã biết, hỏi phụ huynh khác, đến tận bệnh viện.

## 4. Bôi đen bài có link lạ (0:59 – 1:23)

**Hình:** bài "Săn Mã Giảm Giá", chữ ghi momo.vn/hoan-tien nhưng link thật là tên miền khác. Bôi đen, bấm khiên.
Ra 🟡 Đáng ngờ, bằng chứng chỉ ra địa chỉ thật là trang lạ giả làm ví điện tử.

**Lời:**
> Chữ trên bài ghi momo chấm vn, nhưng địa chỉ thật phía sau là một tên miền lạ.
> MoSafeMe đọc địa chỉ thật của link chứ không tin chữ hiển thị, và nhắc bạn
> đừng nhập mật khẩu hay mã OTP vào đó.

## 5. Chụp vùng, tin rao kèm mã QR (1:23 – 1:50)

**Hình:** mục Chợ, tin "Honda SH thanh lý kho hải quan". Bấm Alt + A, khoanh vùng tin rao và mã QR,
đồng ý gửi ảnh. Ra 🔴: tài khoản trong mã QR có trong danh sách cảnh báo.

**Lời:**
> Lừa đảo nhiều khi nằm trong ảnh. Bấm Alt A, khoanh vùng. MoSafeMe đọc mã QR ngay trên máy,
> lấy ra ngân hàng và số tài khoản, rồi đối chiếu danh sách cảnh báo. Ảnh chỉ được gửi khi bạn đồng ý,
> và không được lưu lại.

## 6. Không báo oan (1:50 – 2:08)

**Hình:** bài ảnh du lịch → ⚪ Chưa thấy dấu hiệu. Bài nhóm cư dân đang cảnh báo lừa đảo → không bị đánh đỏ.

**Lời:**
> Một trợ lý tốt không báo động lung tung. Bài bình thường, bài đang cảnh báo người khác đều không bị đánh đỏ.
> Và MoSafeMe không bao giờ nói "an toàn", chỉ nói "chưa thấy dấu hiệu".

## 7. Tiện ích trên trang thật (2:08 – 2:21)

**Hình:** tiện ích MoSafeMe trên bài Wikipedia "Lừa đảo mổ lợn": bôi đen đoạn mở đầu, bấm khiên, ra ⚪.

**Lời:**
> Tất cả chạy trên mọi trang web qua tiện ích Chrome và Edge. Bài viết giải thích về lừa đảo
> không phải là lừa đảo, nên không bị báo nhầm.

## 8. Bên trong MoSafeMe (2:21 – 2:33)

**Hình:** sơ đồ 5 bước: Nội dung → Che thông tin → Code đo đạc → AI gắn nhãn → Luật quyết định; ba mức kết quả.

**Lời:**
> Thông tin nhạy cảm được che trước khi gửi AI. Code đo những gì đo được, AI gắn nhãn kèm trích dẫn,
> và chỉ có bằng chứng mới được kết luận Nguy hiểm.

## 9. Số liệu (2:33 – 2:42)

**Hình:** 93% · 206/207 · 0.

**Lời:**
> Trên bộ thử độc lập 45 mẫu: đúng 93% ngay lần đầu. Sau khi chỉnh luật: đúng 206 trên 207 mẫu,
> không đánh đỏ nhầm bài thật nào.

## Kết (2:42 – 2:49)

**Lời:**
> MoSafeMe. Đọc giúp bạn, trước khi bạn chuyển tiền.

---

## Ghi chú

- Số liệu ở cảnh 9 lấy từ lần chấm ngày 03/12/2026; nếu chấm lại ra số khác thì sửa `video_demo/scenes.html` rồi dựng lại.
- Kết quả AI có thể khác chút ít mỗi lần quay (câu trả lời chat, số dấu hiệu). Nếu quay lại, xem lại lời cảnh 3.
- Không quay trang của tổ chức có thật làm ví dụ lừa đảo. Giữ dòng "dữ liệu minh hoạ" trong khung hình.
