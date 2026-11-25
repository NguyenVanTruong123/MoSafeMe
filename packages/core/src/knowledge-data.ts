import type { KnowledgeEntry } from "./knowledge";

/**
 * Dữ liệu kho tri thức. Câu trích đã được đối chiếu nguyên văn với trang gốc vào ngày đọc ghi ở từng nguồn;
 * dấu hiệu và lời khuyên là tóm tắt, cần người rà lại. Thêm mục mới phải kèm nguồn chính thức.
 */
export const KNOWLEDGE_ENTRIES: KnowledgeEntry[] = [
  {
    "id": "KB-01",
    "title": "Giả nhân viên ngân hàng, ví điện tử xin OTP, mật khẩu",
    "signs": [
      "Người liên hệ tự xưng là nhân viên MoMo rồi yêu cầu cung cấp mã OTP, mật khẩu hoặc kích hoạt dịch vụ",
      "Cuộc gọi dùng số giả; số hoặc tên hiển thị có thể bị làm giả nên thấy đúng số vẫn chưa đủ để tin",
      "Hối thúc làm ngay, ví dụ dọa khóa tài khoản hoặc nói chỉ còn vài phút",
      "Bảo bấm link, quét mã QR, bấm Xác nhận hoặc kích hoạt dịch vụ để nhận quà hay xử lý sự cố",
      "Dùng tài khoản mạng xã hội mang hình đại diện MoMo, gửi ảnh thẻ nhân viên giả"
    ],
    "actions": [
      "Không cung cấp hay đọc lại mã OTP, mật khẩu cho bất kỳ ai.",
      "Nghi ngờ thì cúp máy và tự liên hệ MoMo qua kênh chính thức.",
      "Nếu đã lộ thông tin, báo MoMo và ngân hàng liên kết để khóa tạm, đồng thời trình báo công an."
    ],
    "sources": [
      {
        "publisher": "MoMo",
        "title": "Nhận biết dấu hiệu lừa đảo như thế nào?",
        "url": "https://www.momo.vn/hoi-dap/nhan-biet-dau-hieu-lua-dao-nhu-the-nao",
        "readAt": "2026-11-25",
        "quotes": [
          "MoMo KHÔNG BAO GIỜ yêu cầu bạn cung cấp mã OTP, mật khẩu tài khoản MoMo hay số tài khoản ngân hàng.",
          "Những kẻ lừa đảo thường giả mạo MoMo liên lạc với bạn để yêu cầu tiết lộ các thông tin bảo mật như mật khẩu, thông tin tài khoản ngân hàng, mã OTP"
        ]
      },
      {
        "publisher": "MoMo",
        "title": "Số điện thoại MoMo chính thức: Tra cứu và nhận ra ngay cuộc gọi mạo danh",
        "url": "https://www.momo.vn/tin-tuc/thong-bao/canh-bao-mao-danh-nhan-vien-momo-khi-goi-dien-5472",
        "publishedAt": "2026-07-03",
        "readAt": "2026-11-25",
        "quotes": [
          "Kẻ gian gọi điện qua số giả nước ngoài hoặc cục bộ, tự xưng là nhân viên MoMo để yêu cầu bạn cung cấp OTP, mật khẩu, kích hoạt dịch vụ",
          "Ai xin mã, dù xưng là ai, đều không phải MoMo."
        ]
      }
    ]
  },
  {
    "id": "KB-02",
    "needsUnofficialLink": true,
    "title": "Link giả nhận quà, đổi thưởng, trang đăng nhập giả",
    "signs": [
      "Tin nhắn hoặc email kèm link lạ mời nhận quà, nhận tiền hoặc đổi điểm thưởng sắp hết hạn",
      "Link dẫn tới website giả mạo hoặc yêu cầu tải ứng dụng không rõ nguồn gốc",
      "Trang hoặc ứng dụng giả yêu cầu nhập thông tin đăng nhập, mật khẩu, mã OTP",
      "Tên miền lạ, không thuộc hệ thống chính thức của ngân hàng (ví dụ đuôi .click, .top, .site)"
    ],
    "actions": [
      "Không bấm link lạ, không cài ứng dụng từ link được gửi đến.",
      "Không cung cấp số tài khoản, mật khẩu, mã OTP.",
      "Kiểm chứng qua chính quyền địa phương, ứng dụng hoặc tổng đài chính thức của ngân hàng."
    ],
    "sources": [
      {
        "publisher": "Bộ Công an",
        "title": "Cảnh báo lừa đảo liên quan chính sách tặng quà 100.000 đồng dịp 2/9",
        "url": "https://bocongan.gov.vn/bai-viet/canh-bao-lua-dao-lien-quan-chinh-sach-tang-qua-100-000-dong-dip-2-9-1756454143",
        "publishedAt": "2025-08-29",
        "readAt": "2026-11-25",
        "quotes": [
          "Gửi tin nhắn, email kèm đường link lạ với nội dung “Nhận quà tặng 100.000 đồng”, “Điền thông tin để nhận tiền”",
          "Nhà nước không bao giờ phát quà qua đường link lạ, ứng dụng không chính thống."
        ]
      },
      {
        "publisher": "Công an tỉnh Lai Châu",
        "title": "Cảnh giác trước thủ đoạn giả danh ngân hàng nhắn tin đổi điểm thưởng để chiếm đoạt tài sản",
        "url": "https://congan.laichau.gov.vn/thu-doan-pham-toi/canh-giac-truoc-thu-doan-gia-danh-ngan-hang-nhan-tin-doi-diem-thuong-de-chiem-doat-tai-san-3731.html",
        "publishedAt": "2025-10-21",
        "readAt": "2026-11-25",
        "quotes": [
          "Tại trang website, app giả mạo sẽ yêu cầu khách hàng nhập thông tin đăng nhập và mật khẩu, mã OTP.",
          "Không nhấp vào bất kỳ liên kết nào trong tin nhắn lạ, kể cả khi có tên hiển thị giống ngân hàng."
        ]
      }
    ]
  },
  {
    "id": "KB-03",
    "title": "Giả danh công an, viện kiểm sát, toà án",
    "signs": [
      "Người lạ gọi điện tự xưng là cán bộ Công an, Viện kiểm sát hoặc Tòa án",
      "Báo bạn liên quan đến vụ án, khoản vay hoặc hồ sơ tín dụng; có thể đọc đúng thông tin cá nhân",
      "Đe dọa tạm giam nếu không hợp tác",
      "Yêu cầu giữ máy, đóng kín phòng, không nói chuyện với ai",
      "Yêu cầu gom tiền, bán vàng rồi chuyển vào tài khoản do họ đưa để phục vụ điều tra"
    ],
    "actions": [
      "Không cung cấp thông tin cá nhân và không làm theo yêu cầu, kể cả chuyển tiền.",
      "Đến trụ sở Công an gần nhất hoặc liên hệ Công an xã để xác minh."
    ],
    "sources": [
      {
        "publisher": "Bộ Công an",
        "title": "Hà Tĩnh: Kịp thời ngăn chặn thủ đoạn giả danh cán bộ Công an lừa đảo chiếm đoạt tài sản",
        "url": "https://bocongan.gov.vn/bai-viet/kip-thoi-ngan-chan-thu-doan-gia-danh-can-bo-cong-an-lua-dao-chiem-doat-tai-san-1766401188",
        "publishedAt": "2025-12-22",
        "readAt": "2026-11-25",
        "quotes": [
          "Cơ quan Công an không làm việc qua điện thoại, không yêu cầu người dân giữ máy, cách ly với người thân, cũng không yêu cầu chuyển tiền, bán tài sản dưới bất kỳ hình thức nào.",
          "Đối tượng yêu cầu bà H phải giữ điện thoại, đóng kín phòng, không được liên lạc hay nói chuyện với bất kỳ ai, đồng thời đe dọa nếu không hợp tác sẽ bị tạm giam tại Hà Nội để điều tra."
        ]
      }
    ]
  },
  {
    "id": "KB-04",
    "title": "Dụ cài ứng dụng giả VNeID, dịch vụ công, thuế",
    "signs": [
      "Người lạ gọi điện tự xưng cán bộ xã/phường, cảnh sát khu vực hoặc cán bộ thuế",
      "Có thể đọc đúng thông tin cá nhân để tạo niềm tin",
      "Yêu cầu mở đường link hoặc cài ứng dụng VNeID, dịch vụ công, thuế do họ cung cấp",
      "Gửi file cài đặt đuôi .apk qua Zalo, Messenger",
      "Ứng dụng giả đòi quyền đọc tin nhắn, danh bạ, điều khiển thiết bị"
    ],
    "actions": [
      "Không làm theo yêu cầu qua điện thoại; cần cập nhật thông tin thì đến trực tiếp Công an xã/phường.",
      "Chỉ tải ứng dụng từ CH Play hoặc App Store.",
      "Nếu đã cài ứng dụng lạ, liên hệ ngân hàng khóa tài khoản, tắt nguồn điện thoại và trình báo Công an."
    ],
    "sources": [
      {
        "publisher": "Bộ Công an",
        "title": "Cảnh báo thủ đoạn lừa đảo cài ứng dụng VNeID giả mạo",
        "url": "https://bocongan.gov.vn/bai-viet/canh-bao-thu-doan-lua-dao-cai-ung-dung-vneid-gia-mao-d22-t45880",
        "publishedAt": "2025-07-05",
        "readAt": "2026-11-25",
        "quotes": [
          "Đối tượng yêu cầu người dân truy cập vào đường dẫn do chúng cung cấp hoặc cài đặt ứng dụng VNeID, dịch vụ công giả mạo có chứa mã độc.",
          "Nếu cần cập nhật thông tin phải ra trực tiếp Công an xã/phường nơi mình sinh sống."
        ]
      },
      {
        "publisher": "Công an tỉnh Nghệ An",
        "title": "Cảnh giác thủ đoạn lừa đảo mạo danh cơ quan thuế trong quá trình triển khai chính sách chuyển đổi quản lý thuế",
        "url": "https://congan.nghean.gov.vn/thong-tin-chuyen-de/canh-bao-toi-pham/202604/canh-giac-thu-doan-lua-dao-mao-danh-co-quan-thue-trong-qua-trinh-trien-khai-chinh-sach-chuyen-doi-quan-ly-thue-1056378/",
        "publishedAt": "2026-04-16",
        "readAt": "2026-11-25",
        "quotes": [
          "Các ứng dụng giả mạo này chứa mã độc, khi cài đặt sẽ yêu cầu cấp nhiều quyền truy cập như quyền đọc tin nhắn, quyền truy cập danh bạ, quyền điều khiển thiết bị."
        ]
      }
    ]
  },
  {
    "id": "KB-05",
    "title": "Chiếm tài khoản mạng xã hội rồi nhắn người quen vay tiền",
    "signs": [
      "Tài khoản Zalo của người quen nhắn vay tiền hoặc nhờ chuyển khoản với lý do cần gấp",
      "Cuộc gọi video xác nhận, thường ngắn, vẫn có thể là khuôn mặt và giọng nói giả bằng AI (Deepfake)",
      "Tài khoản nhận tiền mang tên người khác, hoặc tên không dấu, có ký tự lạ",
      "Tài khoản thường bị chiếm qua link giả, mã QR, yêu cầu cung cấp mã OTP hoặc cài ứng dụng lạ"
    ],
    "actions": [
      "Gọi qua số điện thoại thông thường hoặc gặp trực tiếp để xác minh trước khi chuyển tiền.",
      "Không bấm link, quét mã QR lạ hay đưa mã OTP, mật khẩu cho ai.",
      "Bật xác thực 2 lớp và kiểm tra thiết bị đang đăng nhập."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh An Giang",
        "title": "Cảnh giác thủ đoạn chiếm quyền tài khoản Zalo, sử dụng AI giả khuôn mặt để lừa đảo mượn tiền",
        "url": "https://congan.angiang.gov.vn/canh-giac-thu-doan-chiem-quyen-tai-khoan-zalo-su-dung-ai-gia-khuon-mat-de-lua-dao-muon-tien",
        "publishedAt": "2026-05-14",
        "readAt": "2026-11-25",
        "quotes": [
          "Sau khi chiếm được tài khoản, các đối tượng sẽ nghiên cứu danh bạ, cách giao tiếp, mối quan hệ của chủ tài khoản rồi nhắn tin cho người thân, bạn bè hoặc đồng nghiệp với lý do cần tiền gấp để vay mượn hoặc nhờ chuyển khoản.",
          "khi nhận được tin nhắn hoặc cuộc gọi vay mượn tiền qua mạng xã hội, kể cả cuộc gọi video, người dân cần chủ động xác minh bằng nhiều cách khác nhau"
        ]
      },
      {
        "publisher": "Công an tỉnh Khánh Hòa",
        "title": "Cảnh báo: Thủ đoạn chiếm quyền điều khiển Zalo – Giả danh cấp trên, người thân để vay tiền gấp",
        "url": "https://congan.khanhhoa.gov.vn/vi/canh-bao-thu-doan-chiem-quyen-dieu-khien-zalo-gia-danh-cap-tren-nguoi-than-de-vay-tien-gap",
        "publishedAt": "2026-05-18",
        "readAt": "2026-11-25",
        "quotes": [
          "Nhiều đối tượng đã sử dụng công nghệ Deepfake (giả mạo hình ảnh, giọng nói) để thực hiện các cuộc gọi video ngắn nhằm đánh lừa nạn nhân khi họ yêu cầu xác minh.",
          "phải gọi điện thoại trực tiếp vào số điện thoại của người đó để xác nhận (không gọi qua ứng dụng Zalo)."
        ]
      }
    ]
  },
  {
    "id": "KB-06",
    "title": "Việc nhẹ lương cao, làm nhiệm vụ phải nạp tiền",
    "signs": [
      "Mời làm cộng tác viên online qua mạng xã hội, việc đơn giản, không cần kinh nghiệm nhưng thu nhập hoặc hoa hồng cao",
      "Trả hoa hồng nhỏ cho những đơn đầu để tạo lòng tin",
      "Yêu cầu nạp tiền hoặc ứng tiền hàng để mở khóa, nâng cấp nhiệm vụ",
      "Viện cớ sai cú pháp, lỗi hệ thống để không hoàn tiền và đòi chuyển thêm",
      "Gửi link lạ để làm nhiệm vụ đánh giá, link chứa mã độc"
    ],
    "actions": [
      "Không chuyển tiền, đặt cọc hay ứng tiền trước để nhận việc.",
      "Không mở link lạ, không cung cấp thông tin tài khoản ngân hàng hay mã OTP.",
      "Nếu nghi bị lừa, báo ngay cho ngân hàng hoặc cơ quan công an gần nhất."
    ],
    "sources": [
      {
        "publisher": "BIDV",
        "title": "Cảnh báo thủ đoạn lừa đảo làm nhiệm vụ Online để nhận \"hoa hồng\"",
        "url": "https://bidv.com.vn/bidv/ca-nhan/thong-bao/thay-doi-mang-luoi/canh-bao-lua-dao-lam-nhiem-vu-online-nhan-hoa-hong",
        "publishedAt": "2025-04-08",
        "readAt": "2026-11-25",
        "quotes": [
          "Nạn nhân phải nạp tiền vào tài khoản do đối tượng cung cấp để “mở khóa” nhiệm vụ hoặc nâng cấp cấp độ để nhận lợi nhuận cao hơn.",
          "Tuyệt đối không chuyển khoản, nạp tiền theo yêu cầu của các đối tượng lạ hoặc cung cấp thông tin tài khoản ngân hàng, mã OTP."
        ]
      },
      {
        "publisher": "Cục Cảnh sát quản lý hành chính về trật tự xã hội",
        "title": "CẢNH GIÁC thủ đoạn lừa đảo tuyển cộng tác viên làm online 'việc nhẹ, lương cao'",
        "url": "https://canhsatquanlyhanhchinh.gov.vn/phong-chong-toi-pham/canh-giac-thu-doan-lua-dao-tuyen-cong-tac-vien-lam-online-viec-nhe-luong-cao-2681",
        "publishedAt": "2024-03-14",
        "readAt": "2026-11-25",
        "quotes": [
          "Khi tổng số tiền ứng ra cho đơn hàng đủ lớn (hàng trăm triệu) thì các đối tượng chặn liên lạc, chiếm đoạt tiền.",
          "Không chấp nhận đặt cọc, ứng tiền trước."
        ]
      }
    ]
  },
  {
    "id": "KB-07",
    "title": "Đầu tư tiền ảo, chứng khoán, ngoại hối cam kết lãi cao",
    "signs": [
      "Cam kết lợi nhuận cao bất thường, lãi cố định theo ngày hoặc tháng, không lỗ",
      "Cho rút lãi khoản nhỏ ban đầu rồi dụ nạp thêm nhiều tiền hơn",
      "Mời vào nhóm tư vấn trên mạng xã hội, dùng sàn, ứng dụng hoặc web giả mạo, không có giấy phép",
      "Thưởng hoa hồng khi lôi kéo người khác tham gia",
      "Muốn rút tiền phải đóng thêm thuế, phí; hệ thống báo bảo trì, lỗi hoặc đóng băng tài khoản"
    ],
    "actions": [
      "Dừng lại, không chuyển tiền đầu tư khi thấy các dấu hiệu bất thường.",
      "Không tham gia sàn, web, ứng dụng đầu tư tiền ảo hứa hẹn lợi nhuận cao.",
      "Không quảng bá, kêu gọi người khác sử dụng tiền ảo chưa được cơ quan nhà nước cho phép."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh Sơn La",
        "title": "Cảnh giác với thủ đoạn lừa đảo đầu tư tiền ảo, tiền số theo hình thức đa cấp trá hình",
        "url": "https://congan.sonla.gov.vn/canh-giac-voi-thu-doan-lua-dao-dau-tu-tien-ao-tien-so-theo-hinh-thuc-da-cap-tra-hinh/",
        "publishedAt": "2026-05-08",
        "readAt": "2026-11-25",
        "quotes": [
          "Người dân cần đặc biệt cảnh giác khi gặp các dấu hiệu sau: Cam kết lợi nhuận cao bất thường; Lãi suất cố định theo ngày hoặc theo tháng; Không có giấy phép hoạt động hợp pháp",
          "Nếu xuất hiện các dấu hiệu trên, người dân cần hết sức tỉnh táo và không chuyển tiền đầu tư"
        ]
      },
      {
        "publisher": "Công an tỉnh Nghệ An",
        "title": "Cảnh báo chiêu trò lừa đảo mời gọi đầu tư \"tiền ảo\" để chiếm đoạt tiền thật",
        "url": "https://congan.nghean.gov.vn/thong-tin-chuyen-de/canh-bao-toi-pham/202502/canh-bao-chieu-tro-lua-dao-moi-goi-dau-tu-tien-ao-de-chiem-doat-tien-that-1035610/",
        "publishedAt": "2025-02-28",
        "readAt": "2026-11-25",
        "quotes": [
          "Chúng hướng dẫn bị hại rút các khoản lợi nhuận đầu tiên này để tạo dựng lòng tin, sau đó xúi giục bị hại sẽ nạp thêm tiền để tăng tỷ suất lợi nhuận nhằm chiếm đoạt."
        ]
      }
    ]
  },
  {
    "id": "KB-08",
    "title": "Giả shipper đòi chuyển phí hoặc gửi link",
    "signs": [
      "Gọi điện, nhắn tin đòi chuyển khoản tiền hàng hoặc phí vận chuyển trước khi nhận hàng",
      "Báo đã giao cho người nhận thay khi bạn vắng nhà rồi yêu cầu chuyển khoản",
      "Sau đó báo chuyển nhầm vào tài khoản bảo hiểm, dọa trừ tiền hằng tháng nếu không làm theo",
      "Gửi email kèm link, trang web giả đòi thanh toán phí dịch vụ, phí hải quan"
    ],
    "actions": [
      "Không chuyển tiền hay trả cước khi chưa nhận và xác minh hàng.",
      "Không làm theo yêu cầu của số lạ, không cung cấp số tài khoản hay mã OTP.",
      "Phát hiện dấu hiệu lừa đảo thì báo cơ quan công an gần nhất."
    ],
    "sources": [
      {
        "publisher": "Tổng công ty Bưu điện Việt Nam",
        "title": "Cẩn trọng để không “sập bẫy” lừa đảo giao hàng",
        "url": "https://vnpost.vn/vi/hoat-dong-nganh/can-trong-de-khong-sap-bay-lua-dao-giao-hang",
        "publishedAt": "2025-02-26",
        "readAt": "2026-11-25",
        "quotes": [
          "thủ đoạn phổ biến nhất hiện nay là các đối tượng lừa đảo gọi điện hoặc nhắn tin yêu cầu khách hàng chuyển khoản tiền hàng hoặc phí vận chuyển trước khi nhận hàng.",
          "tuyệt đối không chuyển tiền/thanh toán bất cứ khoản tiền, cước phí nào khi chưa nhận và xác minh"
        ]
      },
      {
        "publisher": "Công an tỉnh Lâm Đồng",
        "title": "Cảnh báo thủ đoạn giả danh shipper lừa đảo chiếm đoạt tài sản",
        "url": "https://congan.lamdong.gov.vn/canh-bao-thu-doan-gia-danh-shipper-lua-dao-chiem-doat-tai-san-N817.aspx",
        "publishedAt": "2025-08-29",
        "readAt": "2026-11-25",
        "quotes": [
          "Các đơn vị vận chuyển uy tín không phát hành “thẻ bảo hiểm hàng hóa” hay tự động trừ tiền hằng tháng."
        ]
      }
    ]
  },
  {
    "id": "KB-09",
    "title": "Chuyển khoản nhầm rồi đòi trả hoặc ép thành khoản vay",
    "signs": [
      "Người lạ gọi, nhắn nói chuyển nhầm và đề nghị chuyển trả, có thể kèm biên lai giả",
      "Tin nhắn SMS, email giả ngân hàng báo vừa nhận tiền rồi yêu cầu chuyển trả vào tài khoản lạ",
      "Khoản tiền lạ kèm nội dung cho vay, sau đó có người giả bên thu nợ đòi trả kèm lãi cao và đe dọa",
      "Được gửi link chuyển tiền quốc tế để nhập thông tin tài khoản nhằm hoàn tiền"
    ],
    "actions": [
      "Không tiêu số tiền lạ và không tự chuyển trả cho người lạ.",
      "Liên hệ ngân hàng hoặc công an để xác minh, hoàn trả.",
      "Không bấm link, không cung cấp mật khẩu, mã OTP; bị đe dọa thì trình báo công an."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh Khánh Hòa",
        "title": "Cảnh báo chiêu trò lừa đảo “chuyển nhầm tiền” và hướng xử lý để bảo vệ bản thân",
        "url": "https://congan.khanhhoa.gov.vn/vi/canh-bao-chieu-tro-lua-dao-chuyen-nham-tien-va-huong-xu-ly-de-bao-ve-ban-than",
        "publishedAt": "2025-09-30",
        "readAt": "2026-11-25",
        "quotes": [
          "Đối tượng cố tình chuyển một khoản tiền (thường kèm nội dung như “cho vay” hoặc “giải ngân khoản vay”) vào tài khoản nạn nhân.",
          "Không chuyển lại tiền cho người lạ nếu không có bên thứ ba (ngân hàng/công an) xác minh, làm rõ, chứng kiến."
        ]
      },
      {
        "publisher": "Công an tỉnh Quảng Trị",
        "title": "Cảnh giác trước thủ đoạn lừa đảo “chuyển nhầm tiền” vào tài khoản ngân hàng",
        "url": "https://congan.quangtri.gov.vn/canh-giac-truoc-thu-doan-lua-dao-chuyen-nham-tien-vao-tai-khoan-ngan-hang/",
        "publishedAt": "2024-11-19",
        "readAt": "2026-11-25",
        "quotes": [
          "đối tượng sẽ giả danh là người thu hồi nợ của một công ty tài chính để liên hệ, dọa nạt và yêu cầu họ trả lại số tiền vừa nhận như một khoản vay với số lãi cắt cổ."
        ]
      }
    ]
  },
  {
    "id": "KB-10",
    "title": "Báo người thân cấp cứu, đòi tiền gấp",
    "signs": [
      "Người lạ tự xưng giáo viên hoặc nhân viên y tế báo con em, người thân đang cấp cứu",
      "Thúc giục chuyển tiền ngay để đóng viện phí, dọa chậm trễ sẽ nguy hiểm tính mạng",
      "Dùng lời lẽ gây hoảng loạn nhưng không nói rõ được thông tin của chính mình",
      "Giả nhân viên bệnh viện nhờ Công an xã nhắn gia đình gọi lại vào số do họ cung cấp"
    ],
    "actions": [
      "Bình tĩnh xác minh thông tin, không vội làm theo.",
      "Đến trực tiếp bệnh viện xác thực, không chuyển viện phí cho cá nhân qua điện thoại.",
      "Nghi bị lừa thì báo ngay cơ quan Công an gần nhất."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh Hà Tĩnh",
        "title": "Giả danh giáo viên/nhân viên y tế báo người thân đang cấp cứu",
        "url": "https://congan.hatinh.gov.vn/bai-viet/gia-danh-giao-viennhan-vien-y-te-bao-nguoi-than-dang-cap-cuu_1705455344.caht",
        "publishedAt": "2024-01-17",
        "readAt": "2026-11-25",
        "quotes": [
          "Các đối tượng lừa đảo tự xưng là giáo viên/nhân viên y tế, gọi điện cho phụ huynh, học sinh thông báo rằng con em/ người thân họ đang cấp cứu trong tình trạng nguy kịch."
        ]
      },
      {
        "publisher": "Công an tỉnh Thanh Hóa",
        "title": "Cảnh giác khi nhận được thông báo người thân bị tai nạn cấp cứu yêu cầu chuyển tiền viện phí gấp",
        "url": "https://conganthanhhoa.gov.vn/phong-chong-toi-pham/thong-bao-tim-chu-so-huu-phuong-tien/canh-bao-toi-pham-gia-danh-nhan-vien-benh-vien-goi-dien-yeu-cau-chuyen-tien-vien-phi-de-chiem-doat.html",
        "publishedAt": "2024-07-10",
        "readAt": "2026-11-25",
        "quotes": [
          "Trường hợp cấp cứu không đòi hỏi phải đóng viện phí trước, do đó nếu người dân nhận được thông báo có người thân bị tai nạn cần bình tĩnh, đến trực tiếp bệnh viện để xác thực"
        ]
      }
    ]
  },
  {
    "id": "KB-11",
    "title": "Làm quen tình cảm, gửi quà nước ngoài rồi đòi tiền",
    "signs": [
      "Người lạ quen qua mạng tự nhận là người nước ngoài, quân nhân, nhà ngoại giao hoặc Việt kiều",
      "Sau thời gian quan tâm, hẹn hò thì ngỏ ý gửi quà, tiền giá trị lớn về Việt Nam",
      "Người tự xưng hải quan, sân bay, bưu điện gọi yêu cầu đóng phí, thuế, tiền phạt để nhận quà",
      "Đóng tiền xong lại bị đòi thêm, bị dọa, rồi đối tượng cắt liên lạc"
    ],
    "actions": [
      "Không chuyển tiền để nhận quà.",
      "Không cung cấp thông tin cá nhân, tài khoản ngân hàng, mã OTP cho người chỉ quen qua mạng.",
      "Nếu vừa chuyển tiền, liên hệ ngay ngân hàng để được hướng dẫn phong tỏa tài khoản."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh Khánh Hòa",
        "title": "Cảnh giác thủ đoạn lừa đảo mạo danh người nước ngoài làm quen qua mạng xã hội, gửi quà từ nước ngoài về Việt Nam",
        "url": "https://congan.khanhhoa.gov.vn/vi/canh-giac-thu-doan-lua-dao-mao-danh-nguoi-nuoc-ngoai-lam-quen-qua-mang-xa-hoi-gui-qua-tu-nuoc-ngoai",
        "publishedAt": "2025-09-19",
        "readAt": "2026-11-25",
        "quotes": [
          "Mọi yêu cầu đóng phí nhận quà từ nước ngoài đều là lừa đảo. Không có bất kỳ cơ quan hợp pháp nào yêu cầu bạn chuyển tiền trước khi nhận quà."
        ]
      },
      {
        "publisher": "Công an tỉnh Tuyên Quang",
        "title": "Cảnh báo cảnh giác thủ đoạn lừa đảo làm quen qua mạng xã hội, gửi quà từ nước ngoài",
        "url": "https://congan.tuyenquang.gov.vn/vi/tin-bai/canh-bao-canh-giac-thu-doan-lua-dao-lam-quen-qua-mang-xa-hoi-gui-qua-tu-nuoc-ngoai?type=NEWS&id=163151",
        "publishedAt": "2025-11-28",
        "readAt": "2026-11-25",
        "quotes": [
          "Đối tượng thường giới thiệu là quân nhân, nhân viên chính phủ, ngoại giao nước ngoài hoặc Việt kiều…để tạo lòng tin",
          "Trường hợp mới chuyển tiền, ngay sau đó phát hiện hoặc nghi ngờ bị lừa đảo thì liên hệ ngay với Ngân hàng để được hướng dẫn phong tỏa tài khoản."
        ]
      }
    ]
  },
  {
    "id": "KB-12",
    "title": "Mã QR giả, mã QR độc hại",
    "signs": [
      "Mã QR giả dán đè lên mã thật (có thể thấy chồng, bong tróc) tại cửa hàng, quán ăn, bãi xe, khiến tiền vào tài khoản kẻ gian",
      "Mã QR hoặc link chứa mã gửi qua mạng xã hội, email, tin nhắn dẫn tới website giả để lấy dữ liệu",
      "Sau khi quét, trang lạ yêu cầu nhập mật khẩu, mã OTP hoặc thông tin thẻ",
      "Có lời thúc giục chuyển nhanh để nhận ưu đãi hoặc giữ chỗ",
      "Mã xuất hiện ở nơi bất thường, không rõ thông tin người nhận"
    ],
    "actions": [
      "Kiểm tra tên người nhận, số tài khoản, ngân hàng trước khi xác nhận chuyển tiền.",
      "Chỉ quét mã từ nguồn tin cậy, không nhập mật khẩu, mã OTP vào website lạ.",
      "Nghi ngờ thì dừng giao dịch và liên hệ ngân hàng hoặc cơ quan chức năng."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh Lai Châu",
        "title": "Cảnh giác với chiêu trò lừa đảo quét mã QR trong thanh toán online",
        "url": "https://congan.laichau.gov.vn/thu-doan-pham-toi/canh-giac-voi-chieu-tro-lua-dao-quet-ma-qr-trong-thanh-toan-online-3416.html",
        "publishedAt": "2025-08-27",
        "readAt": "2026-11-25",
        "quotes": [
          "Dán đè mã QR giả lên mã thật tại các điểm bán hàng, cây xăng, quán cà phê",
          "Kiểm tra kỹ thông tin người nhận sau khi quét mã (tên, số tài khoản, ngân hàng) trước khi xác nhận chuyển tiền."
        ]
      },
      {
        "publisher": "Công an tỉnh Ninh Bình",
        "title": "Cảnh báo hình thức lừa đảo bằng quét mã QR giả (Quishing)",
        "url": "https://congan.ninhbinh.gov.vn/canh-bao-hinh-thuc-lua-dao-bang-quet-ma-qr-gia-quishing",
        "publishedAt": "2026-03-11",
        "readAt": "2026-11-25",
        "quotes": [
          "Thủ đoạn của các đối tượng là sử dụng mã QR tài khoản cá nhân dán đè lên mã QR thanh toán thật tại các cửa hàng, bãi giữ xe, quán ăn, điểm du lịch",
          "không nhập mật khẩu, mã OTP vào website lạ; không quét mã QR nhận tiền từ người không rõ nguồn gốc."
        ]
      }
    ]
  },
  {
    "id": "KB-13",
    "title": "Giả nhân viên điện lực để lừa thanh toán, cài ứng dụng",
    "signs": [
      "Số lạ gọi xưng là nhân viên điện lực, báo chưa thanh toán phí hoặc đòi trả tiền điện gấp",
      "Hướng dẫn cài ứng dụng chăm sóc khách hàng giả rồi yêu cầu xác thực khuôn mặt",
      "Gửi đường link hoặc ứng dụng không rõ nguồn gốc"
    ],
    "actions": [
      "Không cung cấp thông tin cá nhân, tài khoản; không mở link hay tải ứng dụng người lạ gửi.",
      "Liên hệ trực tiếp đơn vị điện lực qua kênh chính thức để xác minh.",
      "Nếu đã bị lừa, báo ngay cơ quan Công an."
    ],
    "sources": [
      {
        "publisher": "Tập đoàn Điện lực Việt Nam (EVN)",
        "title": "EVNSPC cảnh báo thủ đoạn giả danh nhân viên điện lực, lừa người dân cài ứng dụng để chiếm đoạt tiền tỉ",
        "url": "https://www.evn.com.vn/d/vi-VN/news/EVNSPC-canh-bao-thu-doan-gia-danh-nhan-vien-dien-luc-lua-nguoi-dan-cai-ung-dung-de-chiem-doat-tien-ti-60-134-504904",
        "publishedAt": "2025-09-27",
        "readAt": "2026-11-25",
        "quotes": [
          "EVNSPC cũng khẳng định, Tổng công ty và các đơn vị thành viên không thu tiền điện qua Zalo và tin nhắn SMS.",
          "App CSKH EVNSPC không yêu cầu khách hàng xác thực khuôn mặt, vân tay."
        ]
      },
      {
        "publisher": "Công an tỉnh Nghệ An",
        "title": "Cảnh giác tội phạm lừa đảo chiếm đoạt tài sản dưới hình thức giả danh nhân viên điện lực",
        "url": "https://congan.nghean.gov.vn/thong-tin-chuyen-de/canh-bao-toi-pham/202506/canh-giac-toi-pham-lua-dao-chiem-doat-tai-san-duoi-hinh-thuc-gia-danh-nhan-vien-dien-luc-1044703/",
        "publishedAt": "2025-06-07",
        "readAt": "2026-11-26",
        "quotes": [
          "Các đối tượng yêu cầu người dân kết bạn Zalo truy cập vào các đường link lạ để cài đặt các ứng dụng điện lực giả mạo"
        ]
      }
    ]
  },
  {
    "id": "KB-14",
    "title": "Giả cán bộ bảo hiểm xã hội yêu cầu cập nhật dữ liệu",
    "signs": [
      "Người xưng cán bộ bảo hiểm xã hội gọi yêu cầu đồng bộ dữ liệu CCCD để cập nhật VssID",
      "Gửi đường link hoặc ứng dụng không rõ nguồn gốc"
    ],
    "actions": [
      "Không cung cấp thông tin cá nhân, tài khoản; không mở link hay tải ứng dụng người lạ gửi.",
      "Liên hệ trực tiếp cơ quan bảo hiểm xã hội qua kênh chính thức để xác minh.",
      "Nếu đã bị lừa, báo ngay cơ quan Công an."
    ],
    "sources": [
      {
        "publisher": "Cổng Thông tin điện tử tỉnh Tuyên Quang",
        "title": "BHXH khu vực XIX: Cảnh báo mạo danh cán bộ cơ quan BHXH yêu cầu đồng bộ dữ liệu căn cước công dân để cập nhập thông tin VssID-BHXH số.",
        "url": "https://www.tuyenquang.gov.vn/vi/post/bhxh-khu-vuc-xix-canh-bao-mao-danh-can-bo-co-quan-bhxh-yeu-cau-dong-bo-du-lieu-can-cuoc-cong-dan-de-cap-nhap-thong-tin-vssid-bhxh-so?type=NEWS&id=146951",
        "publishedAt": "2025-05-14",
        "readAt": "2026-11-25",
        "quotes": [
          "Thời gian gần đây trên địa bàn tỉnh Tuyên Quang một đối tượng mạo danh là cán bộ cơ quan Bảo hiểm xã hội (BHXH) khu vực XIX gọi điện cho người tham gia BHXH, bảo hiểm y tế (BHYT)"
        ]
      },
      {
        "publisher": "Bộ Khoa học và Công nghệ",
        "title": "Cảnh báo thủ đoạn lừa đảo về bảo hiểm xã hội, bảo hiểm y tế",
        "url": "https://mst.gov.vn/canh-bao-thu-doan-lua-dao-ve-bao-hiem-xa-hoi-bao-hiem-y-te-197240807081421685.htm",
        "publishedAt": "2024-05-26",
        "readAt": "2026-11-26",
        "quotes": [
          "mạo danh cán bộ cơ quan BHXH yêu cầu người dân đồng bộ dữ liệu căn cước công dân, cập nhật thông tin trên ứng dụng VssID - BHXH số."
        ]
      }
    ]
  },
  {
    "id": "KB-15",
    "title": "Dịch vụ giả hứa lấy lại tiền bị lừa",
    "signs": [
      "Quảng cáo, nhóm hoặc tài khoản mạng xã hội hứa lấy lại tiền đã bị lừa, cam kết nhanh chóng",
      "Giả danh công an, Cục An ninh mạng, luật sư; dùng hồ sơ, trang web, tài liệu giả",
      "Chủ động nhắn tin, gọi điện đề nghị hỗ trợ nạn nhân",
      "Yêu cầu đóng phí hồ sơ, phí pháp lý và thúc giục chuyển tiền"
    ],
    "actions": [
      "Không liên hệ các dịch vụ trên mạng hứa lấy lại tiền và không đóng phí.",
      "Không chia sẻ giấy tờ tùy thân, tài khoản ngân hàng, mã OTP.",
      "Lưu bằng chứng và trình báo tại cơ quan công an gần nhất."
    ],
    "sources": [
      {
        "publisher": "Cổng tingia.gov.vn (Cục Thông tin điện tử và Chuyển đổi số)",
        "title": "Không thể lấy lại tiền bị lừa đảo từ những lời quảng cáo trên mạng xã hội",
        "url": "https://tingia.gov.vn/khong-the-lay-lai-tien-bi-lua-dao-tu-nhung-loi-quang-cao-tren-mang-xa-hoi.html",
        "publishedAt": "2025-04-11",
        "readAt": "2026-11-25",
        "quotes": [
          "Tuyệt đối không tìm đến các trang mạng xã hội giới thiệu có thể lấy lại tiền bị lừa, tránh để bị mắc bẫy của các đối tượng lừa đảo."
        ]
      },
      {
        "publisher": "Công an tỉnh Nghệ An",
        "title": "Cảnh báo thủ đoạn lừa đảo: Giả danh \"Hỗ trợ lấy lại tiền bị lừa đảo\" để chiếm đoạt tài sản",
        "url": "https://congan.nghean.gov.vn/thong-tin-chuyen-de/canh-bao-toi-pham/202504/canh-bao-thu-doan-lua-dao-gia-danh-ho-tro-lay-lai-tien-bi-lua-dao-de-chiem-doat-tai-san-1040602/",
        "publishedAt": "2025-04-23",
        "readAt": "2026-11-25",
        "quotes": [
          "các đối tượng sẽ yêu cầu thanh toán các khoản phí như phí hồ sơ xử lý, phí pháp lý hoặc các lý do \"hợp lý\" khác.",
          "đồng thời không yêu cầu người dân chuyển tiền dưới bất kỳ hình thức nào."
        ]
      }
    ]
  },
  {
    "id": "KB-16",
    "title": "Giả nhà mạng dọa khoá thuê bao, nâng cấp SIM",
    "signs": [
      "Người tự xưng nhân viên Viettel, VNPT, MobiFone gọi báo SIM sắp bị khoá vì chưa nâng cấp 5G hoặc thuê bao chưa chuẩn hoá thông tin, thúc ép làm ngay",
      "Hướng dẫn soạn tin nhắn theo cú pháp lạ trên điện thoại (thực chất là chuyển hướng cuộc gọi hoặc đổi SIM) thay vì mời đến điểm giao dịch",
      "Yêu cầu gửi mã ICCID, số CMND/CCCD qua điện thoại hoặc tin nhắn để \"nâng cấp SIM 4G/eSIM miễn phí\"",
      "Xuất hiện tin xác nhận đổi SIM hoặc mã OTP dù mình không thực hiện giao dịch"
    ],
    "actions": [
      "Không soạn tin theo cú pháp lạ, không gửi mã ICCID hay giấy tờ cho người gọi lạ.",
      "Đến cửa hàng hoặc dùng kênh chính thức của nhà mạng khi cần nâng cấp SIM, cập nhật thông tin.",
      "Không chuyển tiền hay đăng nhập ngân hàng với lý do chuẩn hoá thông tin thuê bao."
    ],
    "sources": [
      {
        "publisher": "MobiFone",
        "title": "5 kiểu lừa đảo giả mạo nhà mạng và cách phòng tránh từ MobiFone",
        "url": "https://5g.mobifone.vn/tin-tuc/chi-tiet/5-kieu-lua-dao-gia-mao-nha-mang-va-cach-phong-tranh-tu-mobifone-21381",
        "readAt": "2026-11-26",
        "quotes": [
          "Kẻ gian giả danh nhân viên kỹ thuật, gọi điện hoặc nhắn tin yêu cầu khách hàng cung cấp mã ICCID, số CMND/CCCD để “nâng cấp SIM lên 4G hoặc eSIM miễn phí”.",
          "Nhà mạng chỉ hỗ trợ nâng cấp SIM tại cửa hàng hoặc kênh chính thức, không bao giờ yêu cầu khách hàng gửi mã ICCID hay giấy tờ cá nhân qua điện thoại hoặc tin nhắn."
        ]
      },
      {
        "publisher": "Công an tỉnh Tây Ninh",
        "title": "Cảnh báo: Thủ đoạn mạo danh nhân viên nhà mạng “Nâng cấp sim 5G” để chiếm đoạt tài sản",
        "url": "https://congan.tayninh.gov.vn/vi/chi-tiet-tin-tuc?Id=268422",
        "readAt": "2026-11-26",
        "quotes": [
          "Nội dung cuộc gọi thông báo SIM của người dùng sắp bị khóa do chưa thực hiện “nâng cấp lên 5G” hoặc chưa chuyển đổi theo yêu cầu của nhà mạng",
          "Tuyệt đối không làm theo bất kỳ hướng dẫn nào từ các cuộc gọi lạ tự xưng là nhân viên nhà mạng, đặc biệt là việc soạn tin nhắn theo cú pháp không rõ nguồn gốc."
        ]
      },
      {
        "publisher": "MobiFone",
        "title": "MobiFone cảnh báo khách hàng về việc lừa đảo chuẩn hóa thông tin thuê bao",
        "url": "https://www.mobifone.vn/tin-tuc/chi-tiet/mobifone-canh-bao-khach-hang-ve-viec-lua-dao-chuan-hoa-thong-tin-thue-bao-5941",
        "readAt": "2026-11-26",
        "quotes": [
          "quá trình chuẩn hóa không có nội dung nào cần thông tin liên quan đến tài khoản ngân hàng, Quý khách hàng tuyệt đối không thực hiện thao tác liên quan đến chuyển tiền, đăng nhập tài khoản ngân hàng."
        ]
      }
    ]
  },
  {
    "id": "KB-17",
    "title": "Thông báo phạt nguội giả",
    "signs": [
      "Tin nhắn hoặc cuộc gọi tự xưng CSGT, công an báo xe vi phạm chưa nộp phạt; Cục CSGT khẳng định không thông báo vi phạm qua điện thoại hay tin nhắn",
      "Tin kèm đường link tới trang giả giống Cổng Dịch vụ công hoặc trang cơ quan nhà nước, đòi nhập thông tin thẻ, mật khẩu ngân hàng, OTP",
      "Thúc ép bằng hạn gấp: giảm 50% nếu nộp sớm, tăng mức phạt nếu không xử lý trong 48 giờ",
      "Yêu cầu chuyển tiền vào tài khoản do người gọi, người nhắn đưa ra để nộp phạt"
    ],
    "actions": [
      "Không bấm link, không cung cấp thông tin ngân hàng, OTP và không chuyển tiền.",
      "Tự tra cứu trên VNeTraffic, VNeID, trang chính thức của Cục CSGT hoặc Cổng Dịch vụ công.",
      "Nếu đã cung cấp thông tin, liên hệ ngân hàng để khoá tài khoản và báo công an."
    ],
    "sources": [
      {
        "publisher": "Báo Điện tử Chính phủ (dẫn Bộ Công an)",
        "title": "Cảnh báo thủ đoạn giả danh cơ quan công an gửi tin nhắn 'phạt nguội' để lừa đảo, chiếm đoạt tài sản",
        "url": "https://baochinhphu.vn/canh-bao-thu-doan-gia-danh-co-quan-cong-an-gui-tin-nhan-phat-nguoi-de-lua-dao-102260910151049819.htm",
        "publishedAt": "2026-09-10",
        "readAt": "2026-11-26",
        "quotes": [
          "cơ quan công an không yêu cầu người dân nộp phạt hoặc cung cấp thông tin tài khoản ngân hàng, mật khẩu, mã OTP qua đường link được gửi từ các tin nhắn không xác định.",
          "Tin nhắn kèm đường link dẫn đến website giả mạo, được thiết kế có giao diện giống Cổng Dịch vụ công Quốc gia hoặc trang thông tin của cơ quan Nhà nước"
        ]
      },
      {
        "publisher": "Báo Điện tử Chính phủ (dẫn Cục Cảnh sát giao thông)",
        "title": "CSGT không thông báo vi phạm trật tự ATGT qua điện thoại, công bố thêm đường dây nóng",
        "url": "https://baochinhphu.vn/csgt-khong-thong-bao-vi-pham-trat-tu-atgt-qua-dien-thoai-cong-bo-them-duong-day-nong-102250806184505248.htm",
        "publishedAt": "2025-08-06",
        "readAt": "2026-11-26",
        "quotes": [
          "Cục CSGT cho biết mọi trường hợp nhắn tin hoặc gọi điện thông báo lỗi vi phạm trật tự an toàn giao thông tới người dân đều là giả mạo và có dấu hiệu lừa đảo."
        ]
      },
      {
        "publisher": "Công an tỉnh Nghệ An",
        "title": "Cảnh sát giao thông cảnh báo chiêu lừa nộp 'phạt nguội', gửi giấy phạt qua shipper",
        "url": "https://congan.nghean.gov.vn/thong-tin-chuyen-de/canh-bao-toi-pham/202505/canh-sat-giao-thong-canh-bao-chieu-lua-nop-phat-nguoi-gui-giay-phat-qua-shipper-1041722/",
        "publishedAt": "2025-05-06",
        "readAt": "2026-11-26",
        "quotes": [
          "Lực lượng công an không gọi điện, không gửi giấy phạt qua shipper, không yêu cầu người dân chuyển tiền qua điện thoại."
        ]
      }
    ]
  },
  {
    "id": "KB-18",
    "title": "Vay tiền online đòi đóng phí trước",
    "signs": [
      "Quảng cáo vay trên mạng hứa giải ngân rất nhanh, không thế chấp, hỗ trợ nợ xấu, thủ tục đơn giản",
      "Báo hồ sơ đã duyệt nhưng bắt chuyển trước phí hồ sơ, phí bảo hiểm khoản vay, phí xác minh, ký quỹ hoặc thuế mới giải ngân",
      "Báo lỗi (sai thông tin tài khoản, đóng băng tài khoản) và đòi nộp thêm tiền để sửa lỗi, kích hoạt khoản vay",
      "Yêu cầu tải ứng dụng vay không rõ nguồn gốc"
    ],
    "actions": [
      "Không chuyển bất kỳ khoản phí nào để được xét duyệt hoặc giải ngân.",
      "Chỉ vay tại ngân hàng, tổ chức tín dụng, công ty tài chính được cấp phép.",
      "Nếu đã chuyển tiền, dừng giao dịch, lưu bằng chứng và trình báo công an."
    ],
    "sources": [
      {
        "publisher": "Công an thành phố Cần Thơ",
        "title": "Cảnh giác “bẫy kép” lừa đảo vay tiền online và mạo danh chuyên gia hỗ trợ tài chính trên không gian mạng",
        "url": "https://congan.cantho.gov.vn/phong-chong-toi-pham/canh-giac-bay-kep-lua-dao-vay-tien-online-va-mao-danh-chuyen-gia-ho-tro-tai-chinh-tren-khong-gian-mang-12066.html",
        "publishedAt": "2026-11-16",
        "readAt": "2026-11-26",
        "quotes": [
          "Các cơ quan, tổ chức tài chính uy tín tuyệt đối không bao giờ yêu cầu người vay phải đóng tiền đặt cọc, phí bảo hiểm khoản vay hay phí “sửa lỗi tài khoản” trước khi giải ngân."
        ]
      },
      {
        "publisher": "Công an thành phố Cần Thơ",
        "title": "Tân Thạnh: Cảnh báo thủ đoạn lừa đảo vay tiền trực tuyến",
        "url": "https://congan.cantho.gov.vn/thong-tin-chuyen-de/tan-thanh-canh-bao-thu-doan-lua-dao-vay-tien-truc-tuyen-8737.html",
        "publishedAt": "2026-07-04",
        "readAt": "2026-11-26",
        "quotes": [
          "các đối tượng viện ra nhiều lý do như: đóng phí hồ sơ, phí bảo hiểm khoản vay, phí xác minh tài khoản, phí mở hạn mức, tiền ký quỹ hoặc tiền thuế… để yêu cầu người vay chuyển tiền trước.",
          "Không chuyển tiền dưới bất kỳ hình thức nào đối với các yêu cầu phải chuyển tiền đóng phí trước khi được xem xét hoặc giải ngân hồ sơ vay."
        ]
      }
    ]
  },
  {
    "id": "KB-19",
    "title": "Bán hàng giả mạo, lấy tiền cọc rồi biến mất",
    "signs": [
      "Trang hoặc tài khoản mạng xã hội rao giá rẻ bất thường (có trường hợp thấp hơn thị trường 20-40%)",
      "Fanpage đặt tên gần giống, sao chép hình ảnh, bài viết của người bán uy tín",
      "Thúc khách chuyển khoản đặt cọc trước, sau đó viện lý do phát sinh để đòi chuyển thêm",
      "Nhận tiền xong không giao hàng hoặc giao sai, chặn liên lạc, đóng hoặc đổi tên trang"
    ],
    "actions": [
      "Kiểm tra thời gian hoạt động và độ xác thực của trang trước khi mua.",
      "Ưu tiên sàn thương mại điện tử uy tín, thoả thuận chỉ thanh toán sau khi nhận và kiểm tra hàng.",
      "Báo công an gần nhất nếu nghi bị lừa."
    ],
    "sources": [
      {
        "publisher": "Bộ Công an",
        "title": "Cảnh giác chiêu trò lập trang fanpage mạo danh để chiếm tiền đặt cọc mua điện thoại, máy tính, đồng hồ",
        "url": "https://www.mps.gov.vn/bai-viet/catp-hai-phong-lat-tay-chieu-tro-lap-trang-fanpage-mao-danh-de-chiem-tien-dat-coc-mua-dien-thoai-may-tinh-dong-ho-1778130949",
        "publishedAt": "2026-05-07",
        "readAt": "2026-11-26",
        "quotes": [
          "các đối tượng lừa đảo đã sử dụng chiêu trò lập fanpage giả mạo với tên gọi tương tự trang chính chủ",
          "Sau khi nhận tiền đặt cọc, các đối tượng cắt đứt liên lạc, chặn tài khoản, xóa tin nhắn, đóng fanpage hoặc đổi tên để tránh bị truy vết."
        ]
      },
      {
        "publisher": "Công an tỉnh Nghệ An",
        "title": "Cảnh báo thủ đoạn lừa đảo bán hàng giá rẻ trên mạng",
        "url": "https://congan.nghean.gov.vn/thong-tin-chuyen-de/canh-bao-toi-pham/202408/canh-bao-thu-doan-lua-dao-ban-hang-gia-re-tren-mang-1017457/",
        "publishedAt": "2024-08-05",
        "readAt": "2026-11-26",
        "quotes": [
          "chỉ thanh toán sau khi đã được nhận và kiểm tra hàng để tránh rủi ro bị lừa đảo mất tiền đặt cọc"
        ]
      }
    ]
  },
  {
    "id": "KB-20",
    "title": "Vé máy bay, phòng khách sạn, tour giá rẻ giả",
    "signs": [
      "Fanpage, website mạo danh hãng bay, khách sạn, công ty lữ hành (kể cả có tích xanh), nhiều trang mới lập hoặc mới đổi tên",
      "Rao giá rẻ bất thường, vé giờ chót, vé huỷ, suất nội bộ và thúc chuyển tiền nhanh vì số lượng có hạn",
      "Đòi đặt cọc hoặc trả toàn bộ khi chỉ thoả thuận qua tin nhắn, không có hợp đồng, hoá đơn hay xác nhận đặt chỗ hợp lệ",
      "Gửi vé, mã đặt phòng giả rồi đòi thanh toán nốt hoặc cắt liên lạc"
    ],
    "actions": [
      "Mua qua website, ứng dụng chính thức hoặc đại lý được uỷ quyền.",
      "Liên hệ hãng bay, nơi lưu trú qua số chính thức để xác nhận mã đặt chỗ trước khi trả hết tiền.",
      "Không chuyển cọc khi chưa xác thực đầy đủ thông tin người bán."
    ],
    "sources": [
      {
        "publisher": "Bộ Công an",
        "title": "Cảnh báo bẫy lừa đảo khi đặt phòng, vé máy bay dịp Tết",
        "url": "https://bocongan.gov.vn/bai-viet/hai-phong-canh-bao-bay-lua-dao-khi-dat-phong-ve-may-bay-dip-tet-1770360228",
        "publishedAt": "2026-02-06",
        "readAt": "2026-11-26",
        "quotes": [
          "Đối tượng thường viện lý do “vé giờ chót”, “vé hủy”, “suất nội bộ”, “phòng vừa trả”, thúc giục người mua chuyển tiền nhanh vì số lượng có hạn.",
          "các đối tượng yêu cầu nạn nhân chuyển tiền đặt cọc hoặc thanh toán toàn bộ chi phí, sau đó cắt đứt liên lạc hoặc gửi vé, xác nhận đặt phòng giả mạo."
        ]
      },
      {
        "publisher": "Bộ Công an",
        "title": "Cảnh báo: Thủ đoạn lừa đảo mùa du lịch",
        "url": "https://bocongan.gov.vn/bai-viet/canh-bao-thu-doan-lua-dao-mua-du-lich-d22-t45881",
        "publishedAt": "2025-07-05",
        "readAt": "2026-11-26",
        "quotes": [
          "Yêu cầu người dân chuyển tiền trước 50% để đặt cọc, sau đó cung cấp code đặt phòng giả mạo và yêu cầu nạn nhân thanh toán toàn bộ số tiền trước.",
          "Liên hệ qua số điện thoại chính thống của các hãng hàng không, cơ sở lưu trú, khu nghỉ dưỡng… để kiểm tra mã của mình"
        ]
      }
    ]
  },
  {
    "id": "KB-21",
    "title": "Giả nhà trường, giáo viên đòi nộp học phí",
    "signs": [
      "Tài khoản, nhóm chat giả dùng tên, ảnh giáo viên hoặc logo trường thông báo thu học phí, đồng phục, bảo hiểm, quỹ lớp",
      "Yêu cầu chuyển vào tài khoản cá nhân lạ hoặc quét mã QR nhưng giới thiệu là tài khoản của trường",
      "Viện lý do không dùng tài khoản chính thức: hệ thống thanh toán bảo trì, giáo viên tạm thu, đơn vị liên kết",
      "Thúc ép nộp ngay trong ngày, doạ ảnh hưởng quyền lợi học sinh hoặc hứa giảm giá nếu nộp sớm",
      "Từ chối nghe gọi để xác nhận với lý do đang họp, đang dạy hoặc sóng yếu"
    ],
    "actions": [
      "Gọi cho giáo viên chủ nhiệm hoặc văn phòng trường qua số và kênh chính thức đã biết từ trước.",
      "Đối chiếu tên chủ tài khoản, số tài khoản, nội dung thu với thông báo chính thức trước khi chuyển tiền."
    ],
    "sources": [
      {
        "publisher": "Bộ Công an",
        "title": "Công an thành phố Quảng Ninh cảnh báo thủ đoạn giả danh nhà trường, giáo viên lừa đảo đầu năm học mới",
        "url": "https://bocongan.gov.vn/bai-viet/cong-an-thanh-pho-quang-ninh-canh-bao-thu-doan-gia-danh-nha-truong-giao-vien-lua-dao-dau-nam-hoc-moi-1788766248",
        "publishedAt": "2026-09-07",
        "readAt": "2026-11-26",
        "quotes": [
          "Đặc biệt cảnh giác với trường hợp tài khoản nhận tiền là tài khoản cá nhân nhưng được giới thiệu là tài khoản của nhà trường.",
          "Trước khi chuyển khoản, cần đối chiếu tên chủ tài khoản, số tài khoản và nội dung thanh toán với thông báo chính thức của nhà trường."
        ]
      },
      {
        "publisher": "Công an thành phố Cần Thơ",
        "title": "Cảnh giác thủ đoạn mạo danh nhà trường, giáo viên lừa đảo trong mùa tựu trường",
        "url": "https://congan.cantho.gov.vn/dau-tranh-phan-bac/canh-giac-thu-doan-mao-danh-nha-truong-giao-vien-lua-dao-trong-mua-tuu-truong-10405.html",
        "publishedAt": "2026-09-09",
        "readAt": "2026-11-26",
        "quotes": [
          "Đối tượng yêu cầu phụ huynh chuyển tiền vào tài khoản cá nhân, kèm theo nhiều lý do để giải thích vì sao không phải tài khoản chính thức của nhà trường"
        ]
      },
      {
        "publisher": "Công an tỉnh Hưng Yên",
        "title": "Cảnh báo thủ đoạn mạo danh nhà trường thông báo thu các khoản đầu năm học để lừa đảo chiếm đoạt tài sản",
        "url": "https://congan.hungyen.gov.vn/canh-bao-thu-doan-mao-danh-nha-truong-thong-bao-thu-cac-khoan-dau-nam-hoc-de-lua-dao-chiem-doat-tai-san-c238207.html",
        "publishedAt": "2026-07-22",
        "readAt": "2026-11-26",
        "quotes": [
          "Khi phụ huynh thắc mắc hoặc đề nghị gọi điện thoại, gọi video để xác nhận, các đối tượng thường viện lý do đang bận"
        ]
      }
    ]
  },
  {
    "id": "KB-22",
    "title": "Kêu gọi từ thiện, quyên góp giả",
    "signs": [
      "Fanpage, tài khoản mạo danh Mặt trận Tổ quốc, Hội Chữ thập đỏ hoặc người nổi tiếng đăng lời kêu gọi ủng hộ",
      "Yêu cầu chuyển tiền ủng hộ vào tài khoản cá nhân hoặc tài khoản công ty không chính thống",
      "Dùng ảnh, video cắt ghép hoặc AI để bi kịch hoá hoàn cảnh",
      "Tài khoản mạng xã hội của người làm từ thiện bị chiếm rồi đăng bài kêu gọi giả",
      "Tin nhắn, email chủ đề từ thiện kèm đường dẫn độc hại lấy thông tin ngân hàng"
    ],
    "actions": [
      "Ủng hộ qua tổ chức được Nhà nước cho phép tiếp nhận như Mặt trận Tổ quốc, Hội Chữ thập đỏ; tự liên hệ để xác nhận số tài khoản.",
      "Kiểm chứng trên kênh chính thống hoặc với cơ quan địa phương trước khi ủng hộ qua cá nhân."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh Lâm Đồng",
        "title": "Lừa đảo từ thiện - cái bẫy đằng sau những nỗi đau",
        "url": "https://congan.lamdong.gov.vn/lua-dao-tu-thien--cai-bay-dang-sau-nhung-noi-dau-N2456.aspx",
        "publishedAt": "2025-12-04",
        "readAt": "2026-11-26",
        "quotes": [
          "Các đối tượng lập tài khoản giả mạo Mặt trận Tổ quốc, Hội Chữ thập đỏ hoặc người nổi tiếng, đăng tải thông tin, hình ảnh, video cắt ghép, sử dụng AI để bi kịch hóa hoàn cảnh",
          "Thủ đoạn khác là chiếm đoạt tài khoản mạng xã hội của những người làm từ thiện hoặc người có lượng theo dõi lớn để đăng bài kêu gọi giả mạo."
        ]
      },
      {
        "publisher": "Hội Chữ thập đỏ Việt Nam",
        "title": "Cảnh báo giả mạo Hội Chữ thập đỏ nhận tiền ủng hộ đồng bào bị thiệt hại bởi bão số 3",
        "url": "https://www.redcross.org.vn/canh-bao-gia-mao-hoi-chu-thap-do-nhan-tien-ung-ho-dong-bao-bi-thiet-hai-boi-bao-so-3.html/",
        "publishedAt": "2024-09-14",
        "readAt": "2026-11-26",
        "quotes": [
          "Đặc biệt, người dân không nên chuyển tiền vào các tài khoản cá nhân hoặc tài khoản công ty không chính thống."
        ]
      }
    ]
  },
  {
    "id": "KB-23",
    "title": "Dụ nâng hạn mức hoặc rút tiền thẻ tín dụng",
    "signs": [
      "Người lạ xưng nhân viên ngân hàng gọi mời nâng hạn mức thẻ hoặc rút tiền mặt từ thẻ lãi suất 0%",
      "Chuyển sang Zalo, Telegram để làm thủ tục và gửi đường link giả giao diện ngân hàng",
      "Đòi số thẻ, ngày hết hạn, mã CVV, mã OTP để xác nhận nâng hạn mức",
      "Đòi ảnh căn cước, ảnh cá nhân và OTP, sau đó bảo chờ hệ thống phê duyệt"
    ],
    "actions": [
      "Không cung cấp mã CVV, OTP, thông tin thẻ cho bất kỳ ai, kể cả người xưng là nhân viên ngân hàng.",
      "Chỉ nâng hạn mức trên ứng dụng chính thức của ngân hàng hoặc tại quầy giao dịch."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh Tây Ninh",
        "title": "Cảnh báo chiêu trò mạo danh nhân viên ngân hàng nâng hạn mức thẻ tín dụng để lừa đảo",
        "url": "https://congan.tayninh.gov.vn/vi/chi-tiet-tin-tuc?Id=267994",
        "publishedAt": "2026-03-23",
        "readAt": "2026-11-26",
        "quotes": [
          "chúng gửi các đường link website giả mạo giao diện ngân hàng và yêu cầu nạn nhân nhập các thông tin thẻ tín dụng để “xác nhận nâng hạn mức”.",
          "Việc nâng hạn mức thẻ tín dụng chỉ nên thực hiện trực tiếp trên ứng dụng chính thức của ngân hàng hoặc tại quầy giao dịch."
        ]
      },
      {
        "publisher": "Công an tỉnh Vĩnh Long",
        "title": "Cảnh giác thủ đoạn mạo danh nhân viên ngân hàng hỗ trợ “nâng hạn mức thẻ tín dụng” để chiếm đoạt tài sản",
        "url": "https://congan.vinhlong.gov.vn/canh-bao-phuong-thuc-thu-doan-cua-toi-pham/canh-giac-thu-doan-mao-danh-nhan-vien-ngan-hang-ho-tro-nang-han-muc-the-tin-dung-de-chiem-doat-tai-san-6626.html",
        "publishedAt": "2026-09-09",
        "readAt": "2026-11-26",
        "quotes": [
          "mạo danh nhân viên ngân hàng, gọi điện thông báo khách hàng được hỗ trợ nâng hạn mức thẻ tín dụng, hưởng ưu đãi hoặc tham gia các chương trình khuyến mại"
        ]
      }
    ]
  },
  {
    "id": "KB-24",
    "title": "Bắt cóc online: ép tự cách ly rồi đòi tiền gia đình",
    "signs": [
      "Bị yêu cầu rời nơi ở, một mình thuê khách sạn và giữ bí mật",
      "Bị buộc cắt liên lạc với gia đình, chỉ duy trì liên lạc với người lạ qua ứng dụng gọi video như Zoom",
      "Bị bắt dựng chuyện du học, chương trình trao đổi sinh viên để xin gia đình số tiền lớn",
      "Bị ép gửi hình ảnh nhạy cảm dưới danh nghĩa kiểm tra rồi dùng để đe doạ, tống tiền",
      "Gia đình nhận cuộc gọi báo con bị bắt cóc, đòi tiền chuộc kèm hình ảnh đe doạ trong lúc không liên lạc được với con"
    ],
    "actions": [
      "Không tự cách ly, thuê khách sạn hay cắt liên lạc với gia đình theo yêu cầu của người tự xưng cơ quan chức năng.",
      "Gia đình trình báo công an ngay khi phát hiện dấu hiệu bất thường."
    ],
    "sources": [
      {
        "publisher": "Bộ Công an",
        "title": "Cảnh giác trước thủ đoạn “bắt cóc online\"",
        "url": "https://bocongan.gov.vn/bai-viet/canh-giac-thu-doan-bat-coc-online-gia-danh-cong-an-co-lap-sinh-vien-de-chiem-doat-tien-1791168262",
        "publishedAt": "2026-10-05",
        "readAt": "2026-11-26",
        "quotes": [
          "Người thân nhận được cuộc gọi thông báo em N. bị “bắt cóc”, yêu cầu chuyển 150 triệu đồng tiền chuộc, kèm theo những lời đe dọa và hình ảnh, video nhạy cảm của nạn nhân.",
          "Các đối tượng tiếp tục buộc nạn nhân thuê phòng khách sạn, không liên lạc với người khác, dựng chuyện được nhận suất du học tại Mỹ"
        ]
      },
      {
        "publisher": "Bộ Công an",
        "title": "Cảnh báo thủ đoạn lừa đảo, “bắt cóc online” nhằm vào người trẻ",
        "url": "https://www.mps.gov.vn/bai-viet/canh-bao-thu-doan-lua-dao-bat-coc-online-nham-vao-nguoi-tre-1793524412",
        "publishedAt": "2026-11-01",
        "readAt": "2026-11-26",
        "quotes": [
          "không yêu cầu người dân tự cách ly, thuê khách sạn, cắt đứt liên lạc với gia đình để phục vụ điều tra."
        ]
      }
    ]
  },
  {
    "id": "KB-25",
    "title": "Giả học bổng, du học, xuất khẩu lao động",
    "signs": [
      "Thông báo, văn bản học bổng hay du học giả chữ ký, con dấu, mạo danh cơ quan quản lý hoặc trường uy tín",
      "Yêu cầu nộp phí hồ sơ, chứng minh tài chính hoặc thực hiện giao dịch tiền để tham gia chương trình",
      "Báo trúng học bổng kèm đường link lạ, mã QR, đòi giấy tờ tuỳ thân hoặc tài khoản ngân hàng",
      "Cá nhân hứa đưa đi lao động nước ngoài thủ tục nhanh, chi phí thấp, lương cao",
      "Mời chào qua website, Facebook, Zalo không chính thống, đơn vị không có chức năng xuất khẩu lao động"
    ],
    "actions": [
      "Tra cứu học bổng tại cổng thông tin Bộ Giáo dục và Đào tạo, kênh chính thức của trường hoặc cơ quan ngoại giao.",
      "Chỉ liên hệ doanh nghiệp được cấp phép đưa lao động đi nước ngoài và kiểm chứng thông tin qua nhiều nguồn."
    ],
    "sources": [
      {
        "publisher": "Công an tỉnh Hưng Yên",
        "title": "Phòng An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao Công an tỉnh Hưng Yên cảnh báo thủ đoạn giả mạo học bổng, tài trợ du học.",
        "url": "https://congan.hungyen.gov.vn/phong-an-ninh-mang-va-phong-chong-toi-pham-su-dung-cong-nghe-cao-cong-an-tinh-hung-yen-canh-bao-thu-doan-gia-mao-hoc-bong-tai-tro-du-hoc-c230946.html",
        "publishedAt": "2025-09-18",
        "readAt": "2026-11-26",
        "quotes": [
          "Cảnh giác với mọi thông báo yêu cầu nộp phí hồ sơ, chứng minh tài chính hoặc truy cập đường link lạ.",
          "một số văn bản, thông báo đã bị giả mạo chữ ký, con dấu, kèm nội dung mời chào tham gia học bổng hoặc chương trình du học."
        ]
      },
      {
        "publisher": "Công an tỉnh Nghệ An",
        "title": "Cảnh báo thủ đoạn lừa đảo xuất khẩu lao động nhằm chiếm đoạt tài sản",
        "url": "https://congan.nghean.gov.vn/thong-tin-chuyen-de/canh-bao-toi-pham/202503/canh-bao-thu-doan-lua-dao-xuat-khau-lao-dong-nham-chiem-doat-tai-san-1037065/",
        "publishedAt": "2025-03-17",
        "readAt": "2026-11-26",
        "quotes": [
          "đưa người dân đi lao động tại nước ngoài với thủ tục nhanh, chi phí thấp và công việc hấp dẫn, lương cao nhằm thu hút người dân, sau đó chiếm đoạt tài sản.",
          "không liên hệ, giao dịch với các tổ chức, cá nhân không có chức năng hoạt động xuất khẩu lao động."
        ]
      }
    ]
  }
];
