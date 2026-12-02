# Kế hoạch sản phẩm MoMo Tech Contest ("MoSafeMe")

Phiên bản 2, chốt tạm thời sau khi thống nhất ý tưởng với đội. Thay thế bản 1 (chỉ có trang web, không có extension).

Hạn đăng ký đội 23:59:59 27/11/2026. Hạn nộp bài 23:59:59 03/12/2026. Chung kết 11/12/2026 tại TP.HCM.

## 1. Sản phẩm

Tiện ích trình duyệt (extension) kiểu Grammarly giúp người dùng nhận biết lừa đảo ngay trên trang chat hoặc bài đăng, cộng một trang web demo chạy online cho ban giám khảo.

### 1.0 Phạm vi người dùng (chốt 02/12/2026)

| Vai | Là ai | Dùng thế nào |
|---|---|---|
| Nhóm chính | Sinh viên, người đi làm trẻ (18–35 tuổi) dùng máy tính | Bôi đen tin trên Facebook, Messenger, Zalo web, email; hay gặp tuyển CTV, học bổng, giả ngân hàng hoặc ví, link lạ |
| Nhóm phụ | Con cháu kiểm tra hộ người thân | Dán tin hoặc tải ảnh người thân chuyển sang lên trang web |
| Giai đoạn sau | Người chỉ dùng điện thoại, người lớn tuổi | Tích hợp vào app MoMo (kiểm tra trước khi chuyển tiền, quét QR) |

- Vẫn bắt đủ mọi kịch bản trong kho tri thức; phạm vi không bỏ kịch bản nào.
- Nhóm chính đọc nhiều tin tuyển dụng, học bổng, quảng cáo thật mỗi ngày, nên tin "lưng chừng" chỉ cảnh báo khi có dấu hiệu thật (lương cao bất thường, đòi nạp tiền, đòi phí trước…). Tin có lời đòi hỏi rõ (OTP, tài khoản tạm giữ, cài app lạ) cảnh báo như cũ.

### 1.1 Trải nghiệm người dùng

1. **Đầu vào** (người dùng chủ động chọn):
   - Bôi đen toàn bộ hội thoại hoặc bài đăng (chữ).
   - Chụp khung ảnh quanh hội thoại, bài đăng hoặc mã QR (ảnh).
2. **Chấm đỏ** hiện cạnh vùng chọn. Chưa gửi gì cho đến khi người dùng bấm.
3. **Kết quả hiện trực tiếp** đè lên trang (bong bóng): điểm rủi ro 0-100, nhãn, loại chiêu lừa, cụm đáng ngờ được tô, bằng chứng có nhãn độ tin cậy, các bước nên làm.
4. **Nút "Trao đổi thêm với AI"** mở khung hội thoại. AI đã biết sẵn nội dung và kết quả phân tích.
5. **Hội thoại kéo dài** đến khi người dùng đóng hoặc bấm "Phiên mới". Mỗi lần bôi đen hoặc chụp thêm, nội dung mới được cộng vào cuộc trò chuyện. Người dùng chọn "Thêm vào cuộc trò chuyện này" (mặc định) hoặc "Phân tích mới".
6. Trang không nằm trong danh sách hỗ trợ: dùng menu chuột phải "Kiểm tra lừa đảo".

### 1.2 Trang web demo online (kênh chính cho ban giám khảo)

Khung chat mô phỏng với 3-4 kịch bản lừa đảo dựng sẵn và 1 kịch bản an toàn. Bôi đen tin nhắn thì ra kết quả giống extension. Có tải ảnh lên để phân tích. Không cần đăng nhập. Ban giám khảo không bắt buộc phải cài extension.

### 1.3 Chưa làm (ghi vào slide là hướng phát triển)

- Tự quét liên tục không cần bôi đen.
- Tích hợp vào app MoMo, tài khoản người dùng, lưu lịch sử trên máy chủ.
- Phân tích giọng nói, cuộc gọi, deepfake.
- Đọc tự động cả cuộc trò chuyện đang mở (cần mã riêng cho từng trang chat).
- Quét số điện thoại bằng kho dữ liệu lớn (ta chưa có dữ liệu).

## 2. Nguyên tắc bằng chứng (bắt buộc)

Mỗi kết luận phải đi kèm bằng chứng mà người xem tự kiểm tra được, chia ba mức:

