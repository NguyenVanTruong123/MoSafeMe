// Cảnh 8: tiện ích MoSafeMe (bản gọi máy chủ trên máy) chạy trên một trang web bình thường.
import { chromium } from "playwright";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CURSOR_SCRIPT, EXE, clickOn, glide, selectText, smoothScrollTo, startRecording, wait } from "./recorder.mjs";

const EXT = "D:/Tai_lieu_hoc_tap/MoSafeMe-local";
const PAGE = process.env.EXT_PAGE || "https://vi.wikipedia.org/wiki/L%E1%BB%ABa_%C4%91%E1%BA%A3o";
const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "mosafeme-")), {
  executablePath: EXE,
  headless: true,
  viewport: { width: 1600, height: 900 },
  deviceScaleFactor: 1.2,
  locale: "vi-VN",
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});
await context.addInitScript(CURSOR_SCRIPT);
const page = context.pages()[0] ?? (await context.newPage());
await page.goto(PAGE);
await page.waitForLoadState("networkidle").catch(() => {});
await wait(1500);
page.__mouse = { x: 960, y: 500 };
await page.mouse.move(960, 500);
const stop = await startRecording(page, "8-tien-ich");
try {
  await wait(800);
  const para = page.locator(process.env.EXT_SEL || "#mw-content-text p:not(.mw-empty-elt)").first();
  await selectText(page, para, 1300);
  await wait(500);
  await clickOn(page, page.getByRole("button", { name: "Kiểm tra lừa đảo cho đoạn đã bôi đen" }), { ms: 500 });
  await page.getByText("Trao đổi thêm với AI").waitFor({ timeout: 90000 });
  await wait(4000);
} catch (err) {
  console.error("lỗi", err.message);
  await page.screenshot({ path: "check/s8_err.png" });
}
await stop();
await context.close();
