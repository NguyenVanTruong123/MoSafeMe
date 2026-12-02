import { buildChat, ChatRequestSchema, hideInventedContacts } from "@scamlens/core";
import { streamChatAnswer } from "@/lib/ai/chat";
import type { ChatEvent } from "@/lib/api-contract";
import { jsonError } from "@/lib/api-guard";
import { DEV_LOG_ENABLED, writeDevLog } from "@/lib/dev-log";
import { checkQuestion } from "@/lib/check-attachment";
import { clientIp, takeIpSlot } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 500_000;

/**
 * Hỏi đáp tiếp về một đoạn đã kiểm tra. Số câu mỗi hội thoại do khuôn yêu cầu giới hạn, lạm dụng
 * bị chặn theo IP; không trừ lượt kiểm tra của phiên. Không lưu và không ghi nội dung vào log.
 *
 * Link trong câu hỏi và đoạn gắn thêm được kiểm tra trước, kết quả gửi ngay rồi mới đến lời AI.
 * Chữ được gửi theo từng dòng trọn vẹn để kịp ẩn số điện thoại, link do AI tự đưa ra.
 * Riêng khi chạy dev (`npm run dev`) mỗi lượt hỏi đáp được ghi vào nhật ký phát triển, xem dev-log.ts.
 */
export async function POST(request: Request): Promise<Response> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return jsonError(413, "Hội thoại quá dài.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Yêu cầu không phải JSON hợp lệ.");
  }
  const input = ChatRequestSchema.safeParse(body);
  if (!input.success) return jsonError(400, "Câu hỏi quá dài hoặc đã hết lượt hỏi.");

  const waitSeconds = takeIpSlot(clientIp(request));
  if (waitSeconds !== null) {
    const minutes = Math.ceil(waitSeconds / 60);
    return jsonError(429, `Mạng của bạn đã hỏi quá nhiều lần. Thử lại sau khoảng ${minutes} phút.`, {
      "Retry-After": String(waitSeconds),
    });
  }

  const encoder = new TextEncoder();
  let closed = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: ChatEvent) => {
        if (!closed) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      const started = Date.now();
      let answer = "";
      let evidence: unknown = null;
      const logChat = (error: string | null) => {
        if (!DEV_LOG_ENABLED) return;
        writeDevLog({
          at: new Date(started).toISOString(),
          kind: "chat",
          content: input.data.content,
          level: input.data.result.level,
          turns: input.data.turns,
          evidence,
          answer,
          error,
          ms: { total: Date.now() - started },
        });
      };
      try {
        // Khuôn yêu cầu bảo đảm lượt cuối là câu hỏi của người dùng.
        const latest = input.data.turns.at(-1);
        const check = latest ? await checkQuestion(latest) : null;
        evidence = check;
        if (check) emit({ type: "evidence", ...check });
        const { instructions, turns, allowedContext } = buildChat(input.data, check?.findings ?? []);
        const emitLine = (line: string) => {
          const text = hideInventedContacts(line, allowedContext);
          answer += text;
          emit({ type: "delta", text });
        };
        let pending = "";
        for await (const chunk of streamChatAnswer(instructions, turns)) {
          pending += chunk;
          const end = pending.lastIndexOf("\n") + 1;
          if (end > 0) {
            emitLine(pending.slice(0, end));
            pending = pending.slice(end);
          }
        }
        if (pending) emitLine(pending);
        emit({ type: "done" });
        logChat(null);
      } catch (err) {
        console.error("[chat] AI failed:", err instanceof Error ? err.name : "unknown");
        logChat(err instanceof Error ? err.name : "unknown");
        emit({ type: "error", error: "AI chưa trả lời được, vui lòng thử lại." });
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
    },
  });
}
