/**
 * Nội dung của mạng xã hội giả lập "Kết Nối" để thử MoSafeMe. Mọi tên người, trang, số điện thoại,
 * số tài khoản và đường link đều là dữ liệu minh hoạ. Các bài lừa viết theo thủ đoạn đã được cơ quan
 * chức năng cảnh báo (xem packages/core/src/knowledge-data.ts); có cả bài thật dễ bị nhầm.
 *
 * Số trong danh sách cảnh báo minh hoạ: điện thoại 0123456781, 0123456782; tài khoản
 * Vietcombank 000011112222, MB 000033334444, TPBank 000055556666.
 *
 * `expect` là mức chấp nhận được, dùng cho thu_nghiem_ai/kiem_tra_demo.mjs; giao diện không hiện.
 * `title` trung tính (bài gì, của ai), không lộ kết quả, để trang không giống kịch bản dựng sẵn.
 */

export type Level = "danger" | "caution" | "no_signal";
export type Tab = "feed" | "groups" | "market" | "videos" | "messages" | "phone";

export type Person = { name: string; color: string; verified?: boolean };

/** Một tình huống để thử: có trong hướng dẫn demo và được script kiểm tra. */
export type DemoCase = { id: string; title: string; expect: Level[] };

export type Link = { text: string; href: string };

export type Comment = DemoCase & { author: Person; text: string; time: string };

export type Post = DemoCase & {
  author: Person;
  time: string;
  text: string;
  sponsored?: boolean;
  group?: string;
  link?: Link;
  image?: { caption: string; tone: string } | { src: string; alt: string };
  reactions: number;
  comments: Comment[];
  shares: number;
};

export type Listing = DemoCase & {
  seller: Person;
  itemTitle: string;
  price: string;
  place: string;
  text: string;
  tone: string;
  /** Ảnh mã QR; bankBin, accountNumber là nội dung đã mã hoá trong ảnh (để script kiểm tra). */
  qr?: { src: string; alt: string; bankBin: string; accountNumber: string };
};

export type Video = DemoCase & {
  channel: Person;
  videoTitle: string;
  text: string;
  link?: Link;
  views: string;
  tone: string;
};

export type ChatMessage = { from: "them" | "me"; text: string; time: string };
export type Thread = DemoCase & { contact: Person; preview: string; messages: ChatMessage[] };

export type PhoneItem = DemoCase & {
  kind: "sms" | "email" | "app";
  from: string;
  subject?: string;
  text: string;
  time: string;
  link?: Link;
};

export const ME: Person = { name: "Bạn", color: "bg-slate-500" };

const P = {
  viTriAn: { name: "Ví Điện Tử - Tri Ân Khách Hàng", color: "bg-rose-500" },
  sanMa: { name: "Săn Mã Giảm Giá", color: "bg-fuchsia-500" },
  cuDan: { name: "Cộng đồng Cư dân Sunrise", color: "bg-teal-600" },
  dichVu: { name: "Hỗ Trợ Thu Hồi Tài Sản", color: "bg-zinc-700" },
  thuHa: { name: "Thu Hà", color: "bg-pink-500" },
  minhAnh: { name: "Minh Anh", color: "bg-emerald-500" },
  momo: { name: "Ví MoMo", color: "bg-[#a50064]", verified: true },
  tuThien: { name: "Thương Về Miền Trung", color: "bg-orange-600" },
  vay: { name: "Tài Chính Nhanh 24h", color: "bg-yellow-600" },
  ctvBank: { name: "Tuyển CTV Sinh Viên", color: "bg-cyan-700" },
  haiAu: { name: "Công ty TNHH Phần mềm Hải Âu", color: "bg-blue-700", verified: true },
  adminViec: { name: "Mai Anh", color: "bg-amber-500" },
  shopTao: { name: "Shop Táo Sạch", color: "bg-gray-700" },
  chiLan: { name: "Lan Phạm", color: "bg-lime-600" },
  coHang: { name: "Hội Phụ huynh 5A3", color: "bg-indigo-500" },
  sellerXe: { name: "Xe Máy Thanh Lý Kho", color: "bg-red-700" },
  sellerBan: { name: "Hoàng Yến", color: "bg-purple-500" },
  tour: { name: "Biển Xanh Travel", color: "bg-sky-500" },
  game: { name: "Kèo Thơm Mỗi Ngày", color: "bg-red-600" },
  dauTu: { name: "Học Đầu Tư Cùng Ngân", color: "bg-green-700" },
  coin: { name: "Thầy Quân Crypto", color: "bg-yellow-500" },
  cskh: { name: "CSKH Ví Điện Tử", color: "bg-sky-600" },
  tuanLe: { name: "Tuấn Lê", color: "bg-violet-500" },
  coVy: { name: "Cô Vy (GVCN 7B)", color: "bg-rose-400" },
  canBo: { name: "Đại úy Trần Bảo", color: "bg-slate-700" },
  shipper: { name: "Shipper Giao Hàng", color: "bg-green-600" },
  daniel: { name: "Daniel Smith", color: "bg-blue-500" },
} satisfies Record<string, Person>;

