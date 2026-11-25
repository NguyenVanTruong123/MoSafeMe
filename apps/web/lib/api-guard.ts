import { clientIp, readSessionUses, SESSION_LIMIT, takeIpSlot } from "./rate-limit";

const NO_STORE = { "Cache-Control": "no-store" };

export function jsonError(status: number, error: string, extra: Record<string, string> = {}): Response {
  return Response.json({ error }, { status, headers: { ...NO_STORE, ...extra } });
}

/**
 * Chặn trước khi gọi AI: hết lượt của phiên, hoặc IP gọi quá nhiều (mỗi lần gọi trừ một lượt IP).
 * Trả về số lượt phiên đã dùng nếu được đi tiếp, ngược lại là phản hồi lỗi.
 */
export function guardQuota(request: Request): { uses: number } | Response {
  const uses = readSessionUses(request);
  if (uses >= SESSION_LIMIT) {
    return Response.json(
      { error: `Bạn đã dùng hết ${SESSION_LIMIT} lượt kiểm tra của phiên này.`, code: "session_limit" },
      { status: 429, headers: NO_STORE },
    );
  }
  const waitSeconds = takeIpSlot(clientIp(request));
  if (waitSeconds !== null) {
    const minutes = Math.ceil(waitSeconds / 60);
    return jsonError(429, `Mạng của bạn đã kiểm tra quá nhiều lần. Thử lại sau khoảng ${minutes} phút.`, {
      "Retry-After": String(waitSeconds),
    });
  }
  return { uses };
}
