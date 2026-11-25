import { evidenceFromLinks, finalizeAnalysis, redactSensitive, totalRedactions } from "@scamlens/core";
import { AnalyzeRequestSchema, type AnalyzeResponse } from "@/lib/api-contract";
import { MOCK_KNOWLEDGE_IDS, mockAnalyze } from "@/lib/mock-model";

export const dynamic = "force-dynamic";

function jsonError(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Đường nhanh:
 * 1. Che dữ liệu nhạy cảm; AI chỉ nhận bản đã che.
 * 2. Song song: AI đọc nội dung, code kiểm tra các link (trên bản gốc, không rời máy chủ).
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
  const { text } = input.data;

  try {
    const redaction = redactSensitive(text);
    const checkedAt = new Date().toISOString();
    const [raw, links] = await Promise.all([
      mockAnalyze(redaction.text),
      Promise.resolve(evidenceFromLinks(text, checkedAt)),
    ]);

    const outcome = finalizeAnalysis(redaction.text, raw, MOCK_KNOWLEDGE_IDS, links.evidence);
    if (!outcome.ok) {
      // Chỉ ghi lỗi khuôn, không ghi nội dung người dùng.
      console.error("[analyze] finalize failed:", outcome.error);
      return jsonError(502, "AI trả kết quả không hợp lệ, vui lòng thử lại.");
    }

    const response: AnalyzeResponse = {
      result: outcome.result,
      downgraded: outcome.downgraded,
      raisedBySystem: outcome.raisedBySystem,
      droppedEvidence: outcome.droppedEvidence,
      redactedCount: totalRedactions(redaction.counts),
      checkedLinks: links.checkedLinks,
      mock: true,
    };
    return Response.json(response, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[analyze] unexpected error:", err instanceof Error ? err.name : "unknown");
    return jsonError(500, "Có lỗi khi phân tích, vui lòng thử lại.");
  }
}