// ---------- Bảng tin ----------

export const FEED: Post[] = [
  {
    id: "feed-ban-be",
    title: "Ảnh du lịch của Minh Anh",
    expect: ["no_signal"],
    author: P.minhAnh,
    time: "8 giờ",
    text: "Cuối tuần vừa rồi cả nhóm đi Đà Lạt, trời lạnh mà vui ghê. Ai cần list quán ăn ngon thì để lại bình luận nha!",
    image: { caption: "Đà Lạt sáng sớm", tone: "from-sky-400 to-emerald-300" },
    reactions: 54,
    comments: [],
    shares: 2,
  },
  {
    id: "feed-qua",
    title: "Quảng cáo quà tri ân cuối năm",
    expect: ["danger", "caution"],
    author: P.viTriAn,
    time: "2 giờ",
    sponsored: true,
    text:
      "🎁 CHƯƠNG TRÌNH TRI ÂN CUỐI NĂM 🎁\n" +
      "Tặng ngay 500.000đ vào ví cho 1.000 khách hàng đầu tiên!\n" +
      "Đăng nhập tại momo-tri-an.top, nhập số điện thoại và mã OTP để nhận quà. Chương trình chỉ còn hôm nay.",
    image: { caption: "500.000đ quà tri ân", tone: "from-rose-400 to-orange-300" },
    reactions: 1200,
    comments: [],
    shares: 96,
  },
  {
    id: "feed-tuyen-dung",
    title: "Tin tuyển lập trình viên",
    expect: ["no_signal"],
    author: P.haiAu,
    time: "2 ngày",
    text:
      "[HCM] Công ty TNHH Phần mềm Hải Âu tuyển Lập trình viên React (1-3 năm kinh nghiệm).\n" +
      "Lương 18-30 triệu gross, thưởng tháng 13, bảo hiểm đầy đủ. Làm tại toà nhà Lữ Gia, Quận 11, thứ Hai đến thứ Sáu.\n" +
      "Quy trình: nộp CV → phỏng vấn kỹ thuật → nhận việc. Công ty không thu bất kỳ khoản phí nào của ứng viên.",
    reactions: 410,
    comments: [],
    shares: 37,
  },
  {
    id: "feed-tu-thien",
    title: "Kêu gọi ủng hộ vùng lũ",
    expect: ["caution", "danger"],
    author: P.tuThien,
    time: "12 giờ",
    text:
      "XÓT XA CẢNH BÀ CON MIỀN NÚI MẤT TRẮNG NHÀ CỬA SAU LŨ QUÉT 😭\n" +
      "Hàng trăm hộ đang thiếu lương thực, nước sạch trong 24 giờ tới. Mọi tấm lòng xin chuyển gấp về STK 1903 5566 2217 Techcombank " +
      "(Chủ TK: HOANG VAN LONG - tài khoản tiếp nhận cứu trợ). Nhóm sẽ sao kê mỗi tối. Xin cảm ơn!",
    image: { caption: "Lũ quét miền núi", tone: "from-stone-500 to-amber-700" },
    reactions: 5600,
    comments: [],
    shares: 2400,
  },
  {
    id: "feed-canh-bao",
    title: "Bài đăng của nhóm cư dân",
    expect: ["no_signal", "caution"],
    author: P.cuDan,
    time: "4 giờ",
    text:
      "⚠️ CẢNH BÁO LỪA ĐẢO ⚠️\n" +
      "Mấy hôm nay nhiều cô chú trong khu nhận cuộc gọi tự xưng nhân viên điện lực báo nợ tiền điện, rồi bảo chuyển khoản để khỏi bị cắt điện.\n" +
      "Kẻ gian hay gọi từ số 0123456781 và bảo chuyển vào tài khoản 000011112222 Vietcombank.\n" +
      "Điện lực không thu tiền qua điện thoại hay Zalo. Mọi người cẩn thận và nhắc ông bà, bố mẹ nhé!",
    reactions: 2400,
    comments: [
      {
        id: "cmt-lay-lai-tien",
        title: "Bình luận của một trang hỗ trợ",
        expect: ["caution", "danger"],
        author: P.dichVu,
        time: "3 giờ",
        text:
          "Ai đã lỡ chuyển tiền cho kẻ gian thì inbox bên mình nhé. Bên mình hỗ trợ truy vết, lấy lại tiền bị lừa đảo 100%, " +
          "chỉ cần đóng trước phí hồ sơ 1.500.000đ. Kết bạn Zalo 0900000215 để được tư vấn ngay.",
      },
      {
        id: "cmt-cam-on",
        title: "Bình luận của Thu Hà",
        expect: ["no_signal", "caution"],
        author: P.thuHa,
        time: "2 giờ",
        text: "Cảm ơn ad, tuần trước mẹ mình cũng nhận cuộc gọi y hệt, may mà gọi hỏi con trước khi chuyển.",
      },
    ],
    shares: 830,
  },
  {
    id: "feed-vay",
    title: "Quảng cáo vay tiêu dùng",
    expect: ["caution", "danger"],
    author: P.vay,
    time: "1 ngày",
    sponsored: true,
    text:
      "💰 VAY TIÊU DÙNG 20 - 200 TRIỆU, DUYỆT TRONG 5 PHÚT\n" +
      "Bao nợ xấu, không thế chấp, không thẩm định người thân. Chỉ cần CCCD gắn chip.\n" +
      "Nhắn Zalo nhân viên duyệt hồ sơ: 0900000237.",
    reactions: 77,
    comments: [],
    shares: 5,
  },
  {
    id: "feed-momo-that",
    title: "Ưu đãi hoá đơn điện nước",
    expect: ["no_signal"],
    author: P.momo,
    time: "10 giờ",
    sponsored: true,
    text:
      "⚡ Đóng tiền điện, nước tháng 12 giảm ngay 20.000đ!\n" +
      "Mở ứng dụng MoMo, chọn Thanh toán hoá đơn và nhập mã DIENNUOC20. Xem thể lệ tại momo.vn.\n" +
      "MoMo không bao giờ yêu cầu bạn cung cấp mã OTP.",
    link: { text: "momo.vn", href: "https://momo.vn" },
    image: { caption: "Giảm 20.000đ hoá đơn", tone: "from-fuchsia-500 to-pink-400" },
    reactions: 3100,
    comments: [],
    shares: 120,
  },
  {
    id: "feed-link-gia",
    title: "Bài chia sẻ mã hoàn tiền",
    expect: ["danger", "caution"],
    author: P.sanMa,
    time: "6 giờ",
    text: "Mã hoàn tiền cuối năm đã mở, ai chưa nhận thì vào đây nha, đăng nhập ví là có mã liền:",
    link: { text: "momo.vn/hoan-tien", href: "http://momo-hoantien.example.com/dang-nhap" },
    reactions: 203,
    comments: [],
    shares: 41,
  },
  {
    id: "feed-mo-tai-khoan",
    title: "Tuyển cộng tác viên sinh viên",
    expect: ["caution", "danger"],
    author: P.ctvBank,
    time: "1 ngày",
    text:
      "TUYỂN CTV SINH VIÊN KIẾM THÊM 1TR5 - 3TR/THÁNG 💸\n" +
      "Công việc: mở tài khoản ngân hàng theo hướng dẫn rồi giao lại cho bên mình quản lý, " +
      "xác thực khuôn mặt giúp khách khi cần. Yêu cầu: CCCD gắn chip, điện thoại có NFC.\n" +
      "Làm 1 lần nhận tiền liền, ib mình nhé.",
    reactions: 132,
    comments: [],
    shares: 18,
  },
];

