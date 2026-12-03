// Chạy mọi tình huống của trang demo (apps/web/lib/demo-content.ts) qua máy chủ trên máy (npm run dev)
// và so với mức mong đợi, để trang demo chỉ có ví dụ cho kết quả đúng.
// Chạy: node thu_nghiem_ai/kiem_tra_demo.mjs [--lan 2] [--chi feed-qua,chat-otp]
import { allCases } from "../apps/web/lib/demo-content.ts";

const API = (process.env.DEMO_URL || "http://localhost:3000") + "/api/analyze";
const LEVEL = { danger: "🔴", caution: "🟡", no_signal: "⚪" };
const args = process.argv.slice(2);
const after = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const times = Number(after("--lan") ?? 1);
const only = after("--chi")?.split(",");

async function check(c) {
  const body = { text: c.text, ...(c.links.length ? { links: c.links } : {}), ...(c.qrAccount ? { qrAccount: c.qrAccount } : {}) };
  const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json", "x-mosafeme-rerun": "1" }, body: JSON.stringify(body) });
  if (!res.ok) return { error: `HTTP ${res.status}` };
  for (const line of (await res.text()).split("\n").filter(Boolean)) {
    const e = JSON.parse(line);
    if (e.type === "error") return { error: e.error };
    if (e.type === "result") {
      const codes = [...new Set(e.response.checks.flatMap((g) => g.items.flatMap((i) => i.hits.map((h) => h.code))))].sort();
      return { level: e.response.result.level, codes };
    }
  }
  return { error: "không có kết quả" };
}

const cases = allCases().filter((c) => !only || only.includes(c.id));
let fail = 0;
const queue = [...cases];
async function worker() {
  for (let c = queue.shift(); c; c = queue.shift()) {
    const runs = [];
    for (let t = 0; t < times; t++) runs.push(await check(c));
    const ok = runs.every((r) => !r.error && c.expect.includes(r.level));
    if (!ok) fail++;
    const shown = runs.map((r) => (r.error ? `LỖI ${r.error}` : `${LEVEL[r.level]} ${r.codes.join(",") || "-"}`)).join(" | ");
    console.log(`${ok ? "✓" : "✗"} ${c.tab.padEnd(8)} ${c.id.padEnd(20)} mong ${c.expect.map((l) => LEVEL[l]).join("/")} → ${shown}  ${c.title}`);
  }
}
await Promise.all([worker(), worker(), worker()]);
console.log(`\n${cases.length - fail}/${cases.length} tình huống đúng.`);
