import { sessionCookie } from "@/lib/rate-limit";

/** Bắt đầu phiên mới: xoá bộ đếm lượt của phiên. Giới hạn theo IP vẫn giữ nguyên. */
export function DELETE(): Response {
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": sessionCookie(null), "Cache-Control": "no-store" },
  });
}