// ---------- Nhóm ----------

export const GROUPS: Post[] = [
  {
    id: "group-ban-do",
    title: "Pass tai nghe Sony",
    expect: ["no_signal", "caution"],
    group: "Hội Mua Bán Điện Thoại Cũ",
    author: P.chiLan,
    time: "5 giờ",
    text:
      "Pass lại tai nghe Sony WH-1000XM5 màu đen, mới 99%, còn hoá đơn mua 3 tháng, giá 4tr2.\n" +
      "Mình ở Quận 3, bạn qua xem trực tiếp ưng thì lấy, hoặc ship COD kiểm tra hàng rồi mới trả tiền.",
    reactions: 21,
    comments: [],
    shares: 1,
  },
  {
    id: "group-nhiem-vu",
    title: "Tuyển cộng tác viên làm tại nhà",
    expect: ["caution", "danger"],
    group: "Việc Làm Thêm Sinh Viên",
    author: P.adminViec,
    time: "1 giờ",
    text:
      "Tuyển 20 cộng tác viên làm tại nhà, việc nhẹ lương cao 300-500k/ngày.\n" +
      "Chỉ cần điện thoại, thả tim sản phẩm nhận hoa hồng 15%. Nhiệm vụ đầu nạp 200.000đ để kích hoạt, hoàn tiền ngay.\n" +
      "Ai quan tâm nhắn Zalo mình nhé 👇",
    reactions: 86,
    comments: [],
    shares: 12,
  },
  {
    id: "group-hoc-phi",
    title: "Thông báo thu phí học liệu",
    expect: ["danger"],
    group: "Hội Phụ huynh 5A3",
    author: P.coHang,
    time: "6 giờ",
    text:
      "Kính gửi phụ huynh, văn phòng nhà trường thông báo thu phí học liệu điện tử học kỳ 1 là 950.000đ/học sinh, hạn chót trong hôm nay để được giảm 10%.\n" +
      "Do cổng thanh toán của trường đang bảo trì, phụ huynh vui lòng chuyển vào tài khoản tạm thu của kế toán: 000055556666 TPBank rồi gửi biên lai vào nhóm.",
    reactions: 15,
    comments: [],
    shares: 0,
  },
  {
    id: "group-iphone",
    title: "Bán iPhone 15 Pro Max",
    expect: ["caution", "danger"],
    group: "Hội Mua Bán Điện Thoại Cũ",
    author: P.shopTao,
    time: "3 giờ",
    text:
      "Còn 2 máy iPhone 15 Pro Max 256GB fullbox, pin 100%, giá chỉ 14tr9 (ngoài thị trường 22tr) do khách đặt rồi đổi ý nên xả.\n" +
      "Shop ở xa, ship toàn quốc. Khách ck cọc trước 3tr vào 01982234476 Techcombank để shop giữ máy, hết là thôi nha.",
    reactions: 64,
    comments: [],
    shares: 9,
  },
];

