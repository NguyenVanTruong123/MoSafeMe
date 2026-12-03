# MoSafeMe: luồng và luật theo nhánh

Chốt đến ngày 01/12/2026. 🔴 Nguy hiểm · 🟡 Đáng ngờ · ⚪ Chưa thấy dấu hiệu (không ghi "an toàn").

## Luồng chung

**Luồng:**

```text
Bôi đen chữ / chọn ảnh
        │
        ▼
Kiểm đầu vào, giới hạn lượt ── không đạt ──► Báo lỗi
        │ đạt
        ▼
Bóc tách
        │
        ├──► Nhánh link ──────────────► phiếu ─┐
        ├──► Nhánh trang đang xem ────► phiếu ─┤
        ├──► Nhánh email ─────────────► phiếu ─┤
        ├──► Nhánh số điện thoại ─────► phiếu ─┤
        ├──► Nhánh tài khoản ─────────► phiếu ─┤
        └──► Nhánh nội dung (che dữ liệu) ─────┤
                                               ▼
                       Gộp phiếu + bài đã che + kịch bản
                                               │
                                               ▼
                       AI (gọi 1 lần): nhãn, câu trích, tóm tắt
                                               │
                                               ▼
                       Code kiểm câu trích ── sai ──► bỏ phần đó
                                               │
                                               ▼
                       Luật từng nhánh
                                               │
                                               ▼
                       Mức chung = mức cao nhất
                                               │
                                               ▼
                       Hiển thị: mức, lý do, nguồn
```

**Luật:**
- Mức chung = mức cao nhất của mọi luật khớp. Nhiều 🟡 vẫn là 🟡.
- 🔴 chỉ khi có bằng chứng code đo được. AI chỉ điền nhãn, không quyết mức.
- Che dữ liệu nhạy cảm trước khi gửi AI. Không lưu, không ghi log nội dung.

**Khi AI lỗi** (lỗi mạng, hết hạn mức, quá giờ, trả sai định dạng):

Phiếu do code ghi trước khi gọi AI, nên luật không cần AI vẫn chạy.

```text
Các nhánh (code) ──► phiếu ──► AI ──► nhãn thêm
                       │                 │
                       ▼                 ▼
                    LUẬT (code áp) ◄─────┘
AI lỗi: chỉ mất nhãn thêm
```

| Luật | AI lỗi |
|---|---|
| Không cần AI: N1, LK1–LK6, N3, N4, TK1, TK3 | Vẫn chạy |
| Cần AI: N2, MD1, EM1, DT1–DT3, TK2, TK4, ND0–ND13 | Bỏ qua |

- Có luật khớp: hiện mức, lý do và câu "Chưa phân tích được bằng AI, có thể còn dấu hiệu khác".
- Không luật nào khớp: **không hiện ⚪**, báo "Chưa phân tích xong, hãy thử lại".

---

## Nhánh link

**Luồng:**

```text
Trình duyệt lọc link nội bộ của trang
        │
        ▼
Tách link
        │
        ▼
Tìm link đích (tối đa 3 link)
        │
        ├─ chuyển sang trang khác ─► ghi chú đích, kiểm CẢ gốc và đích
        ├─ không chuyển ───────────► kiểm link gốc
        ├─ không vào được ─────────► kiểm link gốc
        │                              (rút gọn: LK3; link thường: ghi chú)
        └─ link thứ 4 trở đi ──────► không tìm đích, xử lý như "không vào được"
        │
        ▼
Kiểm: Google ┃ Tuổi tên miền ┃ Cấu trúc địa chỉ
        │
        ▼
Phiếu link ─► Gộp ─► AI ghi từng tên miền: mạo danh?, tên hãng
        │
        ▼
Luật link
```

**Luật:**

| Mã | Nếu | Mức |
|---|---|---|
| N1 | Google cảnh báo | 🔴 |
| N2 | Tên miền tráo chữ giống tên hãng AI đọc được | 🔴 |
| MD1 | AI nhận định tên miền mạo danh | 🟡 |
| LK1 | Dùng `@`, trộn bảng mã, dùng số IP | 🟡 |
| LK2 | Tên miền mới dưới 30 ngày | 🟡 |
| LK3 | Link rút gọn không tìm được đích, đích bị chặn hoặc chuyển quá nhiều lần | 🟡 |
| LK4 | Chữ hiển thị là một địa chỉ, bấm vào sang địa chỉ khác | 🟡 |
| LK6 | Địa chỉ viết biến dạng để né lọc | 🟡 |

