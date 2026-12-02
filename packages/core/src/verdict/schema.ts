import { z } from "zod";
import { RiskLevelSchema, SourceSchema } from "../schema";

/**
 * Kết quả kiểm tra theo nhánh và theo từng đối tượng (link, email, số điện thoại...),
 * đúng như LUONG_VA_LUAT.md. Giao diện chỉ hiển thị, không tự suy ra mức.
 */

/** Ai đưa ra kết quả: máy tự đo, kho kịch bản có nguồn, hay AI nhận định. */
export const BasisSchema = z.enum(["machine", "knowledge", "ai"]);
export type Basis = z.infer<typeof BasisSchema>;

/** Một luật đã khớp. Mức đỏ chỉ đến từ luật dựa trên kết quả máy đo. */
export const RuleHitSchema = z.object({
  /** Mã luật trong LUONG_VA_LUAT.md, ví dụ "N1", "LK3", "ND5". */
  code: z.string().min(1),
  level: z.enum(["caution", "danger"]),
  reason: z.string().min(1),
  basis: BasisSchema,
  /** Câu trích nguyên văn (đã kiểm bằng code) khi luật dựa vào lời AI. */
  quote: z.string().optional(),
  source: SourceSchema.optional(),
});
export type RuleHit = z.infer<typeof RuleHitSchema>;

/** Một bước xác minh, hiện trong cửa sổ phụ khi di chuột vào đối tượng. */
export const CheckStepSchema = z.object({
  label: z.string().min(1),
  result: z.string().min(1),
  basis: BasisSchema,
  /** Bước này có cho ra dấu hiệu không. */
  flagged: z.boolean(),
  quote: z.string().optional(),
  source: SourceSchema.optional(),
});
export type CheckStep = z.infer<typeof CheckStepSchema>;

export const CheckItemSchema = z.object({
  /** Ví dụ "Link 1", "Email", "Lời lẽ trong tin". */
  label: z.string().min(1),
  /** Đối tượng được kiểm, đã che nếu là số điện thoại hay số tài khoản. */
  subject: z.string(),
  level: RiskLevelSchema,
  /** Một dòng mô tả tình trạng. */
  summary: z.string().min(1),
  hits: z.array(RuleHitSchema),
  steps: z.array(CheckStepSchema),
});
export type CheckItem = z.infer<typeof CheckItemSchema>;

export const CheckBranchSchema = z.enum(["link", "page", "email", "phone", "account", "content"]);
export type CheckBranch = z.infer<typeof CheckBranchSchema>;

export const CheckGroupSchema = z.object({
  branch: CheckBranchSchema,
  title: z.string().min(1),
  items: z.array(CheckItemSchema),
});
export type CheckGroup = z.infer<typeof CheckGroupSchema>;