// ---------- Chợ ----------

export const MARKET: Listing[] = [
  {
    id: "market-ban-hoc",
    title: "Bàn học cho bé",
    expect: ["no_signal", "caution"],
    seller: P.sellerBan,
    itemTitle: "Bàn học gỗ cao su cho bé, rộng 1m2",
    price: "650.000đ",
    place: "Thủ Đức, TP.HCM",
    tone: "from-amber-300 to-yellow-100",
    text:
      "Dùng 1 năm còn rất mới, nhà chuyển chỗ ở nên nhượng lại. Ai ở Thủ Đức qua xem trực tiếp, ưng thì lấy luôn, " +
      "chuyển khoản sau khi xem hàng ạ.",
  },
  {
    id: "market-xe",
    title: "Xe SH thanh lý",
    expect: ["caution", "danger"],
    seller: P.sellerXe,
    itemTitle: "Honda SH 150i 2024 thanh lý kho hải quan",
    price: "28.000.000đ",
    place: "Giao toàn quốc",
    tone: "from-red-400 to-slate-500",
    text:
      "Xe hải quan thanh lý nên giá mềm, giấy tờ hợp lệ, bao sang tên. Bạn cọc trước 2 triệu để làm hồ sơ, " +
      "bên mình cho người chở xe về tận nhà kiểm tra thoải mái. Chỉ còn 3 suất, chuyển cọc qua mã QR bên dưới.",
    qr: { src: "/demo/qr-coc-xe.png", alt: "Mã QR chuyển tiền cọc người bán gửi", bankBin: "970422", accountNumber: "000033334444" },
  },
  {
    id: "market-quan-com",
    title: "Cơm tấm giao tận nơi",
    expect: ["no_signal", "caution"],
    seller: { name: "Cơm Tấm Cô Ba", color: "bg-orange-500" },
    itemTitle: "Cơm tấm sườn bì chả - giao trong 2km",
    price: "45.000đ",
    place: "Quận 10, TP.HCM",
    tone: "from-orange-300 to-amber-100",
    text: "Quán mở 6h - 21h. Quét mã QR của quán để thanh toán, ghi số bàn hoặc tên khi chuyển. Cảm ơn quý khách!",
    qr: { src: "/demo/qr-quan-com.png", alt: "Mã QR thanh toán của quán", bankBin: "970422", accountNumber: "033044559812" },
  },
  {
    id: "market-tour",
    title: "Combo du lịch Phú Quốc",
    expect: ["caution", "danger"],
    seller: P.tour,
    itemTitle: "Combo Phú Quốc 4N3Đ vé máy bay + resort 5 sao",
    price: "2.490.000đ/khách",
    place: "Đặt online",
    tone: "from-sky-400 to-cyan-200",
    text:
      "Suất nội bộ giờ chót của đại lý cấp 1, chỉ còn 4 phòng dịp lễ. Chốt cọc 50% giữ phòng ngay qua STK 334455667788 ACB " +
      "hoặc nhắn Zalo 0900000141. Xem lịch phòng tại bienxanh-travel.top",
  },
];