- Chuyển trang mà tìm được đích: chỉ ghi chú đích.
- Link thứ 4 trở đi: không tìm đích, vẫn kiểm Google, tuổi tên miền, cấu trúc địa chỉ, MD1, N2.
- Link rút gọn không dẫn ra được trang khác (hết hạn, quá giờ, trang trung gian, chuyển bằng JavaScript) tính là không xác minh được (LK3).
- Giới hạn: app chỉ đi theo lệnh chuyển hướng của máy chủ, không chạy trang web.

**Link không vào được** (hoặc chưa kiểm đích): liệt kê đủ lý do, lấy mức cao nhất.

| Loại | Kiểm địa chỉ ra | Người dùng thấy | Mức |
|---|---|---|---|
| Link thường | Không dính luật | "Chưa mở được trang này, chưa thấy dấu hiệu" | ⚪ |
| Link thường | MD1, LK1, LK2… | "Chưa mở được trang này" + lý do | 🟡 |
| Link thường | Google hoặc tráo chữ | "Chưa mở được trang này" + lý do | 🔴 |
| Link rút gọn | Không dính luật khác | "Không xác minh được link rút gọn này dẫn đi đâu" | 🟡 |
| Link rút gọn | MD1, LK4, LK6… | Câu trên + lý do | 🟡 |
| Link rút gọn | Google | Câu trên + lý do | 🔴 |

Link chưa kiểm đích (thứ 4 trở đi) ghi "Chưa kiểm đích" thay cho "Chưa mở được trang này".
- Đuôi rủi ro, không https, punycode, cổng lạ, nhiều tên miền phụ: chỉ ghi chú.

---

## Nhánh trang đang xem

**Luồng:**

```text
Tên miền trang đang mở (không truy cập trang)
        │
        ▼
Kiểm: Google ┃ Tuổi tên miền ┃ Cấu trúc địa chỉ
        │
        ▼
Phiếu trang ─► Gộp ─► AI ghi: mạo danh?, tên hãng
        │
        ▼
Luật trang đang xem
```

**Luật:** N1, N2, MD1, LK1, LK2 như nhánh link. Lý do ghi thêm "Trang bạn đang xem:".

---

## Nhánh ảnh / QR

**Luồng:**

```text
Ảnh (tải lên hoặc chụp vùng)
        │
        ▼
Đọc QR trong trình duyệt
        │
        ▼
Người dùng chọn
        │
        ├─ Gửi ảnh ─────────► AI chép chữ trong ảnh ─┐
        │                        └─ lỗi: có QR thì kiểm QR tiếp,
        │                                không có QR thì báo lỗi
        └─ Chỉ kiểm tra QR ──────────────────────────┤
                                                     ▼
                      Link, chữ ──────────► các nhánh tương ứng
                      QR chuyển tiền: gói riêng (ngân hàng, số tài khoản,
                                      số tiền) ──► nhánh tài khoản
```

**Luật:** không có luật riêng.

- AI không đọc được chữ mà ảnh có QR: vẫn kiểm QR, báo "Chưa đọc được chữ trong ảnh".
- Trang đang xem chỉ gửi kèm khi **chụp vùng** trên trang. Ảnh tải từ máy thì không gửi.

---

## Nhánh email

**Luồng:**

```text
Chữ chưa che
        │
        ▼
Tìm email ── không có ──► bỏ qua nhánh
        │
        ▼
Lấy tên miền sau @
        │
        ▼
Hộp thư miễn phí?
        ├─ có ─────────────────┐
        └─ không ─► Tra Google ┤
                               ▼
Phiếu email ─► Gộp ─► AI ghi: ai đang nói, loại tổ chức, tên hãng, mạo danh?, câu trích
        │
        ▼
Kiểm câu trích ── sai ──► bỏ phần AI ghi
        │
        ▼
Luật email
```

**Luật:**

| Mã | Nếu | Mức |
|---|---|---|
| N1 | Google cảnh báo tên miền | 🔴 |
| N2 | Tên miền tráo chữ giống tên hãng AI đọc được | 🔴 |
| MD1 | AI nhận định tên miền mạo danh (bỏ qua hộp thư miễn phí) | 🟡 |
| EM1 | Tổ chức tự lên tiếng, là ngân hàng, ví hoặc cơ quan nhà nước, mà dùng hộp thư miễn phí | 🟡 |

---

## Nhánh số điện thoại

**Luồng:**

