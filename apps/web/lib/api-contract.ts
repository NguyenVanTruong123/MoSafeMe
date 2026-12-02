import { AnalysisResultSchema, CheckGroupSchema, EvidenceSchema } from "@scamlens/core";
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
  /** Chỉ tên miền của trang đang xem, không gồm đường dẫn. */
  pageHost: z.string().max(255).optional(),
  /** Tài khoản nhận tiền đọc từ mã QR chuyển tiền trong ảnh, gửi riêng cho nhánh tài khoản. */
  qrAccount: z
    .object({ bankBin: z.string().regex(/^\d{6}$/), accountNumber: z.string().regex(/^[0-9A-Za-z]{4,19}$/) })
    .optional(),
});
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const AnalyzeResponseSchema = z.object({
  result: AnalysisResultSchema,
  /** Kết quả từng nhánh, từng đối tượng, kèm các bước đã xác minh. */
  checks: z.array(CheckGroupSchema),
  /** Số nhận định của AI bị bỏ vì câu trích không có trong bài. */
  droppedLabels: z.number().int().min(0),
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

/** Một dòng trong luồng trả về của /api/analyze. */
export const StreamEventSchema = z.discriminatedUnion("type", [
  /** Bằng chứng do code đo được, gửi trước khi có kết luận. */
  z.object({ type: z.literal("partial"), evidence: z.array(EvidenceSchema) }),
  z.object({ type: z.literal("result"), response: AnalyzeResponseSchema }),
  z.object({ type: z.literal("error"), error: z.string() }),
]);
export type StreamEvent = z.infer<typeof StreamEventSchema>;

/** Ảnh gửi lên dạng data URL; trình duyệt đã thu nhỏ trước khi gửi. */
const MAX_IMAGE_URL_LENGTH = 2_800_000;
export const MAX_IMAGE_BODY_BYTES = MAX_IMAGE_URL_LENGTH + 1000;

export const ReadImageRequestSchema = z.object({
  image: z
    .string()
    .max(MAX_IMAGE_URL_LENGTH)
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
});

export const ReadImageResponseSchema = z.object({
  /** Chữ đọc được trong ảnh, có thể rỗng. */
  text: z.string(),
  /** Một câu tả bức ảnh, có thể rỗng. */
  description: z.string(),
  model: z.string(),
});
export type ReadImageResponse = z.infer<typeof ReadImageResponseSchema>;

/** Một dòng trong luồng trả về của /api/chat. */
export const ChatEventSchema = z.discriminatedUnion("type", [
  /** Kết quả kiểm tra link của câu vừa hỏi, gửi trước câu trả lời. */
  z.object({
    type: z.literal("evidence"),
    evidence: z.array(EvidenceSchema),
    checkedLinks: z.number().int().min(0),
    findings: z.array(z.string()),
  }),
  z.object({ type: z.literal("delta"), text: z.string() }),
  z.object({ type: z.literal("done") }),
  z.object({ type: z.literal("error"), error: z.string() }),
]);
export type ChatEvent = z.infer<typeof ChatEventSchema>;

export const ApiErrorSchema = z.object({
  error: z.string(),
  /** Hết lượt của phiên: giao diện cho phép bắt đầu phiên mới. */
  code: z.literal("session_limit").optional(),
});