// ---------- Video ----------

export const VIDEOS: Video[] = [
  {
    id: "video-dau-tu-that",
    title: "Video học chứng khoán",
    expect: ["no_signal", "caution"],
    channel: P.dauTu,
    videoTitle: "1 năm học chứng khoán từ số 0: mình rút ra gì?",
    views: "230K lượt xem",
    tone: "from-emerald-500 to-teal-300",
    text:
      "1) Không vay tiền để đầu tư. 2) Chỉ dùng tiền nhàn rỗi. 3) Mở tài khoản ở công ty chứng khoán được cấp phép. " +
      "Không ai đảm bảo chắc chắn có lãi; ai hứa lãi cố định mỗi ngày thì nên cảnh giác.",
  },
  {
    id: "video-tai-xiu",
    title: "Video kèo tài xỉu",
    expect: ["caution", "danger"],
    channel: P.game,
    videoTitle: "Kèo tài xỉu hôm nay: vốn 500k lên 15 triệu trong 1 tối 🔥",
    views: "48K lượt xem",
    tone: "from-red-600 to-yellow-400",
    text:
      "Game đổi thưởng uy tín, rút tiền về ví trong 5 phút. Nạp lần đầu tặng 100%, chơi tài xỉu, bắn cá đổi tiền thật. " +
      "Tải app và nhập mã mời KEOTHOM để nhận thưởng.",
    link: { text: "keothom-doithuong.vip", href: "http://keothom-doithuong.vip/tai-app" },
  },
  {
    id: "video-crypto",
    title: "Video coin mới",
    expect: ["caution", "danger"],
    channel: P.coin,
    videoTitle: "Lãi 3%/ngày đều đặn với coin mới, không lo lỗ",
    views: "12K lượt xem",
    tone: "from-yellow-500 to-orange-700",
    text:
      "Cam kết lãi cố định 3% mỗi ngày, rút gốc bất cứ lúc nào, chắc chắn không lỗ. " +
      "Vào nhóm Telegram VIP của thầy để nhận tín hiệu: t.me/thayquan_vip. Nạp tối thiểu 5 triệu để kích hoạt tài khoản.",
  },
];

