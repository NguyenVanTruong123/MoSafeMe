// Xuất huong-dan.html ra PDF đúng 1 trang A4 (yêu cầu bài nộp).
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { EXE } from "./recorder.mjs";

const out = resolve("../nop_bai/HUONG_DAN_SU_DUNG_MoSafeMe.pdf");
const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage();
await page.goto(pathToFileURL(resolve("huong-dan.html")).href, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const overflow = await page.evaluate(() => {
  const p = document.querySelector(".page");
  return p.scrollHeight - p.clientHeight;
});
if (overflow > 0) console.warn("Cảnh báo: nội dung dài hơn 1 trang", overflow, "px");
await page.pdf({ path: out, format: "A4", printBackground: true, pageRanges: "1" });
await browser.close();
console.log("Đã xuất", out);
