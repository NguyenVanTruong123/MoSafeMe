/**
 * Route kiểm tra hạ tầng streaming: trả 6 dòng, mỗi dòng cách nhau 0,5 giây.
 * Nếu triển khai lên mà các dòng hiện dần thì streaming hoạt động;
 * nếu cả 6 dòng hiện cùng lúc sau 3 giây thì máy chủ đang gom phản hồi.
 */
export const dynamic = "force-dynamic";

const CHUNKS = 6;
const DELAY_MS = 500;

export function GET(): Response {
  const encoder = new TextEncoder();
  const startedAt = Date.now();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (let i = 1; i <= CHUNKS; i++) {
        const elapsed = Date.now() - startedAt;
        controller.enqueue(encoder.encode(`dòng ${i}/${CHUNKS} sau ${elapsed} ms\n`));
        await new Promise((r) => setTimeout(r, DELAY_MS));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
