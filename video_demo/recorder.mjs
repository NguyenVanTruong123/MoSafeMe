// Bộ quay cảnh demo: ghi màn hình bằng CDP screencast (JPEG chất lượng cao), con trỏ chuột giả có hiệu ứng
// bấm, di chuột mượt. Mỗi cảnh xuất một file MP4 1920x1080, 30 khung/giây.
import { chromium } from "playwright";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

export const EXE = process.env.LOCALAPPDATA + "/ms-playwright/chromium-1228/chrome-win64/chrome.exe";
const FPS = 30;
const VIEW = { width: 1600, height: 900 };
const SCALE = 1.2; // 1600x900 * 1.2 = 1920x1080: chữ to, rõ trên video.

/** Con trỏ giả và hiệu ứng bấm; ẩn huy hiệu Next.js ở chế độ dev. */
export const CURSOR_SCRIPT = `
(() => {
  const css = document.createElement("style");
  css.textContent = \`
    nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }
    #__cursor { position: fixed; left: 0; top: 0; width: 30px; height: 30px; z-index: 2147483647; pointer-events: none;
      transform: translate(-100px, -100px); transition: none; filter: drop-shadow(0 3px 6px rgba(0,0,0,.35)); }
    .__ripple { position: fixed; z-index: 2147483646; pointer-events: none; width: 44px; height: 44px; margin: -22px 0 0 -22px;
      border-radius: 50%; border: 3px solid #a50064; background: rgba(165,0,100,.18); animation: __rip .55s ease-out forwards; }
    @keyframes __rip { from { transform: scale(.3); opacity: 1; } to { transform: scale(1.5); opacity: 0; } }
  \`;
  const add = () => {
    document.head.append(css);
    const c = document.createElement("div");
    c.id = "__cursor";
    c.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 11.2-6.6 1.1 3.9 7.4-2.9 1.5-3.9-7.5L4 21z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.append(c);
    addEventListener("mousemove", (e) => { c.style.transform = \`translate(\${e.clientX - 4}px, \${e.clientY - 2}px)\`; }, true);
    addEventListener("mousedown", (e) => {
      const r = document.createElement("div"); r.className = "__ripple";
      r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
      document.body.append(r); setTimeout(() => r.remove(), 600);
    }, true);
  };
  if (document.body) add(); else addEventListener("DOMContentLoaded", add);
})();`;

export async function openBrowser(extraArgs = []) {
  return chromium.launch({ executablePath: EXE, args: extraArgs });
}

/** Mở trang mới (phiên mới, nên lượt kiểm tra được đặt lại) có con trỏ giả. */
export async function newPage(browser, url) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: SCALE, locale: "vi-VN" });
  await context.addInitScript(CURSOR_SCRIPT);
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  page.__mouse = { x: VIEW.width * 0.6, y: VIEW.height * 0.55 };
  await page.mouse.move(page.__mouse.x, page.__mouse.y);
  return page;
}

/** Ghi hình một trang: trả về hàm dừng, xuất MP4. */
export async function startRecording(page, name) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", async (f) => {
    frames.push({ t: f.metadata.timestamp, data: f.data });
    await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const started = Date.now() / 1000;
  return async function stop() {
    const ended = Date.now() / 1000;
    await cdp.send("Page.stopScreencast");
    const dir = resolve("tmp", name);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    // Lấy mẫu đều 30 khung/giây: mỗi thời điểm dùng khung gần nhất trước đó.
    const total = Math.round((ended - started) * FPS);
    let k = 0;
    for (let i = 0; i < total; i++) {
      const t = started + i / FPS;
      while (k + 1 < frames.length && frames[k + 1].t <= t) k++;
      writeFileSync(`${dir}/${String(i).padStart(5, "0")}.jpg`, Buffer.from(frames[k].data, "base64"));
    }
    mkdirSync("out", { recursive: true });
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/%05d.jpg`,
      "-vf", "scale=1920:1080:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17", `out/${name}.mp4`]);
    rmSync(dir, { recursive: true, force: true });
    console.log("xong", name, (ended - started).toFixed(1) + "s", frames.length, "khung gốc");
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const wait = sleep;

/** Di chuột mượt (dễ dần, chậm dần) tới điểm (x, y). */
export async function glide(page, x, y, ms = 700) {
  const from = page.__mouse;
  const steps = Math.max(12, Math.round(ms / 16));
  for (let i = 1; i <= steps; i++) {
    const k = i / steps, e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    await sleep(ms / steps);
  }
  page.__mouse = { x, y };
}

/** Di chuột tới giữa phần tử rồi bấm. */
export async function clickOn(page, locator, { pause = 350, ms = 700 } = {}) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error("Không thấy phần tử để bấm");
  await glide(page, box.x + box.width / 2, box.y + box.height / 2, ms);
  await sleep(pause);
  await page.mouse.down();
  await sleep(90);
  await page.mouse.up();
}

/** Cuộn trang mượt tới phần tử (đặt ở khoảng giữa màn hình). */
export async function smoothScrollTo(page, locator, offset = 0.35) {
  await page.evaluate(
    async ([sel, off]) => {
      const el = document.querySelector(sel);
      const target = window.scrollY + el.getBoundingClientRect().top - window.innerHeight * off;
      const start = window.scrollY, dist = target - start, dur = Math.min(1600, 500 + Math.abs(dist) * 0.6);
      const t0 = performance.now();
      await new Promise((done) => {
        const step = (now) => {
          const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          window.scrollTo(0, start + dist * e);
          k < 1 ? requestAnimationFrame(step) : done();
        };
        requestAnimationFrame(step);
      });
    },
    [locator, offset],
  );
}

/** Cuộn mượt bên trong một khung (ví dụ cửa sổ kết quả) thêm `dy` điểm ảnh. */
export async function smoothScrollInside(page, selector, dy, dur = 1400) {
  await page.evaluate(
    async ([sel, d, ms]) => {
      const box = [...document.querySelectorAll(sel)].find((el) => el.scrollHeight > el.clientHeight + 4);
      if (!box) return;
      const start = box.scrollTop, t0 = performance.now();
      await new Promise((done) => {
        const step = (now) => {
          const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          box.scrollTop = start + d * e;
          k < 1 ? requestAnimationFrame(step) : done();
        };
        requestAnimationFrame(step);
      });
    },
    [selector, dy, dur],
  );
}

/** Kéo chuột bôi đen từ đầu tới cuối một đoạn chữ, chậm như người thật. */
export async function selectText(page, locator, ms = 1300) {
  await locator.scrollIntoViewIfNeeded();
  const r = await locator.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = [...range.getClientRects()].filter((x) => x.width > 2);
    const first = rects[0], last = rects[rects.length - 1];
    return { x1: first.left + 1, y1: first.top + first.height / 2, x2: last.right - 1, y2: last.top + last.height / 2 };
  });
  await glide(page, r.x1, r.y1, 600);
  await sleep(250);
  await page.mouse.down();
  await glide(page, r.x2, r.y2, ms);
  await page.mouse.up();
}
