import { AnalyzeRequestSchema, type AnalyzeRequest, type StreamEvent } from "@/lib/api-contract";
import { runAnalysis } from "@/lib/analyze-pipeline";
import { guardQuota, jsonError } from "@/lib/api-guard";
import { DEV_LOG_ENABLED } from "@/lib/dev-log";
import { SESSION_LIMIT, sessionCookie } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Mỗi sự kiện một dòng JSON, gửi ngay khi có. */
function streamAnalysis(
  input: AnalyzeRequest,
  remainingUses: number,
  headers: Record<string, string>,
  client: string,
): Response {
  const encoder = new TextEncoder();
  let closed = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: StreamEvent) => {
        // Người dùng đóng cửa sổ giữa chừng thì bỏ qua phần còn lại.
        if (!closed) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await runAnalysis(input, remainingUses, emit, client);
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
  // Chỉ khi chạy dev: script chạy lại bộ bài (thu_nghiem_ai/chay_lai.mjs) không bị giới hạn lượt.
  if (DEV_LOG_ENABLED && request.headers.get("x-mosafeme-rerun") === "1") {
    return streamAnalysis(input.data, SESSION_LIMIT, {}, "chạy lại");
  }
  // Chỉ yêu cầu hợp lệ mới tốn lượt; lượt đã gọi tính cả khi AI lỗi vì vẫn tốn chi phí.
  const quota = guardQuota(request);
  if (quota instanceof Response) return quota;
  const { uses } = quota;
  const cookie = { "Set-Cookie": sessionCookie(uses + 1) };

  // Chỉ để ghi nhật ký khi phát triển: lượt kiểm tra đến từ tiện ích hay trang web.
  const client = request.headers.get("origin")?.startsWith("chrome-extension://") ? "tiện ích" : "web";
  return streamAnalysis(input.data, SESSION_LIMIT - uses - 1, cookie, client);
}
