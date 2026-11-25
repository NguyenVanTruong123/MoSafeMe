/**
 * Giới hạn lượt kiểm tra để một người không dùng hết số dư AI.
 * - Mỗi phiên trình duyệt tối đa SESSION_LIMIT lượt, đếm bằng cookie phiên; người dùng
 *   được bắt đầu phiên mới.
 * - Cookie xoá được nên có thêm lớp chặn theo IP. Bộ đếm này nằm trong bộ nhớ của từng
 *   tiến trình máy chủ, mất khi khởi động lại: đủ cho bản demo, không phải chặn tuyệt đối.
 */
export const SESSION_LIMIT = 15;
export const IP_LIMIT = 60;
const IP_WINDOW_MS = 60 * 60 * 1000;
const MAX_TRACKED_IPS = 5000;

const COOKIE_NAME = "sl_uses";
const COOKIE_PATTERN = new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=(\\d{1,3})(?:;|$)`);

export function readSessionUses(request: Request): number {
  const match = request.headers.get("cookie")?.match(COOKIE_PATTERN);
  return match ? Number(match[1]) : 0;
}

/** Cookie không đặt hạn nên mất khi đóng trình duyệt; `null` để xoá ngay. */
export function sessionCookie(uses: number | null): string {
  const value = uses === null ? "0; Max-Age=0" : String(uses);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax${secure}`;
}

type IpWindow = { count: number; resetAt: number };
const ipWindows = new Map<string, IpWindow>();

/** Vercel ghi IP thật vào các header này. Máy chủ khác cần tự bảo đảm header không giả được. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return request.headers.get("x-real-ip")?.trim() || forwarded || "unknown";
}

/** Trừ một lượt của IP. Trả về số giây phải chờ nếu đã hết lượt, ngược lại `null`. */
export function takeIpSlot(ip: string, now = Date.now()): number | null {
  if (ipWindows.size >= MAX_TRACKED_IPS) {
    for (const [key, w] of ipWindows) if (w.resetAt <= now) ipWindows.delete(key);
    if (ipWindows.size >= MAX_TRACKED_IPS) ipWindows.clear();
  }
  const current = ipWindows.get(ip);
  if (!current || current.resetAt <= now) {
    ipWindows.set(ip, { count: 1, resetAt: now + IP_WINDOW_MS });
    return null;
  }
  if (current.count >= IP_LIMIT) return Math.ceil((current.resetAt - now) / 1000);
  current.count++;
  return null;
}
