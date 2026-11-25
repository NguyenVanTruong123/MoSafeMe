# Hướng dẫn cho agent viết code trong dự án này

Dự án: "ScamLens VN" (repo `scamlens`), trợ lý nhận biết lừa đảo cho cuộc thi MoMo Tech Contest. Gồm extension trình duyệt kiểu Grammarly và trang web demo online. Xem `KE_HOACH.md` để biết phạm vi và kiến trúc. Hạn nộp bài 03/12/2026. Ưu tiên số 1 là chất lượng: chính xác, có bằng chứng, ổn định.

## Cấu trúc (npm workspaces)

```
packages/core     logic phát hiện dùng chung: kiểu dữ liệu, schema zod, URL, VietQR, che dữ liệu, kiểm tra bằng chứng
apps/web          Next.js 15 (App Router): trang demo + API (app/api/...)
apps/extension    (chưa tạo) WXT + React, Chrome Manifest V3
```

## Công nghệ

- TypeScript chế độ strict ở mọi nơi. Không dùng `any`.
- Web: Next.js 15 (không dùng 16 vì Amplify chưa xác nhận hỗ trợ), Tailwind.
- Gọi AI: AI SDK (`ai`) với provider DeepSeek hoặc Amazon Bedrock, chọn qua biến môi trường `AI_PROVIDER` và `MODEL_ID`. Cần Node 22 trở lên. Không ghi cứng tên model.
- Kết quả AI luôn kiểm tra lại bằng zod, kể cả khi dùng chế độ đầu ra có khuôn.
- URL: tldts, chuẩn hoá ký tự giả dạng (Unicode TR39), Google Safe Browsing, RDAP.
- QR: zxing-wasm làm chính, jsQR dự phòng, giải mã phía trình duyệt.
- Test: Vitest (đơn vị), Playwright (trình duyệt) khi có giao diện ổn định.
- Triển khai: AWS Amplify Hosting, vùng Singapore (`ap-southeast-1`).

## Quy tắc viết code

- Chỉ sửa các file được giao trong tác vụ. Không đổi `package.json` hay cấu hình nếu không được yêu cầu.
- Logic phát hiện đặt trong `packages/core`, có test. Giao diện không chứa logic phát hiện.
- Hàm nhỏ, tên rõ nghĩa, xử lý lỗi tường minh.
- Bình luận và chữ hiển thị cho người dùng bằng tiếng Việt. Tên biến và hàm bằng tiếng Anh.

## Nguyên tắc bằng chứng

- Ba mức: `verified` (đo được, có nguồn và thời điểm), `knowledge` (khớp tri thức có nguồn), `ai` (AI nhận định, kèm trích dẫn nguyên văn).
- Mức "Nguy hiểm" cần ít nhất một bằng chứng `verified` hoặc `knowledge`.
- Trích dẫn của AI phải khớp nguyên văn văn bản gốc (kiểm tra bằng code), không khớp thì bỏ.
- Không bao giờ kết luận một link hay hội thoại là "an toàn". Chỉ nói "chưa thấy dấu hiệu".

## Bảo mật và dữ liệu

- Không ghi API key, token, mật khẩu vào mã nguồn hoặc log. Chỉ đọc từ biến môi trường. Không tạo hay sửa file `.env`.
- Không lưu hội thoại, ảnh hay dữ liệu người dùng. Log không chứa nội dung người dùng.
- Theo dõi chuyển hướng URL: chặn IP nội bộ và loopback, gắn IP đã kiểm tra vào chính lần kết nối (chống DNS rebinding), chỉ http/https, cổng 80/443, tối đa 5 bước, có thời gian chờ.
- Che số thẻ, OTP, CCCD, số điện thoại, số tài khoản trong văn bản trước khi gửi cho LLM.

## Khai báo theo thể lệ

Mọi thư viện mới phải ghi vào README kèm giấy phép. Ghi công cụ AI đã dùng (Claude Code, agy, AI SDK, model) vào README.
