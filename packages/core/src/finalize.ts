import { capRiskLevel, filterValidEvidence } from "./evidence";
import { AnalysisResultSchema, type AnalysisResult, type RiskLevel } from "./schema";

/** Điểm tối đa ứng với từng mức, để thanh điểm không mâu thuẫn với nhãn. */
const SCORE_CEILING: Record<RiskLevel, number> = {
  no_signal: 30,
  caution: 70,
  danger: 100,
};

export type FinalizeOutcome =
  | {
      ok: true;
      result: AnalysisResult;
      /** Mức bị hạ so với đề xuất của AI vì thiếu bằng chứng đủ mạnh. */
      downgraded: boolean;
      /** Số bằng chứng bị bỏ vì trích dẫn không khớp hoặc mã tri thức không tồn tại. */
      droppedEvidence: number;
    }
  | { ok: false; error: string };

/**
 * Cửa kiểm soát cuối cùng cho mọi kết quả phân tích từ AI:
 * kiểm tra khuôn bằng zod, lọc bằng chứng không khớp văn bản gốc, áp quy tắc mức rủi ro.
 * Không đưa nội dung người dùng vào thông báo lỗi (thông báo có thể bị ghi log).
 */
export function finalizeAnalysis(
  sourceText: string,
  raw: unknown,
  knownKnowledgeIds: ReadonlySet<string>,
): FinalizeOutcome {
  const parsed = AnalysisResultSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".") || "(gốc)");
    return { ok: false, error: `Kết quả AI sai khuôn ở: ${[...new Set(fields)].join(", ")}` };
  }

  const proposed = parsed.data;
  const evidence = filterValidEvidence(sourceText, proposed.evidence, knownKnowledgeIds);
  const level = capRiskLevel(proposed.level, evidence);

  return {
    ok: true,
    result: {
      ...proposed,
      level,
      score: Math.min(proposed.score, SCORE_CEILING[level]),
      evidence,
    },
    downgraded: level !== proposed.level,
    droppedEvidence: proposed.evidence.length - evidence.length,
  };
}
