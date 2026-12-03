/**
 * Giới hạn lượt kiểm tra để một người không dùng hết số dư AI.
 * - Mỗi phiên trình duyệt tối đa SESSION_LIMIT lượt, đếm bằng cookie phiên; người dùng
 *   được bắt đầu phiên mới.
 */
export const SESSION_LIMIT = 15;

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