| Mức | Ví dụ | Hiển thị |
|---|---|---|
| Đã xác minh (đo được) | Tên miền đăng ký 3 ngày trước; chuỗi chuyển hướng ta tự truy cập; Google Safe Browsing báo độc hại | Nhãn "Đã xác minh", kèm nguồn và thời điểm |
| Khớp tri thức | "Ngân hàng không hỏi OTP" theo cảnh báo của cơ quan chức năng; tên miền không nằm trong danh sách chính chủ | Nhãn "Theo cảnh báo của…", kèm link nguồn |
| AI nhận định | Mẫu hành vi: giả danh, tạo áp lực, đòi OTP | Nhãn "AI nhận định", kèm cụm chữ nguyên văn |

Quy tắc cứng:
1. Không kết luận "lừa đảo chắc chắn" chỉ từ AI. Mức "Nguy hiểm" cần ít nhất một bằng chứng mức Đã xác minh hoặc Khớp tri thức.
2. Cụm bằng chứng của AI phải khớp nguyên văn đoạn gốc (kiểm tra bằng mã). Không khớp thì bỏ.
3. Mọi tri thức đưa vào hướng dẫn cho AI phải có nguồn (cơ quan, trang, ngày). Không nguồn thì không dùng.
4. Nói rõ điều không biết: không xác minh được danh tính người gửi; link không bị cảnh báo chưa chắc an toàn; ta không có danh sách đầy đủ mọi tên miền hay mọi kịch bản lừa đảo.

## 3. Kiến trúc

### 3.1 Phía máy chủ

Hai đường:

- **Đường nhanh (kết quả đầu tiên, vài giây, ổn định):**
  1. Kiểm tra đầu vào và giới hạn lượt gọi theo IP.
  2. Che dữ liệu nhạy cảm (số thẻ, OTP, CCCD, số điện thoại, số tài khoản).
  3. Tách link và QR.
  4. Chạy song song: phân tích hội thoại bằng LLM và kiểm tra từng URL.
  5. Ghép kết quả, kiểm tra bằng chứng khớp nguyên văn, trả về dạng streaming.
- **Đường hội thoại (agent, khi người dùng bấm "Trao đổi thêm"):** AI tự gọi công cụ khi cần:
  - `check_url`: heuristic URL, theo dõi chuyển hướng (chống SSRF), tuổi tên miền, Google Safe Browsing.
  - `decode_qr`: giải mã QR, tách VietQR/EMVCo.
  - `tra_kich_ban`: tra kho kịch bản lừa đảo có nguồn.
  - `tra_kenh_chinh_thuc`: hotline và trang chính chủ của ngân hàng, ví, cơ quan.
  - `check_phone`: chỉ phân tích định dạng và đối chiếu danh sách hotline chính thức. Chưa có kho số lừa đảo nên báo "chưa có dữ liệu".
  - Giới hạn số vòng gọi công cụ (tối đa ~5) và thời gian.

Máy chủ **không lưu** hội thoại, ảnh hay kết quả. Lịch sử hội thoại nằm ở trình duyệt người dùng và được gửi kèm mỗi lượt. Dữ liệu vẫn rời máy mỗi lần gọi, chỉ là máy chủ không giữ lại, và phải ghi đúng như vậy trong thông báo quyền riêng tư.

### 3.2 Hội thoại và bộ nhớ

- AI không tự nhớ. Extension giữ lịch sử (đã che dữ liệu) và gửi lại mỗi lượt.
- Giới hạn khoảng 10-15 lượt mỗi phiên. Khi dài, tóm tắt phần cũ hoặc đề nghị phiên mới.
- Dùng prompt caching cho phần lặp lại. Mức giảm chi phí sẽ kiểm tra khi triển khai.
- AI chỉ trả lời trong phạm vi lừa đảo và an toàn tài chính.

### 3.3 Extension

- Chrome, Manifest V3. Chấm đỏ, bong bóng kết quả và hội thoại đặt trong Shadow DOM để không bị CSS của trang phá.
- Quyền (tạm thời): `activeTab`, `scripting`, `contextMenus`, quyền truy cập tên miền máy chủ của ta, và nội dung chạy sẵn trên danh sách trang chat cụ thể (đề xuất Zalo web, Messenger, Facebook). Không xin quyền "mọi trang".
- Vị trí gạch chân tính từ chữ đã chọn trên chính trang. Ảnh chụp chỉ làm đường dự phòng, kết quả hiện ở bong bóng.
- Ảnh chỉ cắt đúng vùng đã khoanh, đọc QR ngay trên trình duyệt (jsQR hoặc ZXing).

### 3.4 Model AI

