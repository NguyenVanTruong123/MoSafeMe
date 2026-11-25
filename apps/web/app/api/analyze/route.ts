import {
  checkSafeBrowsing,
  finalizeAnalysis,
  inspectInput,
  redactSensitive,
  totalRedactions,
  type SafeBrowsingResult,
} from "@scamlens/core";
import { AnalyzeRequestSchema, type AnalyzeResponse } from "@/lib/api-contract";
import { analyzeContent, type ContentAnalysis } from "@/lib/ai/analyze-content";

export const dynamic = "force-dynamic";

function jsonError(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Kho tri thức có nguồn chưa được xây dựng, nên chưa mã nào được chấp nhận. */
const KNOWLEDGE_IDS: ReadonlySet<string> = new Set();

/** Chỉ ghi loại lỗi và mã HTTP; thông báo lỗi của SDK có thể chứa nội dung người dùng. */
function describeError(err: unknown): string {
  if (!(err instanceof Error)) return "unknown";
  const status = "statusCode" in err && typeof err.statusCode === "number" ? ` HTTP ${err.statusCode}` : "";
  return `${err.name}${status}`;
}

async function tryAnalyzeContent(redactedText: string): Promise<ContentAnalysis | null> {
  try {
    return await analyzeContent(redactedText);
  } catch (err) {
    console.error("[analyze] AI failed:", describeError(err));
    return null;
  }
}

async function lookupSafeBrowsing(
  text: string,
  checkedAt: string,
): Promise<SafeBrowsingResult | { status: "not_configured"; evidence: [] }> {
  const apiKey = process.env.SAFE_BROWSING_API_KEY?.trim();
  if (!apiKey) return { status: "not_configured", evidence: [] };
  const result = await checkSafeBrowsing(text, { apiKey, checkedAt });
  if (result.status === "unavailable") console.error("[analyze] Safe Browsing failed:", result.error);
  return result;
}

/** Đầu vào thay thế khi AI lỗi: chỉ còn bằng chứng do hệ thống tự đo. */
const WITHOUT_AI = {
  level: "no_signal",
  score: 0,
  summary: "Chưa phân tích được lời lẽ.",
  evidence: [],
  clarifyingQuestions: [],
  actions: [],
};

/**
 * Đường nhanh:
 * 1. Làm sạch cách viết né và bóc tách link; che dữ liệu nhạy cảm, AI chỉ nhận bản đã che.
 * 2. Song song: AI đọc nội dung; code phân tích tên miền; Google Safe Browsing chỉ nhận các link.
 * 3. Gộp và áp quy tắc bằng chứng; trích dẫn của AI được đối chiếu với bản đã che.
 */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Yêu cầu không phải JSON hợp lệ.");
  }

  const input = AnalyzeRequestSchema.safeParse(body);
  if (!input.success) {
    return jsonError(400, "Đoạn văn bản quá ngắn hoặc quá dài.");
  }
  const { text, links = [] } = input.data;

  try {
    const checkedAt = new Date().toISOString();
    const inspected = inspectInput(text, links, checkedAt);
    const redaction = redactSensitive(inspected.contentText);
    const [ai, google] = await Promise.all([
      tryAnalyzeContent(redaction.text),
      lookupSafeBrowsing(inspected.linkText, checkedAt),
    ]);
    const systemEvidence = [...google.evidence, ...inspected.evidence];
    // Không có AI lẫn bằng chứng thì báo lỗi, tránh hiển thị "chưa thấy dấu hiệu" khi chưa đọc nội dung.
    if (!ai && systemEvidence.length === 0) {
      return jsonError(503, "Chưa phân tích được nội dung lúc này, vui lòng thử lại.");
    }

    const outcome = finalizeAnalysis(redaction.text, ai?.raw ?? WITHOUT_AI, KNOWLEDGE_IDS, systemEvidence);
    if (!outcome.ok) {
      // Chỉ ghi lỗi khuôn, không ghi nội dung người dùng.
      console.error("[analyze] finalize failed:", outcome.error);
      return jsonError(502, "AI trả kết quả không hợp lệ, vui lòng thử lại.");
    }

    const response: AnalyzeResponse = {
      result: outcome.result,
      downgraded: outcome.downgraded,
      raisedBySystem: ai !== null && outcome.raisedBySystem,
      droppedEvidence: outcome.droppedEvidence,
      redactedCount: totalRedactions(redaction.counts),
      checkedLinks: inspected.checkedLinks,
      aiModel: ai?.model ?? null,
      safeBrowsing: google.status,
    };
    return Response.json(response, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[analyze] unexpected error:", err instanceof Error ? err.name : "unknown");
    return jsonError(500, "Có lỗi khi phân tích, vui lòng thử lại.");
  }
}
