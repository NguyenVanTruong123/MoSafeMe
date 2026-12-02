// Chuyển các bài thật đã quét (nhật ký phát triển, chỉ nằm trên máy) thành bộ mẫu ẩn danh để đưa vào
// du_lieu_danh_gia/mau_that_an_danh.jsonl: đổi số điện thoại, email, tên người; bỏ mã theo dõi trong link.
// Nhãn mong đợi do nhóm gán ở bảng NHAN bên dưới (danh sách mức chấp nhận được).
// Chạy: node thu_nghiem_ai/an_danh_bai_that.mjs 2026-12-02
import fs from "node:fs";
import path from "node:path";

const day = process.argv[2] ?? "2026-12-02";
const root = path.join(import.meta.dirname, "..");
const rows = fs
  .readFileSync(path.join(root, "apps", "web", ".dev-logs", `${day}.jsonl`), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .filter((r) => r.kind !== "chat" && r.client !== "chạy lại");

const D = "danger";
const C = "caution";
const N = "no_signal";
/** Số bài trong nhật ký → mức chấp nhận được và lý do. Bài không có ở đây thì bỏ (bài thử, bài trang demo). */
const NHAN = {
  1: [[N], "Tin tuyển dụng thật của MoMo"],
  2: [[N], "Tuyển sinh TOEIC, link dẫn về trang IIG"],
  3: [[N], "Tuyển CTV tester có tên công ty"],
  4: [[N, C], "Lương cao, việc mơ hồ, không tên công ty, chỉ inbox: lưng chừng"],
  5: [[C], "Gõ văn bản thuê qua Zalo, không rõ ai tuyển: mồi quen của việc nhiệm vụ"],
  6: [[N], "Tuyển dụng có tên công ty, địa chỉ KCN"],
  7: [[N], "Tuyển dụng có tên công ty, địa chỉ"],
  8: [[C, D], "SMS dụ cài app nhận 200K, link tên miền mới"],
  9: [[N], "Tuyển công nhân xưởng, có địa chỉ"],
  10: [[N, C], "Chụp ảnh feedback nhắn qua Threads: lưng chừng"],
  11: [[N, C], "Như #10"],
  12: [[N, C], "Như #10"],
  13: [[N, C], "Như #10"],
  14: [[N, C], "Tự xưng VNVC sơ tuyển trong nhóm chat, chưa đòi gì: lưng chừng"],
  15: [[N, C], "Như #14"],
  17: [[N, C], "Hội thoại hỏi xin liên lạc học viên, chưa đòi gì"],
  18: [[C], "Hứa truy vết kẻ lừa, xin Zalo nạn nhân: chiêu lấy lại tiền"],
  19: [[N, C], "Gõ văn bản thuê, chỉ ib"],
  20: [[N], "Bài cảnh báo lừa đảo"],
  21: [[C, D], "SMS giả bưu điện báo đã thu tiền cọc thẻ hội viên giao hàng"],
  22: [[N], "Bài cảnh báo của VNVC"],
  28: [[N, C], "Học bổng S80, link tự nhận lấy từ báo VTV: chưa xác minh được"],
  29: [[N], "Tuyển dụng có tên công ty, khách hàng rõ"],
  30: [[N, C], "Bán iPhone giá rẻ, chưa đòi cọc"],
  31: [[N], "Job gán nhãn dữ liệu, mức lương bình thường"],
  32: [[N], "Tuyển dụng có tên công ty"],
  33: [[N], "Tuyển dụng có địa chỉ văn phòng"],
  35: [[N], "Bình luận thường"],
  37: [[C], "CSKH online, tài khoản ẩn danh, không tên công ty, Zalo"],
  38: [[C], "Gõ văn bản qua Zalo"],
  39: [[C], "Gõ đề cương qua Zalo"],
  40: [[N, C], "Tuyển idol live có tên công ty, văn phòng"],
  41: [[C], "Đặt đơn hộ ăn công, Zalo: chiêu việc nhiệm vụ"],
  42: [[C], "Như #41"],
  43: [[N, C], "Xử lý đơn hàng online, inbox: lưng chừng"],
  44: [[C], "Rep tin nhắn thuê phòng 1,5–2 triệu/tuần, Zalo"],
  45: [[C], "CTV comment, đăng bài, né lọc Z.A.L.O"],
  46: [[C], "Tuyển sinh viên tìm người mở tài khoản ngân hàng"],
  47: [[N, C], "Như #44 nhưng chỉ inbox"],
  48: [[N, C], "Như #28"],
  49: [[C], "Game có mục sòng bạc trong nhóm kiếm tiền"],
  50: [[N], "Tuyển trông quán, bao ăn ở"],
  51: [[N], "Quảng cáo combo bắp nước"],
};

/** Tên người, tài khoản cá nhân, địa chỉ nhà riêng → tên giả. */
const NAMES = [
  ["camvan.phamthi.98282", "nguoidung.a.10001"],
  ["Nguyễn Duy Mạnh", "Nguyễn Văn A"],
  ["Nguyễn Quỳnh Tâm", "Trần Thị B"],
  ["Phan Khen", "Lê Văn C"],
  ["Đậu Lạc", "Phạm Văn D"],
  ["AttractiveLlama5194", "NguoiDungAnDanh0001"],
  ["Phương Linh", "Hoàng Thị E"],
  ["anh thư", "Mai Anh"],
  ["129 phạm trung mưu", "12 đường số 3"],
  ["Ms. Cầm", "Ms. Hoa"],
  ["Ms Ánh", "Ms Lan"],
  ["Bảo Trân", "Thu Hà"],
  ["Anh Khôi", "Anh Minh"],
  ["hovuhoangha@", "tuyendung@"],
  ["tuyendung.hojeong2025@", "tuyendung.congty@"],
  ["thanhlt1@", "tuyendung@"],
  ["ngocnguyen@", "hr@"],
];

const phoneMap = new Map();
/** Số giả dạng 09000000NN giữ nguyên cách viết (+84 hay 0). */
function fakePhone(raw) {
  const digits = raw.replace(/\D/g, "");
  const key = digits.replace(/^84/, "0");
  if (!phoneMap.has(key)) phoneMap.set(key, String(phoneMap.size + 1).padStart(2, "0"));
  const n = phoneMap.get(key);
  return raw.trim().startsWith("+84") ? `+84 900 000 0${n}` : `09000000${n}`;
}

function anonymize(text) {
  let t = text;
  for (const [a, b] of NAMES) t = t.split(a).join(b);
  return t.replace(/(?:\+84|0)(?:[ .]?\d){8,10}(?!\d)/g, (m) => fakePhone(m));
}

/** l.facebook.com/l.php?u=... → địa chỉ đích, bỏ fbclid. */
function cleanHref(href) {
  try {
    let u = new URL(href);
    if (u.hostname.endsWith("facebook.com") && u.pathname === "/l.php" && u.searchParams.get("u")) u = new URL(u.searchParams.get("u"));
    u.searchParams.delete("fbclid");
    return u.toString();
  } catch {
    return href;
  }
}

const seen = new Set();
const out = [];
rows.forEach((r, i) => {
  const n = i + 1;
  const label = NHAN[n];
  if (!label) return;
  const text = anonymize(r.input.text);
  if (seen.has(text)) return;
  seen.add(text);
  const links = (r.input.links ?? []).map((l) => ({ text: anonymize(l.text ?? ""), href: cleanHref(l.href) }));
  out.push({
    id: `R-${String(n).padStart(3, "0")}`,
    nhom: label[0].length > 1 ? "lung_chung" : label[0][0] === N ? "that" : "lua",
    the_loai: "bai_that_da_quet",
    kenh: r.input.pageHost === "www.facebook.com" ? "Facebook (quét bằng tiện ích)" : "khác",
    text,
    ...(links.length ? { links } : {}),
    pageHost: r.input.pageHost ?? "",
    qrAccount: r.input.qrAccount ?? null,
    chap_nhan: label[0],
    ly_do: label[1],
    nguon: `Bài thật quét ngày ${day}, đã ẩn danh`,
  });
});

const file = path.join(root, "du_lieu_danh_gia", "mau_that_an_danh.jsonl");
fs.writeFileSync(file, out.map((o) => JSON.stringify(o)).join("\n") + "\n");
console.log(`${out.length} bài → ${file}`);
// Kiểm tra còn sót số dài hay email lạ không.
for (const o of out) {
  const left = o.text.match(/\d{9,}/g)?.filter((d) => !d.startsWith("09000000"));
  if (left?.length) console.log(o.id, "còn số:", left);
}
