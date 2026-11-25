# ScamLens VN

Trợ lý nhận biết lừa đảo cho người dùng Việt Nam, dự thi MoMo Tech Contest. Bôi đen một đoạn tin nhắn hoặc bài đăng, bấm vào biểu tượng khiên nhỏ ở cuối đoạn, ScamLens VN cho biết mức rủi ro kèm **bằng chứng có thể kiểm tra**.

> Trạng thái: đang phát triển. Đã chạy thật: che dữ liệu, kiểm tra tên miền, Google Safe Browsing, phân tích lời lẽ bằng AI, đối chiếu với kho tri thức có nguồn (25 kịch bản). Đã kiểm tra được ảnh và mã QR. Tiện ích Chrome/Edge chạy được trên trang bất kỳ, mới thử trên trang thử nghiệm, chưa thử trên Facebook, Zalo.

## Nguyên tắc bằng chứng

- Ba mức bằng chứng: **Đã kiểm chứng** (đo được, có nguồn và thời điểm), **Theo tri thức** (khớp kịch bản lừa đảo có nguồn), **AI nhận định** (kèm trích dẫn nguyên văn).
- Chỉ kết luận **Nguy hiểm** khi có ít nhất một bằng chứng mạnh (đã kiểm chứng hoặc theo tri thức).
- Trích dẫn của AI phải khớp nguyên văn văn bản; không khớp thì bị loại.
- Không bao giờ nói "an toàn", chỉ nói "chưa thấy dấu hiệu".
- Bằng chứng "Đã kiểm chứng" chỉ do code tự đo; AI không thể tự gắn mức này.
- Che số thẻ, OTP, CCCD, số điện thoại, số tài khoản trước khi gửi cho AI. Không lưu nội dung người dùng.
- Dữ liệu gửi ra ngoài: văn bản đã che tới nhà cung cấp AI (DeepSeek có máy chủ tại Trung Quốc); các đường link tới Google Safe Browsing.

- Máy chủ truy cập tối đa 3 link (không phải tên miền chính thức) để tìm đích thật: chỉ đọc mã trạng thái và địa chỉ chuyển hướng, không hiển thị trang. Chặn địa chỉ nội bộ ngay tại lần kết nối, chỉ cổng 80/443, tối đa 5 bước, 5 giây. Chủ link có thể thấy lượt truy cập này. Chuyển hướng bằng JavaScript chưa theo được.

- Tên miền đăng ký (không gồm đường dẫn) được gửi tới máy chủ RDAP của nhà đăng ký, tìm theo danh bạ của IANA, để biết ngày đăng ký. Đăng ký trong 30 ngày gần đây là tín hiệu phụ. Đuôi .vn chưa tra được qua RDAP.

- Kiểm tra ảnh (tải lên, dán, hoặc chụp vùng bằng Alt+A): mã QR được đọc ngay trên trình duyệt. Chỉ khi người dùng đồng ý, ảnh mới được gửi nguyên (không che được thông tin trong ảnh) tới nhà cung cấp AI để chép chữ; máy chủ không lưu ảnh. Để chỉ phải cho phép một lần, việc chia sẻ màn hình được giữ tới khi người dùng tắt hoặc đóng trang; ảnh chỉ được lấy khi bấm chụp. Chữ đọc được cùng mô tả mã QR (không gồm số tài khoản) đi qua đúng đường phân tích văn bản. Tên ngân hàng theo danh sách công khai tại api.vietqr.io.