Đề xuất mặc định Claude Opus 5.5 (effort thấp) cho phân tích, tùy chọn Sonnet 5.5 hoặc Haiku 5.5 để giảm chi phí. Giá và tham số API trong kế hoạch bản 1 chưa kiểm chứng, phải đối chiếu tài liệu Anthropic trước khi tính ngân sách. Tên model lấy từ biến môi trường `MODEL_ID`.

## 4. Phân phối

- **Kênh chính:** trang web demo online (link) cộng file extension cài bằng "Load unpacked", có hướng dẫn trong tài liệu 1 trang A4.
- **Chrome Web Store:** đăng ký tài khoản nhà phát triển (~5 USD, đội tự trả) và nộp chế độ "Không công khai" khi có bản chạy ổn (dự kiến ~28/11). **Không dựa vào việc được duyệt kịp 03/12** (tài khoản mới, quyền đọc trang, có dấu hiệu duyệt chậm năm 2026).
- Thể lệ cấm sửa sản phẩm sau hạn chót: bản extension nộp phải đúng bản đã chốt.

## 5. Rủi ro chính

| Rủi ro | Cách giảm |
|---|---|
| Báo động nhầm | Bộ kiểm thử có cả hội thoại thường. Mức Nguy hiểm bắt buộc có bằng chứng xác minh |
| Độ trễ, hỏng khi demo | Đường nhanh cho kết quả đầu; agent chỉ chạy khi người dùng hỏi thêm; kết quả dự phòng bằng quy tắc |
| Agent không ổn định, tốn token | Giới hạn vòng lặp, thời gian, số lượt hội thoại |
| Extension hỏng trên Zalo/Messenger thật | Thử trên trang thật sớm; menu chuột phải làm đường lùi |
| Chi phí API | Rate limit, hạn mức chi tiêu, đổi model qua biến môi trường |
| Dữ liệu cá nhân (NĐ 13/2023) | Che dữ liệu, không lưu, kịch bản demo tự dựng và ghi nguồn |
| Danh sách tên miền và kịch bản không đầy đủ | Danh sách ~50 thương hiệu và 10-15 loại chiêu từ nguồn chính thống; ngoài phạm vi chỉ dùng dấu hiệu chung và nói rõ giới hạn |
| Prompt injection, SSRF | Bọc hội thoại như dữ liệu; điểm URL do quy tắc quyết định; chặn IP nội bộ khi theo dõi chuyển hướng |
| Phạm vi phình ra | Làm theo thứ tự ưu tiên ở mục 6 |

## 6. Thứ tự làm

1. **Máy chủ đường nhanh** + prompt và bộ kiểm thử (có hội thoại an toàn).
2. **Trang web demo online** với kịch bản dựng sẵn.
3. **Module URL, QR** (giao cho agy viết, Claude review và chạy test).
4. **Extension:** chấm đỏ, bong bóng kết quả, menu chuột phải, thử trên trang thật.
5. **Chụp vùng ảnh** và đọc QR trong ảnh.
6. **Hội thoại với AI** (agent và công cụ).
7. README, tài liệu 1 trang, slide ≤ 10 trang, video ≤ 3 phút.

## 7. Lịch tham khảo (25/11 → 03/12)

| Ngày | Việc | Mốc |
|---|---|---|
| 25-26/11 | Chốt đội hình và stack. Khung dự án, deploy, đường nhanh | Có link online |
| 27/11 | **Trưởng nhóm đăng ký đội** (làm xong buổi sáng). Prompt, URL, bộ kiểm thử | Đăng ký |
| 28/11 | Trang web demo. Bắt đầu extension | |
| 29-30/11 | Extension chạy trên trang thật. Chụp ảnh và QR | Có extension |
| 01/12 | Hội thoại với AI. README, tài liệu 1 trang | Đóng tính năng |
| 02/12 | Đóng băng code. Quay video. Slide | Video, slide nháp |
| 03/12 | Kiểm tra cuối, **nộp trước 18:00** | NỘP BÀI |

Danh sách nộp: (a) link và PDF 1 trang (kèm hướng dẫn cài extension); (b) zip mã nguồn và README (cách chạy, công nghệ, tài sản có sẵn, công cụ AI đã dùng gồm Claude Code và agy, nguồn dữ liệu); (c) slide PDF ≤ 10 trang; (d) MP4 ≤ 3 phút quay sản phẩm thật.

## 8. Quyết định đã chốt (tạm thời)

- Extension kiểu Grammarly là sản phẩm chính, cộng trang web demo online.
- Đầu vào: bôi đen chữ hoặc chụp vùng ảnh; chấm đỏ hiện sau khi chọn.
- Kết quả hiện trực tiếp, sau đó có nút "Trao đổi thêm với AI".
- Hội thoại giữ ở trình duyệt, máy chủ không lưu.
- Ba mức bằng chứng, có nguồn.
- Đường nhanh cho kết quả đầu, agent cho hội thoại.