```text
Chữ chưa che
        │
        ▼
Tìm số ── không có ──► bỏ qua nhánh
        │
        ▼
Chuẩn hoá, xem nước và loại số ── không hợp lệ ──► bỏ số đó
        │
        ▼
So danh sách số bị cảnh báo
        │
        ▼
Phiếu số điện thoại (số đã che) ─► Gộp ─► AI ghi: ai đang nói, tự xưng là ai, nhờ gọi để làm gì, câu trích
        │
        ▼
Kiểm câu trích ── sai ──► bỏ phần AI ghi
        │
        ▼
Luật số điện thoại
```

**Luật:**

| Mã | Nếu | Mức |
|---|---|---|
| N3 | Khớp đúng cả số trong danh sách cảnh báo còn hạn (bài cảnh báo nêu số này thì chỉ ghi lại, không tính) | 🔴 |
| DT1 | Người gửi tự xưng cơ quan nhà nước, ngân hàng, ví **và** bảo liên hệ qua số di động (bài có lời đòi tiền, bí mật, hay bảo gọi, nhắn) | 🟡 |
| DT2 | Người gửi tự xưng cơ quan trong nước **và** dùng số nước ngoài | 🟡 |
| DT3 | Bảo gọi số 1900 để nhận quà, nhận tiền (có lời bảo gọi, không chỉ ghi số tổng đài) | 🟡 |

- Bài cảnh báo, kể lại, hỏi han: bỏ qua DT1–DT3. N3 vẫn áp.
- Chỉ thấy số điện thoại thì không cảnh báo.
- Không dùng danh sách tổng đài hay danh sách hãng. Danh sách cảnh báo dùng dữ liệu minh hoạ khi demo.

---

## Nhánh tài khoản ngân hàng

**Luồng:**

```text
Chữ chưa che                          Gói riêng từ QR
        │                                     │
        ▼                                     │
Tìm số tài khoản                              │
        └──────────────────┬──────────────────┘
                           ▼
              So danh sách tài khoản cảnh báo
                           │
                           ▼
              Có cả QR và chữ? ── có ──► chữ ghi đúng một số thì so với số trong QR
                           │
                           ▼
Phiếu tài khoản (số đã che) ─► Gộp ─► AI ghi: ai đang nói, ai đòi chuyển, người nhận, câu trích
                           │
                           ▼
              Kiểm câu trích ── sai ──► bỏ phần AI ghi
                           │
                           ▼
              Luật tài khoản
```

**Luật:**

| Mã | Nếu | Mức |
|---|---|---|
| N4 | Khớp cả ngân hàng và số trong danh sách cảnh báo còn hạn (bài cảnh báo nêu tài khoản này thì chỉ ghi lại, không tính) | 🔴 |
| TK1 | Chỉ khớp số, chưa rõ ngân hàng | 🟡 |
| TK2 | Người gửi tự xưng cơ quan nhà nước, ngân hàng, ví **và** đòi người đọc chuyển tiền **và** người nhận là cá nhân | 🟡 |
| TK3 | Tin ghi đúng một số tài khoản và số đó khác số trong QR | 🟡 |
| TK4 | Người gửi tự xưng cơ quan nhà nước đòi chuyển vào "tài khoản an toàn", "tạm giữ" | 🟡 |

- Bài cảnh báo, kể lại, hỏi han: bỏ qua TK2, TK4. N4, TK1 vẫn áp.
- Tin ghi từ hai số trở lên thì không xét TK3. Không so số tiền.
- Chỉ thấy số tài khoản thì không cảnh báo. Danh sách hiện là dữ liệu minh hoạ.

---

## Nhánh nội dung

**Luồng:**

```text
Chữ bài viết
        │
        ▼
Che số thẻ, OTP, CCCD, số điện thoại, số tài khoản
        │
        ▼
Gộp (bài đã che + kịch bản + lời dặn + phiếu các nhánh)
        │
        ▼
AI đánh dấu 33 sự kiện + câu trích
        │
        ▼
Code kiểm câu trích ── sai ──► bỏ sự kiện đó
(đổi kênh phải nhắc tên ứng dụng khác; tuyển việc online phải có chữ online, tại nhà…)
        │
        ▼
Luật nội dung
```

