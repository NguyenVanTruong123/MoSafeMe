import { AnalyzeRequestSchema, type AnalyzeRequest, type StreamEvent } from "@/lib/api-contract";
import { runAnalysis } from "@/lib/analyze-pipeline";
import { clientIp, readSessionUses, SESSION_LIMIT, sessionCookie, takeIpSlot } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function jsonError(status: number, error: string, extra: Record<string, string> = {}): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store", ...extra } });
}

function sessionLimitError(): Response {
  return Response.json(
    { error: `Bạn đã dùng hết ${SESSION_LIMIT} lượt kiểm tra của phiên này.`, code: "session_limit" },
    { status: 429, headers: { "Cache-Control": "no-store" } },
  );
}

/** Mỗi sự kiện một dòng JSON, gửi ngay khi có. */
function streamAnalysis(input: AnalyzeRequest, remainingUses: number, headers: Record<string, string>): Response {
  const encoder = new TextEncoder();
  let closed = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: StreamEvent) => {
        // Người dùng đóng cửa sổ giữa chừng thì bỏ qua phần còn lại.
        if (!closed) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await runAnalysis(input, remainingUses, emit);
      } catch (err) {
        console.error("[analyze] unexpected error:", err instanceof Error ? err.name : "unknown");
        emit({ type: "error", error: "Có lỗi khi phân tích, vui lòng thử lại." });
      }
      if (!closed) controller.close();
    },
    cancel() {
      closed = true;
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      ...headers,
    },
  });
}

/**
 * Kiểm tra đầu vào và giới hạn lượt theo phiên, theo IP; lỗi ở bước này trả JSON kèm mã HTTP.
 * Sau đó trả luồng sự kiện của `runAnalysis`.
 */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Yêu cầu không phải JSON hợp lệ.");
  }

  const input = AnalyzeRequestSchema.safeParse(body);
  if (!input.success) {
    return jsonError(400, "Đoạn văn bản quá ngắn hoặc quá dài.");
  }
  // Chỉ yêu cầu hợp lệ mới tốn lượt; lượt đã gọi tính cả khi AI lỗi vì vẫn tốn chi phí.
  const uses = readSessionUses(request);
  if (uses >= SESSION_LIMIT) return sessionLimitError();
  const waitSeconds = takeIpSlot(clientIp(request));
  if (waitSeconds !== null) {
    const minutes = Math.ceil(waitSeconds / 60);
    return jsonError(429, `Mạng của bạn đã kiểm tra quá nhiều lần. Thử lại sau khoảng ${minutes} phút.`, {
      "Retry-After": String(waitSeconds),
    });
  }
  const cookie = { "Set-Cookie": sessionCookie(uses + 1) };

  return streamAnalysis(input.data, SESSION_LIMIT - uses - 1, cookie);
}
