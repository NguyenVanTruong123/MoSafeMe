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

/** Câu thay cho lời của AI khi mức cuối cùng làm lời đó sai hoặc dễ hiểu nhầm. */
export const NO_SIGNAL_SUMMARY =
  "Chưa thấy dấu hiệu lừa đảo trong đoạn này. Điều đó không bảo đảm là không có rủi ro.";
export const SYSTEM_RAISED_SUMMARY = "Kiểm tra địa chỉ web phát hiện dấu hiệu đáng ngờ. Xem bằng chứng bên dưới.";
const SYSTEM_RAISED_ACTIONS = [
  "Không bấm vào đường link, không nhập thông tin hay mã OTP.",
  "Tự mở ứng dụng hoặc trang chính thức để kiểm tra.",
];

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
  // "verified" chỉ được đến từ `systemEvidence`; AI tự nhận là đã kiểm chứng thì bỏ.
  const unverified = proposed.evidence.filter((e) => e.level !== "verified");
  const aiEvidence = filterValidEvidence(sourceText, unverified, knownKnowledgeIds);
  const evidence = [...systemEvidence, ...aiEvidence];
  const target = maxLevel(proposed.level, levelFromSystemEvidence(systemEvidence));
  const level = capRiskLevel(target, evidence);

  const raisedBySystem = LEVEL_RANK[level] > LEVEL_RANK[proposed.level];
  const result: AnalysisResult = { ...proposed, level, score: clampScore(proposed.score, level), evidence };
  if (level === "no_signal") {
    result.summary = NO_SIGNAL_SUMMARY;
    delete result.scamType;
  } else if (raisedBySystem) {
    result.summary = SYSTEM_RAISED_SUMMARY;
    result.actions = [...SYSTEM_RAISED_ACTIONS];
  }

  return {
    ok: true,
    result,
    downgraded: LEVEL_RANK[level] < LEVEL_RANK[proposed.level],
    raisedBySystem,
    droppedEvidence: proposed.evidence.length - aiEvidence.length,
  };
}
