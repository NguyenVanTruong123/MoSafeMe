# Luồng tra cứu của MoSafeMe: từ đầu vào đến kết luận

Cập nhật 28/11/2026. Phần 1 là **mã đang chạy**. Phần 2 là **đề xuất, chưa làm**.

## Phần 1. Luồng hiện tại

### Sơ đồ chi tiết

```
A. TRÊN TRÌNH DUYỆT (web hoặc tiện ích)

  Bôi đen chữ                          Ảnh (tải lên, hoặc chụp vùng Alt+A)
      │                                    │
      │                          ┌─────────┴──────────┐
      │                          ▼                    ▼
      │                    Giải mã QR          Gửi ảnh /api/read-image
      │                    (tại trình duyệt)   AI chép chữ, tả ảnh (chờ 40s)
      │                          └─────────┬──────────┘
      │                                    ▼
      │                          Ghép chữ trong ảnh + mô tả QR
      └──────────────────┬─────────────────┘
                         ▼
        Gửi /api/analyze: chữ + link bấm được + tên miền trang đang xem

B. MÁY CHỦ

  [0] Kiểm tra đầu vào, giới hạn lượt (theo phiên và theo IP)
          │ không đạt → báo lỗi, dừng
          ▼
  [1] Làm sạch và bóc tách (không gọi mạng)
      ├─ giải link viết biến dạng, ký tự ẩn ............ bằng chứng PHỤ
      ├─ gỡ link bọc Facebook, Google
      ├─ chữ hiển thị khác địa chỉ thật ................ MẠNH nếu chữ là tên miền
      │                                                  chính thức, còn lại PHỤ
      └─ phân tích tên miền từng link .................. MẠNH hoặc PHỤ
          │  → gửi ngay bằng chứng đã có cho người dùng
          ▼
  [2] Che số thẻ, CCCD, điện thoại, OTP, số tài khoản (chỉ bản gửi AI)
          │
          ├────────────────────────────────┬───────────────────────────────┐
          ▼  NHÁNH A (AI)                  ▼  NHÁNH B1 (link)            ▼  NHÁNH B2 (trang)
   So tên miền viết trong đoạn      Chọn tối đa 3 link             Trang đang xem
   với danh sách chính thức         (bỏ link chính thức,           (bỏ qua nếu chính thức)
          │                          ưu tiên link rút gọn)         ├─ phân tích tên miền
          ▼                                │                       ├─ Google Safe Browsing
   AI nhận:                                ▼                       └─ tuổi tên miền
    • chữ đã che                    Đi theo tới đích                       │
    • kết quả so tên miền           (≤5 bước, 5s, chặn IP nội bộ)          │
    • kho kịch bản                   ├─ đổi sang trang khác .. PHỤ         │
          │ (chờ 25s,                └─ phân tích tên miền đích            │
          │  thử lại 1 lần)                │                               │
          ▼                       ┌────────┴─────────┐                     │
   AI trả: mức, điểm,             ▼                  ▼                     │
   tên chiêu, tóm tắt,      Google Safe        Tuổi tên miền               │
   nhận định + trích dẫn,   Browsing           (RDAP, ≤3, 4s)              │
   kịch bản khớp,           (link gốc + đích,  mới ≤30 ngày . PHỤ          │
   câu hỏi, việc nên làm    4s)                (bỏ qua .vn...)             │
          │                 có tên ... MẠNH          │                     │
          │                       └────────┬─────────┘                     │
          │                                └───────────────┬───────────────┘
          │                                                ▼
          │                                  Gộp, bỏ trùng bằng chứng [1], B1, B2
          │                                  (AI chưa xong thì gửi trước)
          └───────────────────────┬────────────────────────┘
                                  ▼
  [3] Không có AI và không có bằng chứng? ── đúng ──→ báo lỗi
                                  │ sai
                                  ▼
  [4] Lọc phần AI
      ├─ AI tự nhận "đã kiểm chứng" → bỏ
      ├─ trích dẫn không khớp nguyên văn → bỏ
      ├─ kịch bản không có trong kho → bỏ
      └─ mọi link chính thức mà AI chê link giả → bỏ
                                  ▼
  [5] Quyết mức = mức CAO HƠN giữa AI và bằng chứng đo được
      (có MẠNH → Nguy hiểm; chỉ có PHỤ → ít nhất Đáng ngờ)
                                  ▼
  [6] Chặn trên
      ├─ không còn bằng chứng nào → Chưa thấy dấu hiệu
      └─ Nguy hiểm mà không có bằng chứng mạnh → hạ xuống Đáng ngờ
                                  ▼
  [7] Ép điểm vào khoảng của mức: 0–30 | 40–70 | 75–100
      Nếu hệ thống nâng mức → thay tóm tắt và việc nên làm bằng câu cố định
                                  ▼
C. HIỂN THỊ: mức, tên chiêu, tóm tắt, ghi chú đã kiểm tra gì,
             bằng chứng, câu nên hỏi, việc nên làm
```

