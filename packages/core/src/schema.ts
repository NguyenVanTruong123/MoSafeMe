import { z } from "zod";

/** Mức rủi ro hiển thị cho người dùng. Không có mức "an toàn": chỉ "chưa thấy dấu hiệu". */
export const RiskLevelSchema = z.enum(["no_signal", "caution", "danger"]);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

/**
 * Độ tin cậy của một bằng chứng.
 * - verified: đo được, có nguồn và thời điểm (vd. Safe Browsing, tuổi tên miền).
 * - knowledge: khớp tri thức có nguồn (vd. kịch bản lừa đảo đã được cơ quan cảnh báo).
 * - ai: AI nhận định từ lời lẽ, kèm trích dẫn nguyên văn.
 */
export const EvidenceLevelSchema = z.enum(["verified", "knowledge", "ai"]);
export type EvidenceLevel = z.infer<typeof EvidenceLevelSchema>;

export const SourceSchema = z.object({
  name: z.string().min(1),
  url: z.url({ protocol: /^https?$/ }).optional(),
  /** ISO 8601: thời điểm kiểm tra (bằng chứng verified) hoặc ngày công bố nguồn. */
  checkedAt: z.string().optional(),
});
export type Source = z.infer<typeof SourceSchema>;

export const EvidenceSchema = z.object({
  level: EvidenceLevelSchema,
  /** Lý do bằng tiếng Việt, hiển thị cho người dùng. */
  reason: z.string().min(1),
  /** Trích dẫn nguyên văn từ văn bản gốc. Bắt buộc với level "ai". */
  quote: z.string().optional(),
  /** Mã kịch bản trong kho tri thức (vd. "KB-03"), với level "knowledge". */
  knowledgeId: z.string().optional(),
  source: SourceSchema.optional(),
  /**
   * "supporting": sự thật đo được nhưng tự nó chưa đủ kết luận lừa đảo
   * (vd. đuôi tên miền hay bị lạm dụng, link rút gọn). Không tính là bằng chứng mạnh.
   * Mặc định (không ghi) là bằng chứng đầy đủ.
   */
  weight: z.enum(["strong", "supporting"]).optional(),
});
export type Evidence = z.infer<typeof EvidenceSchema>;

export const AnalysisResultSchema = z.object({
  level: RiskLevelSchema,
  /** Điểm 0-100, chỉ để hiển thị tương đối. Mức `level` mới là kết luận. */
  score: z.number().int().min(0).max(100),
  /** Loại chiêu lừa đảo nhận diện được, nếu có. */
  scamType: z.string().optional(),
  summary: z.string().min(1),
  evidence: z.array(EvidenceSchema),
  /** Câu hỏi gợi ý để người dùng hỏi lại người gửi. */
  clarifyingQuestions: z.array(z.string().min(1)).max(3),
  /** Các bước nên làm. */
  actions: z.array(z.string().min(1)),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
