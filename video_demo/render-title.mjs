// Dựng các cảnh chữ (scenes.html) thành MP4: tua từng khung hình rồi chụp, nên chuyển động mượt và nét.
import { chromium } from "playwright";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const EXE = process.env.LOCALAPPDATA + "/ms-playwright/chromium-1228/chrome-win64/chrome.exe";
const FPS = 30;
// [độ dài gốc theo hiệu ứng (giây), hệ số tăng tốc]: video tối đa 3 phút nên các cảnh chữ chạy nhanh hơn.
const SCENES = { intro: [20, 1.4], brand: [16, 1.45], how: [16, 1.4], stats: [12, 1.25], outro: [9, 1.3] };
const only = process.argv.slice(2);
const out = resolve("out");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
for (const [name, [seconds, speed]] of Object.entries(SCENES)) {
  if (only.length && !only.includes(name)) continue;
  const frames = resolve("tmp", name);
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  await page.goto(pathToFileURL(resolve("scenes.html")).href + "#" + name);
  await page.reload();
  await page.evaluate(() => window.__ready);
  const total = Math.round((seconds / speed) * FPS);
  for (let i = 0; i < total; i++) {
    await page.evaluate((t) => window.__seek(t), (i / FPS) * speed);
    await page.screenshot({ path: `${frames}/${String(i).padStart(5, "0")}.png` });
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${frames}/%05d.png`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", `${out}/${name}.mp4`]);
  rmSync(frames, { recursive: true, force: true });
  console.log("xong", name);
}
await browser.close();
