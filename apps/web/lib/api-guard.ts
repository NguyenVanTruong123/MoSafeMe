import { readSessionUses, SESSION_LIMIT } from "./rate-limit";

const NO_STORE = { "Cache-Control": "no-store" };

export function jsonError(status: number, error: string, extra: Record<string, string> = {}): Response {
  return Response.json({ error }, { status, headers: { ...NO_STORE, ...extra } });
}

/**
 * Chặn trước khi gọi AI khi phiên đã hết lượt.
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
  return { uses };
}