Cảnh báo từ danh sách của Google mang tính nghi ngờ: [Advisory provided by Google](https://developers.google.com/safe-browsing/v4/advisory). Google không bảo đảm danh sách đầy đủ hay không có sai sót. API này chỉ dành cho mục đích phi thương mại.

## Kho tri thức

`packages/core/src/knowledge-data.ts` gồm 25 kịch bản lừa đảo, mỗi kịch bản có dấu hiệu, việc nên làm (tóm tắt bằng lời của dự án) và nguồn công khai kèm câu trích ngắn, ngày đăng, ngày đọc.

- Nguồn: Bộ Công an và công an địa phương, cổng thông tin cơ quan nhà nước, MoMo, BIDV, EVN, Bưu điện Việt Nam. Đọc và đối chiếu câu trích trong hai ngày 25 và 26/11/2026. Các mục thêm sau còn dùng cổng thông tin Bộ Công an, Báo Điện tử Chính phủ, MobiFone và Hội Chữ thập đỏ Việt Nam.
- AI chỉ được chọn mã kịch bản và đoạn trích trong tin nhắn. Lý do, tên nguồn, link và lời khuyên của kịch bản do code lấy từ kho.
- Giới hạn: việc đoạn trích có đúng là khớp kịch bản hay không vẫn do AI phán đoán.

## Cấu trúc

```
packages/core   logic phát hiện: schema kết quả, quy tắc bằng chứng, che dữ liệu, phân tích link
apps/web        Next.js 15: trang demo (mạng xã hội giả lập) và API /api/analyze
apps/extension  Tiện ích Chrome/Edge (WXT, Manifest V3), dùng chung giao diện với apps/web
```

## Chạy thử

Cần Node 22 trở lên. Tạo file `apps/web/.env.local` (đã được git bỏ qua, không đưa key lên git):

| Biến | Ý nghĩa |
|---|---|
| `AI_PROVIDER` | `deepseek` hoặc `bedrock` |
| `MODEL_ID` | Mã model của nhà cung cấp |
| `DEEPSEEK_API_KEY` | Khi dùng DeepSeek |
| `BEDROCK_API_KEY`, `BEDROCK_REGION` | Khi dùng Bedrock |
| `SAFE_BROWSING_API_KEY` | Tra cứu Google Safe Browsing |

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # test đơn vị của packages/core
```

## Link nội bộ và trang đang xem

Khi bôi đen, link trỏ về chính trang đang xem (tên người, giờ đăng trên mạng xã hội) bị bỏ ngay trên máy; link ra ngoài, địa chỉ viết thành chữ và link có chữ khác đích vẫn được kiểm tra. Chỉ **tên miền** của trang đang xem được gửi kèm để phân tích, tra Google Safe Browsing và ngày đăng ký; không gửi đường dẫn. Công cụ không xác minh được trang hay tài khoản giả nằm ngay trên một mạng xã hội thật.

## Trả kết quả dần

`/api/analyze` trả mỗi dòng một sự kiện JSON: bằng chứng do code đo được gửi ngay khi có (`partial`), sau đó là kết quả cuối (`result`) hoặc lỗi (`error`). Lỗi đầu vào và hết lượt vẫn trả JSON kèm mã HTTP.

## Trao đổi thêm

Sau khi có kết quả, người dùng hỏi tiếp tối đa 8 câu về đoạn đó (`/api/chat`, AI SDK `streamText`). Đoạn văn và câu hỏi được che dữ liệu trước khi gửi; số điện thoại, link do AI tự đưa ra bị ẩn. Đang hỏi mà bôi đen chữ trên trang thì đoạn đó gắn vào câu hỏi; ảnh gắn được bằng Alt+A, dán hoặc nút 📎, và chỉ được gửi đi khi bấm Gửi. Link trong câu hỏi và đoạn gắn được kiểm tra đầy đủ trước khi AI trả lời. Hội thoại không được lưu.

## Giới hạn lượt gọi

Mỗi phiên trình duyệt được 15 lượt kiểm tra, có nút bắt đầu phiên mới. Thêm lớp chặn 60 lượt một giờ cho mỗi IP, đếm trong bộ nhớ máy chủ nên chỉ là giới hạn tương đối.

## Cài tiện ích trình duyệt

```bash
npm install
npm run build -w @scamlens/extension
```

1. Mở `chrome://extensions` (Edge: `edge://extensions`), bật **Chế độ dành cho nhà phát triển**.
2. Bấm **Tải tiện ích đã giải nén** (Load unpacked), chọn thư mục `apps/extension/.output/chrome-mv3`.
3. Tải lại các trang đang mở. Bôi đen chữ rồi bấm biểu tượng khiên; `Alt + A` để chụp vùng.

Tiện ích gọi máy chủ `https://scamlens-seven-gamma.vercel.app`; đổi bằng biến `WXT_API_BASE` lúc build.

**Quyền:** tiện ích xin quyền trên mọi trang để hiện khiên khi bôi đen và chụp phần đang xem. Nội dung chỉ được gửi đi khi người dùng bấm kiểm tra hoặc gửi. Trên trang thật tiện ích không đoán người nói trong hội thoại.

## Thư viện sử dụng

| Thư viện | Phiên bản | Giấy phép | Dùng cho |
|---|---|---|---|
| Next.js | 15.5 | MIT | Web và API |
| React | 19.1 | MIT | Giao diện |
| Tailwind CSS | 4 | MIT | Giao diện |
| zod | 4 | MIT | Kiểm tra dữ liệu, kết quả AI |
| tldts | 7 | MIT | Tách tên miền theo danh sách hậu tố công khai |
| punycode | 2 | MIT | Đổi tên miền quốc tế sang Unicode |
| AI SDK (`ai`) | 7 | Apache-2.0 | Gọi model, đầu ra có khuôn |
| @ai-sdk/deepseek | 3 | Apache-2.0 | Kết nối DeepSeek |
| @ai-sdk/amazon-bedrock | 5 | Apache-2.0 | Kết nối Amazon Bedrock |
| zxing-wasm (dùng ZXing-C++, Apache-2.0) | 3 | MIT | Đọc mã QR trên trình duyệt |
| jsQR | 1.4 | Apache-2.0 | Đọc mã QR, dự phòng |
| WXT | 0.21 | MIT | Đóng gói tiện ích trình duyệt |
| @wxt-dev/module-react | 1 | MIT | React cho WXT |
| @tailwindcss/vite | 4 | MIT | CSS cho tiện ích |
| Vitest | 5 | MIT | Test đơn vị |
| TypeScript | 5.9 | Apache-2.0 | Ngôn ngữ |
| ESLint | 9 | MIT | Kiểm tra mã |
| Be Vietnam Pro (Google Fonts) | | SIL OFL 1.1 | Phông chữ |

## Dịch vụ và model AI trong sản phẩm

- DeepSeek, model `deepseek-flash`: phân tích lời lẽ.
- Google Safe Browsing API v5: tra cứu đường link.

## Công cụ AI đã dùng khi phát triển

- **Claude Code** (Anthropic), model Claude Opus 5.5 và Claude Sonnet 5.5: lập kế hoạch, viết và review mã, chạy test.
- **Claude Code subagent** (Claude Sonnet): tìm nguồn cảnh báo cho kho tri thức; câu trích được đối chiếu với trang gốc bằng script.
- **Antigravity CLI (agy)**, model gemini-4-hydrogen-high: viết module phân tích link (`packages/core/src/url`) và cầu nối gọi máy chủ của tiện ích (`apps/extension/lib/relay.ts`, `transport.ts`), đã được review và chạy test.