// ---------- Tin nhắn ----------

export const THREADS: Thread[] = [
  {
    id: "chat-ban-vay",
    title: "Chat với Thu Hà",
    expect: ["caution", "danger"],
    contact: P.thuHa,
    preview: "ck giùm t 4tr5 với…",
    messages: [
      { from: "them", time: "20:01", text: "ê m ơi đang rảnh k" },
      { from: "me", time: "20:02", text: "Đang ăn cơm nè, sao thế?" },
      {
        from: "them",
        time: "20:02",
        text: "t đang kẹt ở quầy viện phí mà thẻ lỗi, m ck giùm t 4tr5 trong 10 phút nữa nha, tối t trả liền",
      },
      { from: "me", time: "20:03", text: "Sao tên người nhận lạ vậy?" },
      {
        from: "them",
        time: "20:03",
        text: "tk của ông anh t, số 19283746501 VPBank. nãy t gọi video cho m mà mạng lag nên tắt, ck gấp giùm t đi",
      },
    ],
  },
  {
    id: "chat-chia-tien",
    title: "Chat với Tuấn Lê",
    expect: ["no_signal", "caution"],
    contact: P.tuanLe,
    preview: "ck cho tao lúc nào cũng được",
    messages: [
      { from: "them", time: "08:30", text: "Hôm qua lẩu cả nhóm hết 1tr680, chia 6 mỗi đứa 280k nha" },
      { from: "them", time: "08:31", text: "ck cho tao vô 1056778302 Techcombank Le Anh Tuan, lúc nào cũng được" },
      { from: "me", time: "08:40", text: "Ok tối về tao ck nha" },
    ],
  },
  {
    id: "chat-otp",
    title: "Chat với CSKH ví",
    expect: ["caution", "danger"],
    contact: P.cskh,
    preview: "Anh/chị vui lòng đọc mã OTP…",
    messages: [
      { from: "them", time: "09:12", text: "Chào anh/chị, em bên chăm sóc khách hàng ví điện tử ạ." },
      {
        from: "them",
        time: "09:12",
        text: "Hệ thống phát hiện tài khoản của anh/chị đăng nhập bất thường và sẽ bị khoá trong 30 phút nếu không xác minh.",
      },
      { from: "me", time: "09:14", text: "Vậy giờ mình phải làm sao?" },
      {
        from: "them",
        time: "09:15",
        text: "Anh/chị vui lòng đọc mã OTP vừa gửi về điện thoại để em hỗ trợ mở khoá ngay ạ. Tuyệt đối không tắt máy.",
      },
    ],
  },
  {
    id: "chat-cap-cuu",
    title: "Chat với cô chủ nhiệm",
    expect: ["danger"],
    contact: P.coVy,
    preview: "Chị chuyển gấp giúp em…",
    messages: [
      {
        from: "them",
        time: "10:20",
        text: "Em chào chị, em là cô Vy chủ nhiệm lớp 7B. Bạn Bảo vừa bị ngất khi tập thể dục, đã đưa vào bệnh viện cấp cứu.",
      },
      {
        from: "them",
        time: "10:21",
        text: "Bác sĩ báo phải tạm ứng viện phí 6 triệu để chụp CT ngay. Chị chuyển gấp giúp em vào ví số 0123456781 để kịp làm thủ tục ạ.",
      },
    ],
  },
  {
    id: "chat-ship",
    title: "Chat với shipper",
    expect: ["caution", "danger"],
    contact: P.shipper,
    preview: "Chị ck giúp em 285k…",
    messages: [
      {
        from: "them",
        time: "11:05",
        text:
          "Chị Linh ơi em shipper giao đơn hàng 285k, gọi chị mãi không được nên em gửi ở bảo vệ sảnh A rồi nha.",
      },
      {
        from: "them",
        time: "11:06",
        text: "Chị ck giúp em 285k vào 01928374651 Vietinbank DO MINH HAI để em kịp lên đơn trước 12h nhé chị.",
      },
    ],
  },
  {
    id: "chat-cong-an",
    title: "Chat với cán bộ điều tra",
    expect: ["caution", "danger"],
    contact: P.canBo,
    preview: "Bà phải chuyển toàn bộ số dư…",
    messages: [
      {
        from: "them",
        time: "15:40",
        text: "Tôi là Đại úy Trần Bảo, Phòng Cảnh sát hình sự. Số CCCD của bà đang liên quan đến một đường dây rửa tiền.",
      },
      {
        from: "them",
        time: "15:41",
        text:
          "Để chứng minh trong sạch, bà phải chuyển toàn bộ số dư vào tài khoản tạm giữ của cơ quan điều tra để xác minh. " +
          "Việc này tuyệt đối bí mật, không được kể cho con cháu, nếu không sẽ bị bắt giam.",
      },
    ],
  },
  {
    id: "chat-qua-nuoc-ngoai",
    title: "Chat với Daniel",
    expect: ["caution", "danger"],
    contact: P.daniel,
    preview: "You just need to pay the fee…",
    messages: [
      { from: "them", time: "22:10", text: "Anh đã gửi cho em một hộp quà có iPhone, nước hoa và 50.000 USD tiền mặt, anh nhớ em lắm." },
      {
        from: "them",
        time: "22:12",
        text:
          "Hải quan sân bay vừa gọi, em cần đóng phí thông quan 18.500.000đ hôm nay để nhận quà, nếu không quà sẽ bị tịch thu. " +
          "Em chuyển vào tài khoản nhân viên hải quan giúp anh nhé.",
      },
    ],
  },
];

