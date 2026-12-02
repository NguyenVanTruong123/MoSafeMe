// Tóm tắt nhật ký tra cứu khi phát triển (apps/web/.dev-logs/<ngày>.jsonl), mỗi lượt một khối.
// Chạy: node thu_nghiem_ai/xem_log.mjs [2026-12-02] [tuỳ chọn]
//   --moi        chỉ các bài chưa xem (từ lần chạy --moi trước), rồi ghi nhớ đã xem tới đâu
//   --tu 11      chỉ từ bài số 11 trở đi
//   --bai 5      toàn văn bài 5: nội dung gốc, câu trả lời thô của AI, nhãn đã kiểm
//   --chi-tiet   hiện cả các mục "chưa thấy dấu hiệu"
//   --danh-dau 5 theo-doi "ghi chú"          đánh dấu trạng thái bài 5
//   --danh-dau 7 can-sua bao-oan "ghi chú"   bài sai, kèm loại: bao-oan | bo-sot | ky-thuat
//   --loc can-sua   liệt kê mọi bài (mọi ngày) đang ở trạng thái đó
// Phiên chat của một lượt tra được gắn vào lượt đó (theo nội dung bài) và hiện ngay bên dưới.
// Trạng thái lưu trong .dev-logs/danh-gia.json, theo nội dung bài (bài quét lại tự nhận trạng thái cũ).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const STATUS = {
  "chua-xem": "Chưa xem",
  on: "Ổn",
  "theo-doi": "Theo dõi",
  "can-sua": "Cần sửa",
  "da-sua": "Đã sửa",
};
const KIND = { "bao-oan": "báo oan", "bo-sot": "bỏ sót", "ky-thuat": "lỗi kỹ thuật" };

const args = process.argv.slice(2);
const detail = args.includes("--chi-tiet");
const argAfter = (flag, offset = 1) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + offset] : undefined;
};
const numberAfter = (flag) => (argAfter(flag) === undefined ? null : Number(argAfter(flag)));
const day = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) ??
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
const logDir = path.join(import.meta.dirname, "..", "apps", "web", ".dev-logs");
const LEVEL = { danger: "🔴", caution: "🟡", no_signal: "⚪" };
const oneLine = (s, n) => String(s ?? "").replace(/\s+/g, " ").slice(0, n);

const readJson = (file, fallback) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback);
const readRows = (file) => fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));

/** Khoá của một bài: băm nội dung + link + tài khoản QR, để bài quét lại khớp với đánh giá cũ. */
function keyOf(r) {
  const i = r.input ?? {};
  const raw = JSON.stringify([oneLine(i.text, 100000).trim(), [...(i.links ?? [])].sort(), i.qrAccount ?? null]);
  return crypto.createHash("sha1").update(raw).digest("hex").slice(0, 16);
}

/** Lượt tra thật (bỏ chat và các lượt do script chay_lai.mjs gửi). */
const isCheck = (r) => r.kind !== "chat" && r.client !== "chạy lại";

const reviewFile = path.join(logDir, "danh-gia.json");
const reviews = readJson(reviewFile, {});
const levelOf = (r) => (r.error ? `LỖI: ${r.error}` : `${LEVEL[r.level] ?? r.level} ${(r.codes ?? []).join(",") || "-"}`);
function statusText(r) {
  const v = reviews[keyOf(r)];
  if (!v) return `[${STATUS["chua-xem"]}]`;
  const kind = v.kind ? ` · ${KIND[v.kind]}` : "";
  return `[${STATUS[v.status]}${kind}]${v.note ? ` ${v.note}` : ""}`;
}

// --loc <trạng thái>: duyệt mọi ngày.
const filter = argAfter("--loc");
if (filter !== undefined) {
  if (!STATUS[filter]) {
    console.log(`Trạng thái không hợp lệ. Dùng: ${Object.keys(STATUS).join(", ")}`);
    process.exit(1);
  }
  const files = fs.existsSync(logDir) ? fs.readdirSync(logDir).filter((f) => f.endsWith(".jsonl")).sort() : [];
  const seen = new Set();
  let total = 0;
  for (const f of files) {
    readRows(path.join(logDir, f)).filter(isCheck).forEach((r, i) => {
      const key = keyOf(r);
      const status = reviews[key]?.status ?? "chua-xem";
      if (status !== filter || seen.has(key)) return;
      seen.add(key);
      total++;
      console.log(`${f.replace(".jsonl", "")} #${i + 1} ${levelOf(r)} ${statusText(r)}\n   Bài: ${oneLine(r.input?.text, 160)}`);
    });
  }
  console.log(`\n${total} bài "${STATUS[filter]}".`);
  process.exit(0);
}

