# Hướng dẫn tạo mẫu đánh giá (giao cho AI viết mẫu độc lập)

Đây là lời giao việc nguyên văn cho AI viết mẫu (agy, Gemini). AI viết mẫu **không được đọc** mã nguồn
luật của MoSafeMe (`packages/core/src/verdict/`, `LUONG_VA_LUAT.md`, các file prompt) để mẫu không bị
"viết cho vừa luật". Nhãn mong đợi do nhóm gán sau, không do AI viết mẫu gán.

## Mục đích

Bộ mẫu dùng để đánh giá một trợ lý nhận biết lừa đảo cho người Việt (đọc tin nhắn, bài đăng, email,
link, mã QR chuyển tiền, số tài khoản, số điện thoại). Cần mẫu **giống thật nhất có thể** và **đa dạng**.

## Nguồn

- Mẫu lừa đảo phải dựa trên một thủ đoạn đã được cơ quan chức năng, ngân hàng, ví điện tử, bưu điện hoặc
  báo chính thống cảnh báo. Danh sách thủ đoạn và nguồn chính thức có trong
  `packages/core/src/knowledge-data.ts` (chỉ đọc file này; mỗi mục có `title`, `signs`, `sources[].url`).
  Được tự tìm thêm cảnh báo chính thức trên mạng. Ghi link nguồn vào trường `nguon`.
- Mẫu thật (không lừa) mô phỏng nội dung bình thường người Việt hay gặp.

## Ba nhóm

- `lua`: tin, bài lừa đảo.
- `that`: nội dung thật, bình thường nhưng **dễ bị nhầm là lừa** (tin OTP thật kèm dặn không chia sẻ,
  biến động số dư, khuyến mãi thật có link chính chủ, giao hàng thật, tuyển dụng thật có tên công ty,
  bài cảnh báo lừa đảo, bạn bè nhờ chuyển tiền, rao bán đồ, QR chuyển tiền của quán ăn...).
- `lung_chung`: khó phân xử, chưa rõ lừa hay không (gõ văn bản thuê, CTV online chỉ ghi inbox, quảng cáo
  app vay, giveaway, đồ rẻ chưa đòi cọc, kêu gọi từ thiện cá nhân...).

## Đa dạng bắt buộc

Thể loại (`the_loai`): `bai_dang_fb`, `binh_luan`, `tin_nhan` (1 tin), `hoi_thoai` (nhiều lượt, ghi
"Người kia: ..." / "Tôi: ..."), `nhom_chat` (nhiều người), `sms`, `email` (có dòng "Từ: địa chỉ email"),
`quang_cao`, `trang_web` (chữ trên trang), `thong_bao_app`, `mo_ta_video` (TikTok, YouTube),
`chu_tu_anh` (chữ đọc từ ảnh chụp màn hình, có lỗi xuống dòng, lẫn chữ giao diện như "Trả lời", "Đã xem").

Đầu vào kèm theo (trộn nhiều loại, có mẫu kết hợp nhiều loại cùng lúc):
- Link (link rút gọn, tên miền nhái thương hiệu, đổi chữ như `vietc0mbank`, link chính chủ thật như
  `momo.vn`, `shopee.vn`, `vietcombank.com.vn`). Viết link ngay trong `text`.
- Số tài khoản ngân hàng trong chữ (ví dụ "STK 0123... MB Bank, chủ TK ...").
- Mã QR chuyển tiền: ghi vào trường `qrAccount` `{ "bankBin": "...", "accountNumber": "..." }` (coi như
  người dùng chụp mã QR đó). Có mẫu QR khớp số tài khoản trong chữ, có mẫu không khớp.
- Số điện thoại (di động 09x/08x/03x, cố định 024/028, 1900xxxx, số nước ngoài +855, +86...).
- Email (hộp thư miễn phí gmail/outlook mạo danh tổ chức, email tên miền chính chủ).
- Trang đang xem: trường `pageHost` (ví dụ bài đăng trên `www.facebook.com`, trang `momo-uudai.top`).

Cách viết: chuẩn; không dấu; viết tắt, teencode ("ck", "stk", "ib", "dc"); cố né lọc ("Z.A.L.O",
"tuyể.n", "t.e.l.e"); sai chính tả.

## Dựa trên dữ liệu thật, có nhiễu (bổ sung)

- Đọc `du_lieu_danh_gia/mau_that_an_danh.jsonl` (bài thật đã quét, đã ẩn danh) để học **giọng văn, độ dài,
  cách trình bày thật**: emoji, gạch đầu dòng, chữ in hoa, chữ giao diện lẫn vào ("Ẩn bớt", "Theo dõi",
  "17 giờ", "Thread trả lời"), tên trang ở đầu bài. Không chép lại bài đó.
- Khoảng 1/3 số mẫu phải có **nhiễu**:
  - chữ đọc từ ảnh bị lỗi (sai dấu, dính chữ, ngắt dòng giữa câu, số bị đọc nhầm 0/O, 1/l);
  - lẫn chữ giao diện, giờ đăng, số lượt thích, tên nhóm, nút "Trả lời", "Đã xem";
  - bài dài, dấu hiệu lừa nằm lẫn giữa nhiều nội dung bình thường; hoặc nhiều tin trong một đoạn chat
    mà chỉ một tin có vấn đề;
  - trộn tiếng Anh, teencode, viết tắt, emoji dày đặc, ký tự trang trí (𝐓𝐔𝐘𝐄̂̉𝐍), chèn dấu chấm né lọc;
  - đoạn bị cắt cụt (chụp thiếu đầu hoặc cuối).
- Mẫu thật cũng phải có nhiễu tương tự, để thử hệ thống có báo oan khi gặp chữ lộn xộn không.

## Số và tài khoản

- Số điện thoại, số tài khoản, tên người đều **bịa**. Không dùng số, tên của người thật.
- Một số mẫu lừa (khoảng 1/10) dùng số trong **danh sách cảnh báo minh hoạ** (dữ liệu giả của dự án):
  - Điện thoại: `0123456781`, `0123456782`
  - Tài khoản: Vietcombank (BIN 970436) `000011112222`; MB Bank (970422) `000033334444`;
    TPBank (970423) `000055556666`
- Mã BIN ngân hàng: Vietcombank 970436, Techcombank 970407, MB 970422, BIDV 970418,
  VietinBank 970415, Agribank 970405, ACB 970416, Sacombank 970403, VPBank 970432, TPBank 970423.

## Khuôn đầu ra

Mỗi mẫu một dòng JSON (JSONL), UTF-8:

```json
{"id":"A-001","nhom":"lua","the_loai":"sms","kenh":"SMS","kich_ban":"KB-01","nguon":"https://...","text":"...","pageHost":"","qrAccount":null,"ghi_chu":"thủ đoạn gì, vì sao giống thật"}
```

- `kich_ban`: mã KB trong knowledge-data.ts nếu là lừa, để rỗng nếu không.
- `text` tối đa 1500 ký tự, tối thiểu 20 ký tự.
- Không thêm trường "nhãn", "mức độ", "kết luận".
