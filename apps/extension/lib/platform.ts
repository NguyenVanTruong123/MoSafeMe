/** Bản của tiện ích cho `apps/web/lib/platform.ts`: cùng tên hàm, cách làm khác. */
import jsQR from "jsqr";
import { browser } from "wxt/browser";
import { API_PORT, CAPTURE_MESSAGE, type CaptureReply } from "./protocol";
import { portFetch } from "./transport";

/** Đợi trang vẽ lại sau khi cửa sổ ScamLens được giấu đi, để nó không lọt vào ảnh. */
const REPAINT_MS = 150;
const MAX_QR_SIDE = 2000;

/** Content script không gọi máy chủ trực tiếp được, nên nhờ tiến trình nền. */
export function apiFetch(path: string, init: RequestInit): Promise<Response> {
  return portFetch(() => browser.runtime.connect({ name: API_PORT }), path, init);
}

export function canCaptureScreen(): boolean {
  return true;
}

/** Chụp phần đang hiện của thẻ; tiện ích đã có quyền nên không hỏi người dùng. */
export async function captureScreenFrame(): Promise<string> {
  await new Promise((resolve) => window.setTimeout(resolve, REPAINT_MS));
  const reply: CaptureReply = await browser.runtime.sendMessage({ type: CAPTURE_MESSAGE });
  if ("error" in reply) throw new Error(reply.error);
  return reply.dataUrl;
}

/** Đọc mã QR bằng jsQR (thuần JavaScript, không bị chính sách bảo mật của trang chặn). */
export async function decodeQrImage(file: Blob): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_QR_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(data, width, height)?.data || null;
  } catch {
    return null;
  }
}