"Bằng chứng mạnh" gồm bằng chứng đo được không phải loại PHỤ, và kịch bản khớp kho tri thức.

### ① Làm sạch và bóc tách
- Giải cách viết né (link viết biến dạng, ký tự ẩn). Phát hiện né thì thành bằng chứng phụ.
- Gỡ link bọc của Facebook, Google để lấy đích.
- So chữ hiển thị với địa chỉ thật. Chữ là tên miền chính thức mà bấm sang nơi khác: **mạnh**; còn lại: phụ.
- Phân tích tên miền của từng link (bảng dưới).

| Dấu hiệu | Loại |
|---|---|
| Tên miền mang hoặc gần giống tên thương hiệu, không thuộc danh sách chính thức | Mạnh |
| Tên miền phụ chứa tên thương hiệu | Mạnh |
| Trộn nhiều bảng chữ cái | Mạnh |
| Có phần trước dấu `@` | Mạnh |
| Link rút gọn, đuôi tên miền hay bị lạm dụng, địa chỉ IP, Punycode, HTTP, cổng lạ, nhiều tầng tên miền phụ | Phụ |
| Tên thương hiệu chỉ nằm ở đường dẫn | Phụ |

Tên miền chính thức (và tên miền phụ của nó) không bị xét thương hiệu, và không được coi là "an toàn".

### ② Che dữ liệu
Số thẻ, CCCD, số điện thoại, OTP, số tài khoản được thay bằng nhãn trước khi gửi AI.

### Nhánh A: AI đọc lời lẽ
- **AI nhận:** đoạn chữ đã che, danh sách kịch bản trong kho tri thức, và kết quả so tên miền viết trong đoạn (chính thức hay không).
- **AI không nhận:** đích của link rút gọn, kết quả Google, tuổi tên miền, ngày hôm nay. AI không tra mạng.
- **AI trả:** mức, điểm, tên chiêu, tóm tắt, nhận định kèm trích dẫn, kịch bản khớp, câu hỏi, việc nên làm.

### Nhánh B: code kiểm tra link và trang
1. **Đi theo link** để tìm đích: bỏ qua tên miền chính thức, tối đa 3 link (ưu tiên link rút gọn), 5 bước, chờ 5 giây, chỉ http/https cổng 80/443, chặn địa chỉ nội bộ. Đổi sang trang khác thì thành bằng chứng phụ. Đích được phân tích tên miền như bước ①.
2. **Google Safe Browsing** cho link gốc và đích. Có trong danh sách: **mạnh**. Không có: không sinh bằng chứng (không có nghĩa là an toàn).
3. **Tuổi tên miền** (RDAP): tối đa 3 tên miền; đăng ký trong 30 ngày gần đây thì thành bằng chứng phụ. Đuôi không hỗ trợ RDAP (như `.vn`) bỏ qua.
4. **Trang đang xem**: phân tích tên miền, tra Google và tuổi tên miền; không truy cập thêm.

Bằng chứng đo được hiện trước nếu AI chưa xong.

### ③ Gộp và kết luận
1. Bằng chứng AI tự nhận "đã kiểm chứng" bị bỏ.
2. Nhận định AI phải trích nguyên văn đúng đoạn chữ. Kịch bản khớp phải có thật trong kho.
3. Nếu mọi link đều chính thức, bỏ nhận định chê link giả.
4. Mức = mức **cao hơn** giữa đề xuất của AI và mức do bằng chứng đo được:
   - có bằng chứng đo được loại mạnh → "Nguy hiểm"
   - có bằng chứng đo được bất kỳ (kể cả phụ) → ít nhất "Đáng ngờ"
