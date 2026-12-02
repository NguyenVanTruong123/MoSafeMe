// Chấm MoSafeMe trên bộ dữ liệu đánh giá (du_lieu_danh_gia/*.jsonl) qua máy chủ trên máy (npm run dev).
// Nhãn mong đợi: trường `chap_nhan` trong mẫu, hoặc trong du_lieu_danh_gia/nhan.json (mẫu do AI viết).
// Chạy: node thu_nghiem_ai/danh_gia.mjs [--lan 2] [--chi A-001,B-003] [--nhom lua|that|lung_chung]
// Kết quả: du_lieu_danh_gia/ket_qua/<giờ>.json và in bảng tóm tắt.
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
const times = Number(argAfter("--lan") ?? 2);
const onlyIds = argAfter("--chi")?.split(",");
const onlyGroup = argAfter("--nhom");

const dir = path.join(import.meta.dirname, "..", "du_lieu_danh_gia");
const labelsFile = path.join(dir, "nhan.json");
const labels = fs.existsSync(labelsFile) ? JSON.parse(fs.readFileSync(labelsFile, "utf8")) : {};
const samples = fs
  .readdirSync(dir)
  .filter((f) => f.startsWith("mau") && f.endsWith(".jsonl"))
  .flatMap((f) =>
    fs.readFileSync(path.join(dir, f), "utf8").split("\n").filter(Boolean).map((l) => ({ ...JSON.parse(l), file: f })),
  )
  .map((s) => ({ ...s, ...(labels[s.id] ?? {}) }))
  .filter((s) => (!onlyIds || onlyIds.includes(s.id)) && (!onlyGroup || s.nhom === onlyGroup));

const unlabeled = samples.filter((s) => !s.chap_nhan);
if (unlabeled.length) console.log(`Chưa có nhãn, bỏ qua: ${unlabeled.map((s) => s.id).join(", ")}`);
const jobs = samples.filter((s) => s.chap_nhan);

const codesOf = (checks) => [...new Set((checks ?? []).flatMap((g) => g.items.flatMap((it) => it.hits.map((h) => h.code))))].sort();

async function check(s) {
  const body = { text: s.text };
  if (s.links?.length) body.links = s.links;
  if (s.pageHost) body.pageHost = s.pageHost;
  if (s.qrAccount) body.qrAccount = s.qrAccount;
  const started = Date.now();
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-mosafeme-rerun": "1" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return { error: `HTTP ${res.status}: ${(await res.text()).slice(0, 80)}` };
  for (const line of (await res.text()).split("\n").filter(Boolean)) {
    const e = JSON.parse(line);
    if (e.type === "result") {
      return { level: e.response.result.level, codes: codesOf(e.response.checks), ms: Date.now() - started };
    }
    if (e.type === "error") return { error: e.error };
  }
  return { error: "không có kết quả" };
}

const results = [];
let next = 0;
async function worker() {
  while (next < jobs.length) {
    const s = jobs[next++];
    const runs = [];
    for (let t = 0; t < times; t++) runs.push(await check(s));
    const pass = runs.every((r) => !r.error && s.chap_nhan.includes(r.level));
    const stable = runs.every((r) => r.level === runs[0].level);
    results.push({ ...s, runs, pass, stable });
  }
}
console.log(`Chấm ${jobs.length} mẫu × ${times} lần...`);
await Promise.all(Array.from({ length: PARALLEL }, worker));
results.sort((a, b) => a.id.localeCompare(b.id, "vi", { numeric: true }));

const show = (r) => (r.error ? `LỖI(${r.error})` : `${LEVEL[r.level]} ${r.codes.join(",") || "-"}`);
const oneLine = (t, n) => String(t ?? "").replace(/\s+/g, " ").slice(0, n);
for (const r of results.filter((r) => !r.pass)) {
  console.log(`✗ ${r.id} [${r.nhom}/${r.the_loai}] mong ${r.chap_nhan.map((l) => LEVEL[l]).join("/")} → ${r.runs.map(show).join(" | ")}  ${oneLine(r.text, 70)}`);
}

/** Tỉ lệ đạt theo một cách chia nhóm. */
function table(title, keyOf) {
  const groups = new Map();
  for (const r of results) {
    const k = keyOf(r);
    const g = groups.get(k) ?? { n: 0, pass: 0, stable: 0 };
    g.n++;
    if (r.pass) g.pass++;
    if (r.stable) g.stable++;
    groups.set(k, g);
  }
  console.log(`\n${title}`);
  for (const [k, g] of [...groups].sort()) console.log(`  ${k.padEnd(22)} đạt ${g.pass}/${g.n} (${Math.round((100 * g.pass) / g.n)}%), ổn định ${g.stable}/${g.n}`);
}
const inputKind = (r) =>
  [r.qrAccount && "qr", /https?:\/\/|www\.|\.[a-z]{2,}\//i.test(r.text) && "link", /\b(stk|số tài khoản|tk)\b/i.test(r.text) && "stk", /@/.test(r.text) && "email"]
    .filter(Boolean)
    .join("+") || "chỉ chữ";
table("Theo nhóm", (r) => r.nhom);
table("Theo thể loại", (r) => r.the_loai);
table("Theo đầu vào", inputKind);

const all = results.length;
const passed = results.filter((r) => r.pass).length;
const missed = results.filter((r) => r.nhom === "lua" && r.runs.some((x) => x.level === "no_signal")).length;
// Quy ước nhóm: chỉ 🔴 trên mẫu thật mới là báo oan; 🟡 trên mẫu thật đếm riêng để theo dõi.
const falseAlarm = results.filter((r) => r.nhom === "that" && r.runs.some((x) => x.level === "danger")).length;
const cautionOnReal = results.filter((r) => r.nhom === "that" && r.runs.some((x) => x.level === "caution"));
console.log(`\n🟡 trên mẫu thật (không tính oan): ${cautionOnReal.length} — ${cautionOnReal.map((r) => r.id).join(", ")}`);
const falseDanger = results.filter((r) => !r.chap_nhan.includes("danger") && r.runs.some((x) => x.level === "danger")).length;
const ms = results.flatMap((r) => r.runs.map((x) => x.ms)).filter(Boolean).sort((a, b) => a - b);
console.log(`\nTổng: đạt ${passed}/${all} (${Math.round((100 * passed) / all)}%). Bỏ sót (lừa ra ⚪): ${missed}. Báo oan (thật ra 🔴): ${falseAlarm}. 🔴 sai: ${falseDanger}. Thời gian giữa ${ms[Math.floor(ms.length / 2)]} ms.`);

const stamp = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).replace(/[: ]/g, "-");
fs.mkdirSync(path.join(dir, "ket_qua"), { recursive: true });
fs.writeFileSync(
  path.join(dir, "ket_qua", `${stamp}.json`),
  JSON.stringify(results.map(({ id, nhom, the_loai, chap_nhan, runs, pass, stable }) => ({ id, nhom, the_loai, chap_nhan, runs, pass, stable })), null, 1),
);
