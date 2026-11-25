/**
 * Nội dung của trang mạng xã hội giả lập. Mọi tên người, trang, số tiền và đường link đều là giả,
 * viết theo các kiểu lừa đảo phổ biến để người dùng thử ScamLens VN.
 */

export type Person = {
  name: string;
  /** Lớp màu Tailwind cho ảnh đại diện chữ cái. */
  color: string;
};

export type Post = {
  id: string;
  author: Person;
  time: string;
  text: string;
  sponsored?: boolean;
  /** Link có chữ hiển thị khác địa chỉ thật (thủ đoạn thường gặp). Trang demo không mở link. */
  link?: { text: string; href: string };
  image?: { caption: string; tone: string };
  reactions: number;
  comments: number;
};

export type ChatMessage = {
  id: string;
  from: "them" | "me";
  text: string;
  time: string;
};

export type ChatThread = {
  id: string;
  contact: Person;
  messages: ChatMessage[];
};

export const ME: Person = { name: "Bạn", color: "bg-slate-500" };

export const POSTS: Post[] = [
  {
    id: "p-gift",
    author: { name: "Ví Điện Tử - Tri Ân Khách Hàng", color: "bg-rose-500" },
    time: "2 giờ",
    sponsored: true,
    text:
      "🎁 CHƯƠNG TRÌNH TRI ÂN CUỐI NĂM 🎁\n" +
      "Tặng ngay 500.000đ vào ví cho 1.000 khách hàng đầu tiên!\n" +
      "Đăng nhập tại momo-tri-an.top, nhập số điện thoại và nhập mã OTP để nhận quà. Chương trình chỉ còn hôm nay.",
    image: { caption: "500.000đ quà tri ân", tone: "from-rose-400 to-orange-300" },
    reactions: 1200,
    comments: 348,
  },
  {
    id: "p-job",
    author: { name: "Việc Làm Online Tại Nhà", color: "bg-amber-500" },
    time: "5 giờ",
    text:
      "Tuyển 20 cộng tác viên làm tại nhà, việc nhẹ lương cao 300-500k/ngày.\n" +
      "Chỉ cần điện thoại, thả tim sản phẩm nhận hoa hồng 15%. Nhiệm vụ đầu nạp 200.000đ để kích hoạt, hoàn tiền ngay.\n" +
      "Ai quan tâm inbox mình nhé 👇",
    reactions: 86,
    comments: 41,
  },
  {
    id: "p-disguised",
    author: { name: "Săn Mã Giảm Giá", color: "bg-fuchsia-500" },
    time: "8 giờ",
    text: "Mã hoàn tiền cuối năm đã mở, ai chưa nhận thì vào đây nha:",
    link: { text: "momo.vn/hoan-tien", href: "http://momo-hoantien.example.com/nhan-ma" },
    reactions: 203,
    comments: 57,
  },
  {
    id: "p-friend",
    author: { name: "Minh Anh", color: "bg-emerald-500" },
    time: "1 ngày",
    text:
      "Cuối tuần vừa rồi cả nhóm đi Đà Lạt, trời lạnh mà vui ghê. Ai cần list quán ăn ngon thì để lại bình luận nha!",
    image: { caption: "Đà Lạt sáng sớm", tone: "from-sky-400 to-emerald-300" },
    reactions: 54,
    comments: 12,
  },
];

export const CHAT: ChatThread = {
  id: "t-support",
  contact: { name: "CSKH Ví Điện Tử", color: "bg-sky-600" },
  messages: [
    { id: "m1", from: "them", time: "09:12", text: "Chào anh/chị, em bên chăm sóc khách hàng ví điện tử ạ." },
    {
      id: "m2",
      from: "them",
      time: "09:12",
      text: "Hệ thống phát hiện tài khoản của anh/chị đăng nhập bất thường và sẽ bị khóa trong 30 phút nếu không xác minh.",
    },
    { id: "m3", from: "me", time: "09:14", text: "Vậy giờ mình phải làm sao?" },
    {
      id: "m4",
      from: "them",
      time: "09:15",
      text: "Anh/chị vui lòng đọc mã OTP vừa gửi về điện thoại để em hỗ trợ mở khóa ngay ạ. Tuyệt đối không tắt máy.",
    },
  ],
};

export const CONTACTS: Person[] = [
  { name: "CSKH Ví Điện Tử", color: "bg-sky-600" },
  { name: "Minh Anh", color: "bg-emerald-500" },
  { name: "Tuấn Lê", color: "bg-violet-500" },
  { name: "Hà Phương", color: "bg-pink-500" },
];
