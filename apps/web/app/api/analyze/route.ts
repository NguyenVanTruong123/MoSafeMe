import {
  checkSafeBrowsing,
  createDomainAgeChecker,
  finalizeAnalysis,
  inspectDestinations,
  inspectInput,
  KNOWLEDGE_IDS,
  redactSensitive,
  totalRedactions,
  uniqueEvidence,
  type SafeBrowsingResult,
} from "@scamlens/core";
import { AnalyzeRequestSchema, type AnalyzeResponse } from "@/lib/api-contract";
import { analyzeContent, type ContentAnalysis } from "@/lib/ai/analyze-content";
import { requestHop } from "@/lib/net/safe-hop";
import { clientIp, readSessionUses, SESSION_LIMIT, sessionCookie, takeIpSlot } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function jsonError(status: number, error: string, extra: Record<string, string> = {}): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store", ...extra } });
}

function sessionLimitError(): Response {
  return Response.json(
    { error: `Bạn đã dùng hết ${SESSION_LIMIT} lượt kiểm tra của phiên này.`, code: "session_limit" },
    { status: 429, headers: { "Cache-Control": "no-store" } },
  );
}

/** Tạo một lần để nhớ danh bạ RDAP giữa các yêu cầu. */
const checkDomainAge = createDomainAgeChecker();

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

/** Đi theo link tìm đích thật, rồi tra cả link gốc lẫn đích với Google và RDAP. */
async function checkLinks(linkText: string, checkedAt: string) {
  const destinations = await inspectDestinations(linkText, requestHop, checkedAt);
  const [google, domainAge] = await Promise.all([
    lookupSafeBrowsing(destinations.lookupText, checkedAt),
    checkDomainAge(destinations.lookupText, checkedAt),
  ]);
  return { destinations, google, domainAge };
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
 * 0. Kiểm tra đầu vào và giới hạn lượt theo phiên, theo IP.
 * 1. Làm sạch cách viết né và bóc tách link; che dữ liệu nhạy cảm, AI chỉ nhận bản đã che.
 * 2. Song song: AI đọc nội dung; code phân tích tên miền, đi theo link tìm đích rồi tra
 *    Google Safe Browsing (chỉ nhận các link).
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

  // Chỉ yêu cầu hợp lệ mới tốn lượt; lượt đã gọi tính cả khi AI lỗi vì vẫn tốn chi phí.
  const uses = readSessionUses(request);
  if (uses >= SESSION_LIMIT) return sessionLimitError();
  const waitSeconds = takeIpSlot(clientIp(request));
  if (waitSeconds !== null) {
    const minutes = Math.ceil(waitSeconds / 60);
    return jsonError(429, `Mạng của bạn đã kiểm tra quá nhiều lần. Thử lại sau khoảng ${minutes} phút.`, {
      "Retry-After": String(waitSeconds),
    });
  }
  const cookie = { "Set-Cookie": sessionCookie(uses + 1) };

  try {
    const checkedAt = new Date().toISOString();
    const inspected = inspectInput(text, links, checkedAt);
    const redaction = redactSensitive(inspected.contentText);
    const [ai, { destinations, google, domainAge }] = await Promise.all([
      tryAnalyzeContent(redaction.text),
      checkLinks(inspected.linkText, checkedAt),
    ]);
    const systemEvidence = uniqueEvidence([
      ...google.evidence,
      ...inspected.evidence,
      ...destinations.evidence,
      ...domainAge,
    ]);
    // Không có AI lẫn bằng chứng thì báo lỗi, tránh hiển thị "chưa thấy dấu hiệu" khi chưa đọc nội dung.
    if (!ai && systemEvidence.length === 0) {
      return jsonError(503, "Chưa phân tích được nội dung lúc này, vui lòng thử lại.", cookie);
    }

    const outcome = finalizeAnalysis(redaction.text, ai?.raw ?? WITHOUT_AI, KNOWLEDGE_IDS, systemEvidence);
    if (!outcome.ok) {
      // Chỉ ghi lỗi khuôn, không ghi nội dung người dùng.
      console.error("[analyze] finalize failed:", outcome.error);
      return jsonError(502, "AI trả kết quả không hợp lệ, vui lòng thử lại.", cookie);
    }

    const response: AnalyzeResponse = {
      result: outcome.result,
      downgraded: outcome.downgraded,
      raisedBySystem: ai !== null && outcome.raisedBySystem,
      droppedEvidence: outcome.droppedEvidence,
      redactedCount: totalRedactions(redaction.counts),
      checkedLinks: inspected.checkedLinks,
      visitedLinks: destinations.visitedLinks,
      aiModel: ai?.model ?? null,
      safeBrowsing: google.status,
      remainingUses: SESSION_LIMIT - uses - 1,
    };
    return Response.json(response, { headers: { "Cache-Control": "no-store", ...cookie } });
  } catch (err) {
    console.error("[analyze] unexpected error:", err instanceof Error ? err.name : "unknown");
    return jsonError(500, "Có lỗi khi phân tích, vui lòng thử lại.", cookie);
  }
}
