import { capRiskLevel, filterValidEvidence, isStrongEvidence } from "./evidence";
import { AnalysisResultSchema, type AnalysisResult, type Evidence, type RiskLevel } from "./schema";

const LEVEL_RANK: Record<RiskLevel, number> = { no_signal: 0, caution: 1, danger: 2 };

/** Khoảng điểm ứng với từng mức, để thanh điểm không mâu thuẫn với nhãn. */
const SCORE_RANGE: Record<RiskLevel, { min: number; max: number }> = {
  no_signal: { min: 0, max: 30 },
  caution: { min: 40, max: 70 },
  danger: { min: 75, max: 100 },
};

export type FinalizeOutcome =
  | {
      ok: true;
      result: AnalysisResult;
      /** Mức bị hạ so với đề xuất của AI vì thiếu bằng chứng đủ mạnh. */
      downgraded: boolean;
      /** Mức được nâng so với đề xuất của AI nhờ bằng chứng hệ thống tự đo (vd. kiểm tra link). */
      raisedBySystem: boolean;
      /** Số bằng chứng của AI bị bỏ vì trích dẫn không khớp hoặc mã tri thức không tồn tại. */
      droppedEvidence: number;
    }
  | { ok: false; error: string };

function maxLevel(a: RiskLevel, b: RiskLevel): RiskLevel {
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}

/** Mức tối thiểu mà bằng chứng hệ thống đòi hỏi: có bằng chứng mạnh thì "danger", có bất kỳ thì "caution". */
export function levelFromSystemEvidence(evidence: readonly Evidence[]): RiskLevel {
  if (evidence.some(isStrongEvidence)) return "danger";
  return evidence.length > 0 ? "caution" : "no_signal";
}

function clampScore(score: number, level: RiskLevel): number {
  const { min, max } = SCORE_RANGE[level];
  return Math.min(Math.max(score, min), max);
}

/**
 * Cửa kiểm soát cuối cùng cho mọi kết quả phân tích:
 * kiểm tra khuôn bằng zod, lọc bằng chứng AI không khớp văn bản, gộp bằng chứng hệ thống,
 * rồi áp quy tắc mức rủi ro.
 *
 * - `sourceText`: đúng văn bản AI đã đọc (bản đã che dữ liệu), dùng để kiểm tra trích dẫn.
 * - `systemEvidence`: bằng chứng do code tự đo (kiểm tra link...), tin cậy nên không lọc trích dẫn.
 *
 * Không đưa nội dung người dùng vào thông báo lỗi (thông báo có thể bị ghi log).
 */
export function finalizeAnalysis(
  sourceText: string,
  raw: unknown,
  knownKnowledgeIds: ReadonlySet<string>,
  systemEvidence: readonly Evidence[] = [],
): FinalizeOutcome {
  const parsed = AnalysisResultSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".") || "(gốc)");
    return { ok: false, error: `Kết quả AI sai khuôn ở: ${[...new Set(fields)].join(", ")}` };
  }

  const proposed = parsed.data;
  const aiEvidence = filterValidEvidence(sourceText, proposed.evidence, knownKnowledgeIds);
  const evidence = [...systemEvidence, ...aiEvidence];
  const target = maxLevel(proposed.level, levelFromSystemEvidence(systemEvidence));
  const level = capRiskLevel(target, evidence);

  return {
    ok: true,
    result: {
      ...proposed,
      level,
      score: clampScore(proposed.score, level),
      evidence,
    },
    downgraded: LEVEL_RANK[level] < LEVEL_RANK[proposed.level],
    raisedBySystem: LEVEL_RANK[level] > LEVEL_RANK[proposed.level],
    droppedEvidence: proposed.evidence.length - aiEvidence.length,
  };
}