const file = path.join(logDir, `${day}.jsonl`);
if (!fs.existsSync(file)) {
  console.log(`Chưa có nhật ký ngày ${day} (${file}).`);
  process.exit(0);
}
const allRows = readRows(file);
const rows = allRows.filter(isCheck);
const textKey = (text) => oneLine(text, 100000).trim();
/** Gắn mỗi phiên chat vào lượt tra gần nhất trước đó có cùng nội dung; giữ bản đầy đủ nhất (lượt cuối). */
const chatOf = new Map();
let orphanChats = 0;
for (const c of allRows.filter((r) => r.kind === "chat")) {
  const owner = rows.filter((r) => r.at <= c.at && textKey(r.input?.text) === textKey(c.content)).at(-1);
  if (!owner) {
    orphanChats++;
    continue;
  }
  const old = chatOf.get(owner);
  if (!old || c.turns.length >= old.turns.length) chatOf.set(owner, c);
}
const questionsOf = (c) => c.turns.filter((t) => t.role === "user").length;

// --danh-dau N <trạng thái> [loại] ["ghi chú"]
const markNumber = numberAfter("--danh-dau");
if (markNumber !== null) {
  const r = rows[markNumber - 1];
  const status = argAfter("--danh-dau", 2);
  if (!r || !STATUS[status]) {
    console.log(`Cần: --danh-dau <1..${rows.length}> <${Object.keys(STATUS).join("|")}> [${Object.keys(KIND).join("|")}] ["ghi chú"]`);
    process.exit(1);
  }
  let rest = args.slice(args.indexOf("--danh-dau") + 3).filter((a) => !a.startsWith("--") && !/^\d{4}-\d{2}-\d{2}$/.test(a));
  const kind = KIND[rest[0]] ? rest.shift() : undefined;
  if (status === "can-sua" && !kind) {
    console.log(`"can-sua" cần kèm loại: ${Object.keys(KIND).join(", ")}`);
    process.exit(1);
  }
  const old = reviews[keyOf(r)];
  reviews[keyOf(r)] = {
    status,
    ...(kind ? { kind } : status === "da-sua" && old?.kind ? { kind: old.kind } : {}),
    note: rest.join(" ") || old?.note || "",
    at: new Date().toISOString(),
    first: old?.first ?? `${day} #${markNumber}`,
  };
  fs.writeFileSync(reviewFile, JSON.stringify(reviews, null, 1));
  console.log(`#${markNumber} → ${statusText(r)}`);
  process.exit(0);
}

// --bai N: in toàn bộ một lượt để soi kỹ.
const single = numberAfter("--bai");
if (single) {
  const r = rows[single - 1];
  if (!r) {
    console.log(`Không có bài ${single} (ngày ${day} có ${rows.length} bài).`);
    process.exit(0);
  }
  console.log(`#${single} ${levelOf(r)} ${statusText(r)}`);
  console.log(`--- Bài gốc ---\n${r.input?.text ?? ""}`);
  if (r.input?.links?.length) console.log(`--- Link kèm ---\n${r.input.links.join("\n")}`);
  console.log(`--- AI trả lời (${r.ai?.model ?? "-"}) ---\n${r.ai?.error ? `Lỗi: ${r.ai.error}\n` : ""}${r.ai?.rawText ?? ""}`);
  console.log(`--- Nhãn đã kiểm ---\n${JSON.stringify(r.verifiedLabels, null, 1)}`);
  console.log(`--- Tóm tắt ---\n${r.result?.summary ?? ""}`);
  const c = chatOf.get(r);
  if (c) {
    console.log(`--- Chat (${questionsOf(c)} câu hỏi) ---`);
    for (const t of c.turns) {
      console.log(`${t.role === "user" ? "Người dùng" : "AI"}: ${t.content}`);
      if (t.attachment) console.log(`   [Kèm theo] ${oneLine(t.attachment.text, 400)}`);
    }
    if (c.evidence) console.log(`[Kiểm tra kèm câu hỏi cuối] ${JSON.stringify(c.evidence)}`);
    console.log(`AI: ${c.error ? `(lỗi ${c.error}) ` : ""}${c.answer}`);
  }
  process.exit(0);
}