### 8.1 Nguồn tra cứu uy tín URL (đã chốt, tra cứu ngày 25/11)

- **Nguồn chính:** Google Safe Browsing. Miễn phí, chỉ cho mục đích phi thương mại (áp dụng cho bài thi là suy luận của đội, cần đọc lại điều khoản). Cảnh báo phải ghi "Advisory provided by Google" và nói rõ rủi ro chỉ là nghi ngờ. Chọn v4 hay v5 khi tích hợp. Nếu thương mại hóa phải chuyển sang Web Risk.
- **Bổ sung nếu kịp:** URLhaus (cần Auth-Key, chưa đọc điều khoản).
- **Chưa dùng:** Tín Nhiệm Mạng (chưa thấy API hay quyền dùng lại dữ liệu), VirusTotal, urlscan.io, PhishTank, OpenPhish.
- Khóa API do đội tự tạo, đặt trong `.env`.

### 8.2 Stack (đã chốt 25/11, ưu tiên chất lượng)

Monorepo TypeScript (npm workspaces): `packages/core` dùng chung, `apps/web` Next.js 15 trên Amplify Singapore, `apps/extension` WXT + React. AI SDK với Bedrock hoặc khóa Anthropic riêng (đổi bằng biến môi trường). zod, Vitest, Playwright. Không dùng LangGraph, Python, vector DB ở bản này. Chi tiết trong `AGENTS.md`.

### 8.3 Các lớp kiểm tra URL

0. Chuẩn bị: tách tên miền thật (tldts), giải mã punycode, chuẩn hoá ký tự giả dạng, mở link rút gọn, theo dõi chuyển hướng đến đích cuối (chống SSRF).
1. Danh sách chính chủ: chính chủ, hay đang giả một thương hiệu trong danh sách.
2. Danh sách lừa đảo đã biết: Google Safe Browsing (URLhaus nếu kịp).
3. Dấu hiệu lạ: tên miền mới (RDAP), trộn bảng chữ, IP, nhiều tầng, đuôi rủi ro, không HTTPS.
4. Ngữ cảnh: AI đối chiếu lời người gửi với link (nhãn "AI nhận định").

Mọi lớp đều chạy rồi ghép kết quả. Link chính chủ vẫn tra lớp 2. Không lớp nào thấy gì thì kết luận "chưa thấy dấu hiệu", không bao giờ là "an toàn". Có thể nhớ tạm kết quả của một link vài phút.

### 8.4 Luồng chụp ảnh

Kích hoạt bằng phím tắt, biểu tượng extension hoặc chuột phải, kéo khung, cắt đúng vùng. Trình duyệt đọc QR (zxing-wasm, dự phòng jsQR). Máy chủ: song song kiểm tra link từ QR và AI đọc ảnh (trả chữ đọc được, link, phân tích); link tìm thấy trong ảnh được kiểm tra sau. Bằng chứng phải khớp phần chữ AI đọc. Hiện lại phần chữ đã đọc để người dùng đối chiếu. Ảnh gửi lên còn nguyên dữ liệu nhạy cảm, nên bản đầu thông báo rõ cho người dùng (cần bạn chốt).

## 9. Còn bỏ ngỏ (cần bạn quyết)

1. **Đội hình:** mấy người, ai là trưởng nhóm (đăng ký trước 27/11), phân vai (video, slide, thử trên trang thật).
2. **Stack:** Next.js TypeScript (vòng lặp gọi công cụ trực tiếp) hay Python FastAPI với LangGraph.
3. **Model và ngân sách API:** chọn model, ai trả, hạn mức chi tiêu.
4. **Danh sách trang chat hỗ trợ:** đề xuất Zalo web, Messenger, Facebook.
5. **Vị trí hội thoại:** bong bóng đè lên trang, bảng bên cạnh, hay kết hợp (kết quả ở bong bóng, hội thoại mở bảng bên).
6. **Mặc định khi chọn nội dung mới:** "Thêm vào" hay "Phân tích mới".
7. **Chrome Web Store:** có trả phí và nộp không, thời điểm nào.
8. **Nguồn tri thức:** duyệt danh sách tên miền chính chủ và kho kịch bản lừa đảo trước khi đưa vào.
9. ~~**Tên sản phẩm**~~: đã đổi thành **MoSafeMe** (27/11), repo vẫn là `scamlens`. Logo: khiên hồng tím với kính lúp.
