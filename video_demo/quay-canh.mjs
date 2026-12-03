// Quay các cảnh trên trang demo. Chạy: node quay-canh.mjs [ten-canh ...]
// Cần web đang chạy ở http://localhost:3000 (hoặc đặt DEMO_URL).
import { clickOn, glide, newPage, openBrowser, selectText, smoothScrollInside, smoothScrollTo, startRecording, wait } from "./recorder.mjs";

const URL = process.env.DEMO_URL || "http://localhost:3000/";
const WIN = '[role="dialog"][aria-label="Kết quả kiểm tra của MoSafeMe"] .overflow-y-auto';
const DONE = "text=Trao đổi thêm với AI";

async function waitResult(page) {
  await page.waitForSelector(DONE, { timeout: 90000 });
  await wait(400);
}

/** Đọc từ từ cửa sổ kết quả: dừng ở mức rủi ro, cuộn xuống phần bằng chứng. */
async function readResult(page, { first = 3500, steps = [380, 380], each = 2600 } = {}) {
  await wait(first);
  for (const dy of steps) {
    await smoothScrollInside(page, WIN, dy);
    await wait(each);
  }
}

/** Chờ AI trả lời xong: khung chat thôi thay đổi 1,5 giây và không còn "Đang trả lời…". */
async function waitChatAnswer(page) {
  const live = page.locator('[role="dialog"] [aria-live="polite"]');
  const start = Date.now();
  let last = "", stableSince = Date.now();
  while (Date.now() - start < 90000) {
    const text = await live.innerText().catch(() => "");
    if (text !== last) { last = text; stableSince = Date.now(); }
    else if (!text.includes("Đang trả lời") && Date.now() - stableSince > 1500 && Date.now() - start > 3000) return;
    await wait(250);
  }
  throw new Error("AI trả lời quá lâu");
}

async function tab(page, name) {
  await clickOn(page, page.getByRole("navigation", { name: "Mục chính" }).first().getByRole("button", { name }));
  await wait(900);
}

const SCENES = {
  /** Cảnh 3: tin nhắn "cô giáo báo con cấp cứu", rồi hỏi thêm AI. */
  async "3-cap-cuu"(page) {
    await wait(500);
    await tab(page, "Tin nhắn");
    await clickOn(page, page.getByRole("button", { name: /Cô Vy/ }), { pause: 200, ms: 550 });
    await wait(1800);
    await clickOn(page, page.getByRole("button", { name: "Kiểm tra cuộc trò chuyện" }), { pause: 200, ms: 550 });
    await waitResult(page);
    await wait(3200);
    await smoothScrollInside(page, WIN, 430, 1100);
    await wait(2400);
    // Trao đổi thêm với AI: gõ câu hỏi như người thật.
    await clickOn(page, page.getByRole("button", { name: "Trao đổi thêm với AI" }), { pause: 200, ms: 600 });
    const input = page.getByRole("textbox", { name: "Câu hỏi của bạn" });
    await input.waitFor({ timeout: 10000 });
    await wait(600);
    await clickOn(page, input, { pause: 150, ms: 450 });
    await input.pressSequentially("Lỡ đó đúng là cô giáo thật thì sao? Mình nên làm gì?", { delay: 38 });
    await wait(400);
    await clickOn(page, page.getByRole("button", { name: "Gửi", exact: true }), { pause: 150, ms: 400 });
    await waitChatAnswer(page);
    await wait(800);
    await smoothScrollInside(page, WIN, 2000, 1600);
    await wait(4200);
  },

  /** Cảnh 5: bài chia sẻ link lạ, bôi đen rồi bấm khiên. */
  async "5-link-gia"(page) {
    await wait(500);
    await smoothScrollTo(page, "#feed-link-gia", 0.15);
    await wait(900);
    await selectText(page, page.locator("#feed-link-gia p.whitespace-pre-line"), 1200);
    await wait(500);
    await clickOn(page, page.getByRole("button", { name: "Kiểm tra lừa đảo cho đoạn đã bôi đen" }), { pause: 200, ms: 450 });
    await waitResult(page);
    await wait(2600);
    await smoothScrollInside(page, WIN, 330, 1000);
    await wait(3600);
  },

  /** Cảnh 6: bấm Alt + A, khoanh vùng tin rao bán xe kèm mã QR. */
  async "6-chup-vung"(page) {
    await wait(500);
    await tab(page, "Chợ");
    await smoothScrollTo(page, "#market-xe", 0.12);
    await wait(1300);
    await page.keyboard.press("Alt+KeyA");
    await page.getByTestId("crop-surface").waitFor({ timeout: 20000 });
    await wait(900);
    const card = await page.locator("#market-xe").boundingBox();
    const x1 = card.x + 6, y1 = card.y + 150, x2 = card.x + card.width - 6, y2 = Math.min(card.y + card.height - 50, 880);
    await glide(page, x1, y1, 600);
    await wait(200);
    await page.mouse.down();
    await glide(page, x2, y2, 1200);
    await page.mouse.up();
    await wait(700);
    await clickOn(page, page.getByTestId("crop-toolbar").getByRole("button", { name: "Kiểm tra" }), { pause: 200, ms: 450 });
    await page.getByRole("button", { name: "Đồng ý gửi và kiểm tra" }).waitFor({ timeout: 30000 });
    await wait(1400);
    await clickOn(page, page.getByRole("button", { name: "Đồng ý gửi và kiểm tra" }), { pause: 200, ms: 500 });
    await waitResult(page);
    await wait(3400);
    await smoothScrollInside(page, WIN, 330, 1000);
    await wait(2600);
  },

  /** Cảnh 7: bài bình thường và bài đang cảnh báo: không bị đánh đỏ. */
  async "7-khong-bao-oan"(page) {
    await wait(500);
    await clickOn(page, page.locator("#feed-ban-be").getByRole("button", { name: "Kiểm tra" }).first(), { pause: 200, ms: 550 });
    await waitResult(page);
    await wait(2600);
    await clickOn(page, page.getByRole("button", { name: "Đóng" }), { pause: 150, ms: 400 });
    await smoothScrollTo(page, "#feed-canh-bao", 0.15);
    await wait(1700);
    await clickOn(page, page.locator("#feed-canh-bao").getByRole("button", { name: "Kiểm tra" }).first(), { pause: 200, ms: 550 });
    await waitResult(page);
    await wait(3400);
  },
};

const want = process.argv.slice(2);
const browser = await openBrowser(["--auto-accept-this-tab-capture", "--auto-select-desktop-capture-source=MoSafeMe", "--use-fake-ui-for-media-stream"]);
for (const [name, run] of Object.entries(SCENES)) {
  if (want.length && !want.includes(name)) continue;
  const page = await newPage(browser, URL);
  const stop = await startRecording(page, name);
  try {
    await run(page);
  } catch (err) {
    console.error("lỗi cảnh", name, err.message);
  }
  await stop();
  await page.context().close();
}
await browser.close();