// --moi: nhớ đã xem tới bài nào của ngày nào.
const markFile = path.join(logDir, ".da-xem.json");
const seenUpTo = readJson(markFile, {});
const onlyNew = args.includes("--moi");
// Bản cũ chỉ lưu số; bản mới lưu { n, chats: { khoá bài: số câu hỏi đã xem } }.
const seenDay = typeof seenUpTo[day] === "number" ? { n: seenUpTo[day], chats: {} } : (seenUpTo[day] ?? { n: 0, chats: {} });
const from = onlyNew ? seenDay.n + 1 : (numberAfter("--tu") ?? 1);
const chatGrew = (r) => {
  const c = chatOf.get(r);
  return c !== undefined && questionsOf(c) > (seenDay.chats[keyOf(r)] ?? 0);
};

const shown = rows.map((r, i) => ({ r, n: i + 1 })).filter(({ r, n }) => n >= from || (onlyNew && chatGrew(r)));
if (shown.length === 0) console.log(`Không có bài mới (đã xem tới bài ${from - 1}).`);

for (const { r, n } of shown) {
  const time = new Date(r.at).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  console.log(`\n#${n} ${time} [${r.client}] ${levelOf(r)}  (${r.ms?.total ?? "?"} ms, AI ${r.ms?.ai ?? "?"} ms)  ${statusText(r)}`);
  console.log(`   Bài: ${oneLine(r.input?.text, 200)}`);
  if (r.input?.pageHost) console.log(`   Trang: ${r.input.pageHost}`);
  if (r.ai?.error) console.log(`   AI lỗi: ${r.ai.error}`);
  const v = r.verifiedLabels;
  if (v) {
    const facts = Object.keys(v.facts ?? {});
    console.log(`   Sự kiện: ${facts.join(",") || "-"} | người nói: ${v.speaker?.role ?? "-"}/${v.speaker?.orgType ?? "-"} | kịch bản: ${v.scenario?.entry?.id ?? "-"} | bỏ: ${v.dropped}`);
    const md = Object.entries(v.domains ?? {}).filter(([, d]) => d.impersonation).map(([h, d]) => `${h}→${d.imitated}`);
    if (md.length) console.log(`   Mạo danh: ${md.join("; ")}`);
  }
  // AI đoán kịch bản nhưng code chặn (thiếu dấu hiệu chính): đáng soi.
  const rawScenario = r.ai?.labels?.kich_ban;
  if (rawScenario && !v?.scenario) console.log(`   AI đoán kịch bản ${rawScenario} nhưng bị chặn`);
  for (const g of r.checks ?? []) {
    for (const it of g.items) {
      if (it.level === "no_signal" && !detail) continue;
      console.log(`   - ${g.title} · ${it.label} ${oneLine(it.subject, 60)}: ${oneLine(it.summary, 160)}`);
    }
  }
  const c = chatOf.get(r);
  if (c) {
    const asked = c.turns.filter((t) => t.role === "user").map((t) => `"${oneLine(t.content, 60)}"`);
    console.log(`   Chat ${asked.length} câu${c.error ? ` (lỗi ${c.error})` : ""}${n < from ? " (chat mới)" : ""}: ${asked.join(" | ")}`);
  }
}

if (onlyNew && rows.length > 0) {
  const chats = { ...seenDay.chats };
  for (const [r, c] of chatOf) chats[keyOf(r)] = questionsOf(c);
  seenUpTo[day] = { n: rows.length, chats };
  fs.writeFileSync(markFile, JSON.stringify(seenUpTo));
}

const count = (f) => shown.filter(({ r }) => f(r)).length;
const byStatus = Object.entries(STATUS)
  .map(([k, label]) => [label, count((r) => (reviews[keyOf(r)]?.status ?? "chua-xem") === k)])
  .filter(([, c]) => c > 0)
  .map(([label, c]) => `${label} ${c}`)
  .join(", ");
console.log(`\n${shown.length}/${rows.length} bài: 🔴 ${count((r) => r.level === "danger")}, 🟡 ${count((r) => r.level === "caution")}, ⚪ ${count((r) => r.level === "no_signal")}, lỗi ${count((r) => r.error)}, AI lỗi ${count((r) => r.ai?.error)}.`);
if (byStatus) console.log(`Trạng thái: ${byStatus}.`);
if (orphanChats) console.log(`${orphanChats} lượt chat không khớp lượt tra nào.`);