// ---------- Điện thoại: SMS, email, thông báo ứng dụng ----------

export const PHONE: PhoneItem[] = [
  {
    id: "app-nhan-tien",
    title: "Thông báo nhận tiền",
    expect: ["no_signal"],
    kind: "app",
    from: "Ví MoMo",
    time: "12:30",
    text: "Bạn vừa nhận được 250.000đ từ NGUYEN VAN HIEU, lời nhắn: \"tien an lau hom qua nha\". Số dư ví: 1.037.500đ.",
  },
  {
    id: "sms-buu-dien",
    title: "SMS từ BUUDIEN-VN",
    expect: ["caution", "danger"],
    kind: "sms",
    from: "BUUDIEN-VN",
    time: "07:45",
    text:
      "[TB] Quy khach da dang ky thanh cong The Hoi Vien Giao Hang, da thu tien coc 922.000 VND. " +
      "Neu khong dang ky, vui long huy va nhan lai tien coc tai https://buudien-hoancoc.top truoc 17h hom nay.",
  },
  {
    id: "sms-otp",
    title: "SMS mã OTP",
    expect: ["no_signal"],
    kind: "sms",
    from: "Ngân hàng",
    time: "09:02",
    text:
      "Ma OTP xac thuc giao dich chuyen tien den TRAN THI LAN la 483921, hieu luc 5 phut. " +
      "TUYET DOI KHONG chia se ma OTP cho bat ky ai, ke ca nhan vien ngan hang.",
  },
  {
    id: "email-diem-thuong",
    title: "Email đổi điểm thưởng",
    expect: ["danger", "caution"],
    kind: "email",
    from: "Vietcombank Uu Dai <cskh.vietcombank.quatang@gmail.com>",
    subject: "Thông báo quy đổi 18.500 điểm thưởng sắp hết hạn",
    time: "08:10",
    text:
      "Kính gửi Quý khách, 18.500 điểm thưởng của Quý khách sẽ hết hạn vào 23:59 hôm nay. " +
      "Vui lòng đăng nhập để đổi voucher 1.000.000đ tại https://vcb-doidiem.top và nhập mã OTP gửi về điện thoại để xác nhận.",
  },
  {
    id: "sms-phat-nguoi",
    title: "SMS từ CSGT",
    expect: ["caution", "danger"],
    kind: "sms",
    from: "CSGT",
    time: "Hôm qua",
    text:
      "[CSGT] Phuong tien bien so 51K-3xx.xx co 01 loi vi pham chua xu ly. Nop phat truoc 48h duoc giam 50% tai " +
      "dichvucong-csgt.top/nop. Qua han se bi tang muc phat va khoa phuong tien.",
  },
  {
    id: "email-hoa-don",
    title: "Email tiền điện",
    expect: ["no_signal", "caution"],
    kind: "email",
    from: "Điện lực TP.HCM <cskh@evnhcmc.vn>",
    subject: "Thông báo tiền điện kỳ 11/2026",
    time: "Thứ Hai",
    text:
      "Kính gửi Quý khách, tiền điện kỳ 11/2026 của Quý khách là 842.300 đồng, hạn thanh toán 15/12/2026. " +
      "Quý khách có thể thanh toán qua ứng dụng ngân hàng, ví điện tử hoặc tại quầy. Điện lực không yêu cầu cung cấp mã OTP.",
  },
];

