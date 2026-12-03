// Xuất KICH_BAN_VIDEO.md ra PDF (A4) bằng Chromium.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { marked } from "marked";
import { chromium } from "playwright";
import { EXE } from "./recorder.mjs";

const md = readFileSync(resolve("../KICH_BAN_VIDEO.md"), "utf8");
const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  body { font-family: "Be Vietnam Pro", sans-serif; color: #1f1724; font-size: 11pt; line-height: 1.55; }
  h1 { font-size: 22pt; color: #a50064; border-bottom: 3px solid #a50064; padding-bottom: 6px; margin: 0 0 14px; }
  h2 { font-size: 14pt; color: #5b1aa8; margin: 22px 0 6px; break-after: avoid; }
  table { border-collapse: collapse; width: 100%; font-size: 10pt; margin: 10px 0; }
  th, td { border: 1px solid #e3d5e0; padding: 5px 8px; text-align: left; }
  th { background: #f8eef4; }
  blockquote { margin: 6px 0 10px; padding: 8px 14px; background: #fbf4f8; border-left: 4px solid #a50064; border-radius: 4px; }
  blockquote p { margin: 0; }
  code { font-size: 9.5pt; background: #f3eef2; padding: 1px 4px; border-radius: 3px; }
  hr { border: 0; border-top: 1px solid #e3d5e0; margin: 18px 0; }
  h2 + p, blockquote { break-inside: avoid; }
</style></head><body>${marked.parse(md)}</body></html>`;

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({
  path: resolve("../KICH_BAN_VIDEO.pdf"), format: "A4", printBackground: true,
  margin: { top: "18mm", bottom: "18mm", left: "16mm", right: "16mm" },
  displayHeaderFooter: true, headerTemplate: "<span></span>",
  footerTemplate: '<div style="font-size:8pt;width:100%;text-align:center;color:#999">MoSafeMe · Kịch bản video demo · <span class="pageNumber"></span>/<span class="totalPages"></span></div>',
});
await browser.close();
console.log("Đã xuất KICH_BAN_VIDEO.pdf");