5. Chặn trên: không có bằng chứng → "Chưa thấy dấu hiệu"; "Nguy hiểm" cần ít nhất một bằng chứng mạnh (đo được hoặc khớp kho tri thức).
6. Điểm của AI bị ép vào khoảng của mức: 0–30, 40–70, 75–100.
7. Nếu hệ thống nâng mức: tóm tắt và việc nên làm của AI được thay bằng câu cố định. Tên chiêu của AI vẫn giữ.
8. AI lỗi: chỉ dùng bằng chứng đo được; không có bằng chứng nào thì báo lỗi.

### Lỗi đã biết (từ ca bài tuyển dụng MoMo Talent 2027)
| Lỗi | Hậu quả |
|---|---|
| Danh sách MoMo thiếu `momo.careers` | Báo nhầm "Nguy hiểm" |
| Chưa có trong danh sách bị nói thành "giả mạo", nhãn "Đã kiểm chứng" | Khẳng định quá mức |
| Link rút gọn và chuyển hướng bình thường cũng là bằng chứng | Riêng chúng đã đẩy lên "Đáng ngờ" |
| Vẫn ghi "chưa biết đích thật" khi đã tìm được đích | Mâu thuẫn |
| AI không biết ngày hôm nay | Nhận định sai về hạn nộp |
| Tên chiêu do AI tự đặt, không ghi nguồn | Trông như kết luận đã kiểm chứng |
| Điểm số bị ép theo mức | Dễ hiểu nhầm là xác suất |
| Không nói kết quả Safe Browsing | Người đọc không biết Google có cảnh báo không |

## Phần 2. Luồng đề xuất (chưa làm)

```
① Làm sạch, bóc tách
   ↓
② Đi theo link tới đích
   ↓
③ Phân tích tên miền, Google, tuổi tên miền  →  hiện bằng chứng ngay
   ↓
④ Đã rõ chưa?
   ├─ Thuộc danh sách chính thức, hoặc Google cảnh báo, hoặc giả dạng ký tự → sang ⑦
   └─ Chưa rõ (ví dụ mang tên hãng nhưng lạ)
        ↓
⑤ Code mở trang chính thức của hãng, tìm xem có dẫn tới tên miền đó không
        ↓ vẫn chưa rõ
⑥ (đợt 2) AI tra mạng tìm nguồn  →  code mở nguồn kiểm lại
        ↓
⑦ Che dữ liệu, AI đọc: nội dung + kết quả ② đến ⑥ + ngày hôm nay
   ↓
⑧ Code áp quy tắc bằng chứng  →  kết luận
```

| Tình huống | Mức tối đa do link |
|---|---|
| Google cảnh báo, hoặc giả dạng ký tự | Nguy hiểm |
| Mang tên hãng, chưa xác minh, thêm dấu hiệu giả | Nguy hiểm |
| Mang tên hãng, chưa xác minh, không gì khác | Đáng ngờ |
| Trang chính thức xác nhận | Không tính là dấu hiệu; vẫn xét lời lẽ |

Thay đổi đi kèm:
- Thêm `momo.careers` (nguồn: trang chủ momo.vn dẫn tới).
- Link rút gọn đã tìm được đích và chuyển hướng bình thường chỉ là **thông tin**, không phải bằng chứng.
- Lời bằng chứng: "chứa tên hãng nhưng chưa có trong danh sách tên miền chính thức đã biết".
- Bỏ điểm số. Tên chiêu chỉ lấy từ kho tri thức.
- Ghi kết quả Safe Browsing: "chưa thấy trong danh sách cảnh báo (không bảo đảm an toàn)".
- Gộp hiển thị theo thứ tự: link trong bài → đích → nhận xét; phần kỹ thuật thu gọn.
- Đo thời gian trước và sau, đo độ đúng trên bộ mẫu (gồm cả mẫu mạo danh thật).

**Chia đợt:** đợt 1 gồm mọi mục trừ ⑥. Đợt 2 là ⑥, giữ hay bỏ tuỳ kết quả đo.