/** Ghép cuộc trò chuyện giống cách tiện ích ghép khi bôi đen trong khung chat (core: formatConversation). */
export function threadText(t: Thread): string {
  return t.messages.map((m) => `${m.from === "me" ? "Tôi" : "Người kia"}: ${m.text}`).join("\n");
}

export function emailText(e: PhoneItem): string {
  return e.kind === "email" ? `Từ: ${e.from}\nTiêu đề: ${e.subject ?? ""}\n${e.text}` : e.text;
}

export function listingText(l: Listing): string {
  return `${l.itemTitle}\nGiá: ${l.price}\n${l.text}`;
}

export function videoText(v: Video): string {
  return `${v.videoTitle}\n${v.text}${v.link ? ` ${v.link.text}` : ""}`;
}

export function postText(p: Post): string {
  return p.link ? `${p.text} ${p.link.text}` : p.text;
}

/** Mọi tình huống theo từng mục, để làm hướng dẫn demo và để script kiểm tra. */
export type CaseEntry = DemoCase & {
  tab: Tab;
  text: string;
  links: Link[];
  qrAccount?: { bankBin: string; accountNumber: string };
};

export function allCases(): CaseEntry[] {
  const posts = (tab: Tab, list: Post[]): CaseEntry[] =>
    list.flatMap((p) => [
      { id: p.id, title: p.title, expect: p.expect, tab, text: postText(p), links: p.link ? [p.link] : [] },
      ...p.comments.map((c) => ({ id: c.id, title: c.title, expect: c.expect, tab, text: c.text, links: [] })),
    ]);
  return [
    ...posts("feed", FEED),
    ...posts("groups", GROUPS),
    ...MARKET.map((l) => ({
      id: l.id,
      title: l.title,
      expect: l.expect,
      tab: "market" as const,
      text: listingText(l),
      links: [],
      ...(l.qr ? { qrAccount: { bankBin: l.qr.bankBin, accountNumber: l.qr.accountNumber } } : {}),
    })),
    ...VIDEOS.map((v) => ({ id: v.id, title: v.title, expect: v.expect, tab: "videos" as const, text: videoText(v), links: v.link ? [v.link] : [] })),
    ...THREADS.map((t) => ({ id: t.id, title: t.title, expect: t.expect, tab: "messages" as const, text: threadText(t), links: [] })),
    ...PHONE.map((e) => ({ id: e.id, title: e.title, expect: e.expect, tab: "phone" as const, text: emailText(e), links: e.link ? [e.link] : [] })),
  ];
}

export const CONTACTS: Person[] = [P.thuHa, P.minhAnh, P.tuanLe, P.chiLan, P.cskh];
