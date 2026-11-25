# ScamLens VN

Trợ lý nhận biết lừa đảo cho người dùng Việt Nam, dự thi MoMo Tech Contest. Bôi đen một đoạn tin nhắn hoặc bài đăng, bấm vào chấm đỏ nhỏ ở cuối đoạn, ScamLens VN cho biết mức rủi ro kèm **bằng chứng có thể kiểm tra**.

> Trạng thái: đang phát triển. Phần phân tích nội dung hiện dùng **AI giả lập**; phần che dữ liệu và kiểm tra link đã chạy thật.

## Nguyên tắc bằng chứng

- Ba mức bằng chứng: **Đã kiểm chứng** (đo được, có nguồn và thời điểm), **Theo tri thức** (khớp kịch bản lừa đảo có nguồn), **AI nhận định** (kèm trích dẫn nguyên văn).
- Chỉ kết luận **Nguy hiểm** khi có ít nhất một bằng chứng mạnh (đã kiểm chứng hoặc theo tri thức).
- Trích dẫn của AI phải khớp nguyên văn văn bản; không khớp thì bị loại.
- Không bao giờ nói "an toàn", chỉ nói "chưa thấy dấu hiệu".
- Che số thẻ, OTP, CCCD, số điện thoại, số tài khoản trước khi gửi cho AI. Không lưu nội dung người dùng.

## Cấu trúc

```
packages/core   logic phát hiện: schema kết quả, quy tắc bằng chứng, che dữ liệu, phân tích link
apps/web        Next.js 15: trang demo (mạng xã hội giả lập) và API /api/analyze
```

## Chạy thử

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # test đơn vị của packages/core
```

## Thư viện sử dụng

| Thư viện | Phiên bản | Giấy phép | Dùng cho |
|---|---|---|---|
| Next.js | 15.5 | MIT | Web và API |
| React | 19.1 | MIT | Giao diện |
| Tailwind CSS | 4 | MIT | Giao diện |
| zod | 4 | MIT | Kiểm tra dữ liệu, kết quả AI |
| tldts | 7 | MIT | Tách tên miền theo danh sách hậu tố công khai |
| punycode | 2 | MIT | Đổi tên miền quốc tế sang Unicode |
| Vitest | 5 | MIT | Test đơn vị |
| TypeScript | 5.9 | Apache-2.0 | Ngôn ngữ |
| ESLint | 9 | MIT | Kiểm tra mã |
| Be Vietnam Pro (Google Fonts) | | SIL OFL 1.1 | Phông chữ |

## Công cụ AI đã dùng khi phát triển

- **Claude Code** (Anthropic), model Claude Opus 5.5: lập kế hoạch, viết và review mã, chạy test.
- **Antigravity CLI (agy)**, model gemini-4-hydrogen-high: viết module phân tích link (`packages/core/src/url`), đã được review và bổ sung test.
