// Chạy lại các bài đã quét (nhật ký phát triển) qua máy chủ trên máy, so kết quả mới với lần quét gốc.
// Dùng sau mỗi lần sửa luật để biết bài nào đổi mức. Cần `npm run dev` đang chạy ở cổng 3000.
// Chạy: node thu_nghiem_ai/chay_lai.mjs [--loc can-sua|theo-doi|on] [--lan 2]
//   --loc   chỉ chạy bài có trạng thái đó (mặc định: mọi bài đã đánh dấu, trừ bài thử của Claude)
//   --lan N chạy mỗi bài N lần để xem kết quả có ổn định không (mặc định 1)
//   --so "18,20,22"  chỉ chạy các bài số đó (số thứ tự trong nhật ký)
// Kết quả lưu ở apps/web/.dev-logs/chay-lai-<giờ>.json.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const API = "http://localhost:3000/api/analyze";
const PARALLEL = 4;
const LEVEL = { danger: "🔴", caution: "🟡", no_signal: "⚪" };

const args = process.argv.slice(2);
const argAfter = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const onlyStatus = argAfter("--loc");
const times = Number(argAfter("--lan") ?? 1);
const onlyNumbers = argAfter("--so")?.split(",").map((n) => `#${n.trim()}`);

const logDir = path.join(import.meta.dirname, "..", "apps", "web", ".dev-logs");
const oneLine = (s, n) => String(s ?? "").replace(/\s+/g, " ").slice(0, n);
/** Phải giống keyOf trong xem_log.mjs. */
function keyOf(r) {
  const i = r.input ?? {};
  const raw = JSON.stringify([oneLine(i.text, 100000).trim(), [...(i.links ?? [])].sort(), i.qrAccount ?? null]);
  return crypto.createHash("sha1").update(raw).digest("hex").slice(0, 16);
}

const reviews = JSON.parse(fs.readFileSync(path.join(logDir, "danh-gia.json"), "utf8"));
const posts = new Map();
for (const f of fs.readdirSync(logDir).filter((f) => f.endsWith(".jsonl")).sort()) {
  const rows = fs.readFileSync(path.join(logDir, f), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  rows
    .filter((r) => r.kind !== "chat" && r.client !== "chạy lại")
    .forEach((r, i) => {
      const key = keyOf(r);
      const review = reviews[key];
      if (!review || posts.has(key)) return;
      if (/Claude/.test(review.note ?? "")) return;
      if (onlyStatus && review.status !== onlyStatus) return;
      if (onlyNumbers && !onlyNumbers.includes(`#${i + 1}`)) return;
      posts.set(key, { id: `${f.slice(0, 10)} #${i + 1}`, row: r, review });
    });
}

const codesOf = (checks) => [...new Set((checks ?? []).flatMap((g) => g.items.flatMap((it) => it.hits.map((h) => h.code))))].sort();

/** Gửi lại đúng đầu vào cũ; trả về mức và mã luật mới. */
async function rerun(input) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-mosafeme-rerun": "1" },
    body: JSON.stringify(input),
  });
  if (!res.ok) return { error: `HTTP ${res.status}` };
  for (const line of (await res.text()).split("\n").filter(Boolean)) {
    const event = JSON.parse(line);
    if (event.type === "result") return { level: event.response.result.level, codes: codesOf(event.response.checks) };
    if (event.type === "error") return { error: event.error };
  }
  return { error: "không có kết quả" };
}

const show = (r) => (r.error ? `LỖI(${r.error})` : `${LEVEL[r.level]} ${r.codes.join(",") || "-"}`);
const jobs = [...posts.values()];
console.log(`Chạy lại ${jobs.length} bài × ${times} lần...`);
const results = [];
let next = 0;
async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++];
    const runs = [];
    for (let t = 0; t < times; t++) runs.push(await rerun(job.row.input));
    results.push({ ...job, runs });
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker));

results.sort((a, b) => a.id.localeCompare(b.id, "vi", { numeric: true }));
let changed = 0;
for (const { id, row, review, runs } of results) {
  const before = { level: row.level, codes: [...new Set(row.codes ?? [])].sort() };
  const same = runs.every((r) => !r.error && r.level === before.level && r.codes.join() === before.codes.join());
  if (!same) changed++;
  const status = `${review.status}${review.kind ? `/${review.kind}` : ""}`;
  console.log(`${same ? "  " : "≠ "}${id} [${status}] ${show(before)} → ${runs.map(show).join(" | ")}  ${oneLine(row.input?.text, 70)}`);
}
console.log(`\n${changed}/${results.length} bài đổi kết quả.`);

const stamp = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).replace(/[: ]/g, "-");
fs.writeFileSync(
  path.join(logDir, `chay-lai-${stamp}.json`),
  JSON.stringify(results.map(({ id, review, row, runs }) => ({ id, status: review.status, before: { level: row.level, codes: row.codes }, runs })), null, 1),
);
