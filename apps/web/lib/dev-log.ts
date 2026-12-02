import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

/**
 * Nhật ký chi tiết từng lượt kiểm tra, CHỈ khi chạy `npm run dev` trên máy người phát triển,
 * để xem lại hàng loạt bài đã thử và cải thiện luật. Ghi cả nội dung bài nên:
 * - không bao giờ bật trên máy chủ thật (Vercel chạy ở chế độ production);
 * - thư mục `.dev-logs/` nằm trong .gitignore, xoá sau khi xong việc.
 */
export const DEV_LOG_ENABLED = process.env.NODE_ENV === "development";

const LOG_DIR = path.join(process.cwd(), ".dev-logs");

/** Ngày theo giờ Việt Nam, dạng 2026-12-02, làm tên file. */
function today(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
}

/** Map (nhãn đã kiểm) không tự đổi sang JSON được. */
function replacer(_key: string, value: unknown): unknown {
  return value instanceof Map ? Object.fromEntries(value) : value;
}

/** Ghi một dòng JSON. Lỗi ghi file không được làm hỏng lượt kiểm tra. */
export function writeDevLog(entry: Record<string, unknown>): void {
  if (!DEV_LOG_ENABLED) return;
  const line = `${JSON.stringify(entry, replacer)}\n`;
  void mkdir(LOG_DIR, { recursive: true })
    .then(() => appendFile(path.join(LOG_DIR, `${today()}.jsonl`), line, "utf8"))
    .catch((err: unknown) => console.error("[dev-log] không ghi được:", err instanceof Error ? err.name : "unknown"));
}
