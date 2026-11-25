import { z } from "zod";
import { KNOWLEDGE_ENTRIES } from "./knowledge-data";

/**
 * Kho tri thức: các kịch bản lừa đảo đã được cơ quan hoặc đơn vị liên quan cảnh báo công khai.
 * Dấu hiệu và lời khuyên là tóm tắt bằng lời của dự án; mỗi mục phải có ít nhất một nguồn
 * kèm câu trích nguyên văn đã đối chiếu với trang gốc.
 */
export const KnowledgeSourceSchema = z.object({
  publisher: z.string().min(1),
  title: z.string().min(1),
  url: z.url({ protocol: /^https?$/ }),
  /** Ngày đăng (YYYY-MM-DD), bỏ trống nếu trang không ghi. */
  publishedAt: z.iso.date().optional(),
  /** Ngày dự án đọc trang (YYYY-MM-DD). */
  readAt: z.iso.date(),
  /** Câu nguyên văn trên trang, làm căn cứ cho mục này. */
  quotes: z.array(z.string().min(20).max(400)).min(1),
});

export const KnowledgeEntrySchema = z.object({
  id: z.string().regex(/^KB-\d{2}$/),
  title: z.string().min(1),
  signs: z.array(z.string().min(1)).min(1),
  actions: z.array(z.string().min(1)).min(1),
  sources: z.array(KnowledgeSourceSchema).min(1),
  /** Kịch bản dựa trên link giả: vô lý khi mọi link trong tin đều thuộc tên miền chính thức. */
  needsUnofficialLink: z.boolean().optional(),
});
export type KnowledgeEntry = z.infer<typeof KnowledgeEntrySchema>;

export const KNOWLEDGE_BASE: readonly KnowledgeEntry[] = KNOWLEDGE_ENTRIES;

export const KNOWLEDGE_IDS: ReadonlySet<string> = new Set(KNOWLEDGE_BASE.map((e) => e.id));
