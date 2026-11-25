import { AnalysisResultSchema } from "@scamlens/core";
import { z } from "zod";

/** Giới hạn độ dài đoạn được bôi đen, tránh gửi cả trang lên server. */
export const MAX_TEXT_LENGTH = 4000;
export const MIN_TEXT_LENGTH = 5;

export const AnalyzeRequestSchema = z.object({
  text: z.string().trim().min(MIN_TEXT_LENGTH).max(MAX_TEXT_LENGTH),
});
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const AnalyzeResponseSchema = z.object({
  result: AnalysisResultSchema,
  downgraded: z.boolean(),
  raisedBySystem: z.boolean(),
  droppedEvidence: z.number().int().min(0),
  /** Số thông tin nhạy cảm đã che trước khi gửi cho AI. */
  redactedCount: z.number().int().min(0),
  /** Số link tìm thấy và đã kiểm tra. */
  checkedLinks: z.number().int().min(0),
  /** Model đã đọc nội dung; null khi AI lỗi và kết quả chỉ dựa trên kiểm tra link. */
  aiModel: z.string().nullable(),
  /** Trạng thái tra cứu Google Safe Browsing. */
  safeBrowsing: z.enum(["checked", "unavailable", "not_configured", "no_links"]),
});
export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;

export const ApiErrorSchema = z.object({ error: z.string() });
