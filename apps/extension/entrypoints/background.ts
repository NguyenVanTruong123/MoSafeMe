import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { API_PORT, CAPTURE_MESSAGE, type CaptureReply } from "../lib/protocol";
import { handleApiPort } from "../lib/relay";

/** Máy chủ của ScamLens VN; đổi bằng biến WXT_API_BASE khi thử với máy chủ trên máy. */
const API_BASE: string = import.meta.env.WXT_API_BASE || "https://scamlens-seven-gamma.vercel.app";

async function captureVisible(windowId: number | undefined): Promise<CaptureReply> {
  if (windowId === undefined) return { error: "Không xác định được cửa sổ cần chụp." };
  try {
    return { dataUrl: await browser.tabs.captureVisibleTab(windowId, { format: "png" }) };
  } catch {
    return { error: "Trình duyệt không cho chụp trang này." };
  }
}

export default defineBackground(() => {
  browser.runtime.onConnect.addListener((port) => {
    if (port.name === API_PORT) handleApiPort(port, API_BASE);
  });

  // Chỉ nhận thông điệp từ chính tiện ích (không khai báo externally_connectable).
  browser.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    const isCapture = typeof message === "object" && message !== null && "type" in message && message.type === CAPTURE_MESSAGE;
    if (!isCapture) return false;
    void captureVisible(sender.tab?.windowId).then(sendResponse);
    return true;
  });
});
