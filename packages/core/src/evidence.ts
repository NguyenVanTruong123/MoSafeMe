import type { Evidence, RiskLevel } from "./schema";

/**
 * Chuẩn hoá để so khớp trích dẫn: Unicode NFC (tiếng Việt có hai cách mã hoá dấu),
 * gộp khoảng trắng, bỏ khác biệt hoa/thường. Không bỏ dấu, vì bỏ dấu có thể khớp nhầm.
 */
export function normalizeForQuote(text: string): string {
  return text.normalize("NFC").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi");
}

/** Trích dẫn có thực sự nằm trong văn bản gốc không. */
export function quoteAppearsIn(source: string, quote: string): boolean {
  const q = normalizeForQuote(quote);
  if (q.length === 0) return false;
  return normalizeForQuote(source).includes(q);
}

/**
 * Giữ lại bằng chứng hợp lệ:
 * - Bằng chứng mức "ai" phải có trích dẫn khớp nguyên văn văn bản gốc, nếu không thì bỏ
 *   (chặn trường hợp AI bịa bằng chứng).
 * - Bằng chứng có trích dẫn ở mức khác cũng phải khớp.
 * - Bằng chứng "knowledge" phải trỏ tới một mục có thật trong kho tri thức.
 */
export function filterValidEvidence(
  source: string,
  evidence: readonly Evidence[],
  knownKnowledgeIds: ReadonlySet<string>,
): Evidence[] {
  return evidence.filter((e) => {
    if (e.level === "ai" && !e.quote) return false;
    if (e.quote !== undefined && !quoteAppearsIn(source, e.quote)) return false;
    if (e.level === "knowledge") {
      if (!e.knowledgeId || !knownKnowledgeIds.has(e.knowledgeId)) return false;
    }
    return true;
  });
}

/**
 * Quy tắc cứng: chỉ được kết luận "danger" khi có ít nhất một bằng chứng
 * verified hoặc knowledge. Bằng chứng chỉ từ AI thì tối đa là "caution".
 */
export function capRiskLevel(proposed: RiskLevel, evidence: readonly Evidence[]): RiskLevel {
  if (evidence.length === 0) return "no_signal";
  if (proposed !== "danger") return proposed;
  const hasStrong = evidence.some((e) => e.level === "verified" || e.level === "knowledge");
  return hasStrong ? "danger" : "caution";
}