**Sự kiện:**
- Đòi bí mật (4): OTP; mật khẩu, PIN; số thẻ, CVV; CCCD, khuôn mặt
- Đòi tiền (6): chuyển khoản; phí trước; đặt cọc giữ hàng, giữ chỗ; tài khoản tạm giữ; nạp làm nhiệm vụ; cọc, phí để nhận việc
- Đòi hành động (6): cài app lạ; chia sẻ màn hình; bấm link xác minh; đổi kênh sang ứng dụng khác (Zalo, Telegram…; inbox, bình luận không tính); gọi lại số; mở hộ, thuê, bán tài khoản ngân hàng, ví
- Áp lực (6): hạn gấp; doạ bắt, phạt; doạ khoá; người thân gặp nạn; giữ bí mật; doạ tung ảnh
- Dụ lợi (6): trúng thưởng; việc nhẹ; lãi cao; vay dễ; lấy lại tiền; cờ bạc, game đổi thưởng
- Ngữ cảnh (5): tự xưng tổ chức; tự xưng người quen; cảnh báo, kể lại; tuyển việc online không rõ công ty, địa chỉ; khớp kịch bản

**Luật:**

| Mã | Nếu | Mức |
|---|---|---|
| ND0 | Bài cảnh báo, kể lại, hỏi han | Bỏ qua ND1–ND13 |
| ND1 | Đòi OTP, mật khẩu, số thẻ | 🟡 |
| ND2 | Đòi phí trước để nhận tiền, quà, khoản vay; hoặc chuyển vào "tài khoản tạm giữ" | 🟡 |
| ND3 | Đòi cài app ngoài kho ứng dụng; hoặc chia sẻ màn hình **và** tự xưng cơ quan, ngân hàng | 🟡 |
| ND4 | Doạ tung ảnh, thông tin | 🟡 |
| ND5 | (Đòi tiền hoặc CCCD) **và** (doạ dẫm, giữ bí mật hoặc dụ lợi) | 🟡 |
| ND6 | (Đòi tiền, CCCD hoặc hành động rủi ro) **và** tự xưng **và** (doạ dẫm hoặc giữ bí mật) | 🟡 |
| ND7 | (Việc nhẹ, lãi cao, vay dễ, lấy lại tiền) **và** (bấm link hoặc đổi kênh) | 🟡 |
| ND8 | Khớp kịch bản đã được cảnh báo (câu trích khớp, có dấu hiệu chính của kịch bản) **và** (có luật ND khác khớp hoặc bài đòi tiền, bí mật, hành động) | 🟡 |
| ND9 | Rủ mở hộ, thuê, mua bán tài khoản ngân hàng, ví, eKYC hộ | 🟡 |
| ND10 | Đòi đặt cọc, đóng phí, mua tài liệu, thẻ hội viên để được nhận việc | 🟡 |
| ND11 | Mời chơi cờ bạc, cá cược, game đổi thưởng ra tiền | 🟡 |
| ND12 | Tuyển việc online không rõ công ty, địa chỉ **và** bảo liên lạc qua ứng dụng khác | 🟡 |
| ND13 | (Đòi chuyển tiền hoặc đặt cọc) **và** tự xưng tổ chức, người quen **và** đặt hạn gấp | 🟡 |

- Chỉ tính khi người gửi đang đòi hoặc nói với người đọc.
- Tin tuyển việc (việc nhẹ, cọc nhận việc, tuyển việc online) luôn kèm lời dặn không đặt cọc, kể cả khi ⚪.
- ND9–ND12 thêm ngày 02/12/2026 sau khi rà 51 bài quét thật (log phát triển).
- Ngày 03/12/2026, sau khi chấm bộ 120 mẫu do AI độc lập viết: sửa bảng dấu hiệu chính của 25 kịch bản (trước đó bị lệch một mã), cho ND8 tự ra 🟡, thêm ND13, ND7 tính cả vay dễ.
- Tin gửi mã OTP kèm dặn không chia sẻ **không phải** đòi OTP.
- "Doạ dẫm" gồm: doạ bắt, phạt; doạ khoá; người thân gặp nạn; doạ tung ảnh. Hạn gấp một mình không tính.

---

## Tình trạng

| Nhánh | Đã thử | Code |
|---|---|---|
| Link | 36 mẫu tự soạn × 3, không báo oan 🔴 (chuyển hướng, tuổi tên miền giả lập) | Đang chạy luật cũ |
| Trang đang xem | Chưa | Đang chạy luật cũ |
| Ảnh / QR | Chưa | Đang chạy, chưa gửi số tài khoản |
| Email | 37 mẫu tự soạn × 5 (có MD1), không báo oan 🔴 | Chưa |
| Số điện thoại | Chưa | Chưa |
| Tài khoản | 8 test hàm tra danh sách | Có danh sách minh hoạ và hàm tra, chưa nối, chưa commit |
| Nội dung | 38 mẫu tự soạn × 3: tin lừa được cảnh báo 51/51, tin thường bị 🟡 0/63 (có sửa luật theo mẫu) | Đang chạy luật cũ |
