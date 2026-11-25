import { AnalysisResultSchema } from "@scamlens/core";
import { z } from "zod";

/** Giới hạn độ dài đoạn được bôi đen, tránh gửi cả trang lên server. */
export const MAX_TEXT_LENGTH = 4000;
export const MIN_TEXT_LENGTH = 5;

export const MAX_LINKS = 20;
const MAX_HREF_LENGTH = 2000;

export const LinkTargetSchema = z.object({
  /** Chữ người đọc thấy. */
  text: z.string().max(500),
  /** Địa chỉ thật khi bấm. */
  href: z.string().max(MAX_HREF_LENGTH),
});

export const AnalyzeRequestSchema = z.object({
  text: z.string().trim().min(MIN_TEXT_LENGTH).max(MAX_TEXT_LENGTH),
  links: z.array(LinkTargetSchema).max(MAX_LINKS).optional(),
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
  /** Số link máy chủ đã truy cập để tìm đích thật. */
  visitedLinks: z.number().int().min(0),
  /** Model đã đọc nội dung; null khi AI lỗi và kết quả chỉ dựa trên kiểm tra link. */
  aiModel: z.string().nullable(),
  /** Trạng thái tra cứu Google Safe Browsing. */
  safeBrowsing: z.enum(["checked", "unavailable", "not_configured", "no_links"]),
  /** Số lượt kiểm tra còn lại trong phiên này. */
  remainingUses: z.number().int().min(0),
});
export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;

export const ApiErrorSchema = z.object({
  error: z.string(),
  /** Hết lượt của phiên: giao diện cho phép bắt đầu phiên mới. */
  code: z.literal("session_limit").optional(),
});
