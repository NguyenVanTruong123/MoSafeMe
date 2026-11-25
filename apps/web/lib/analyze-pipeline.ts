import {
  buildLinkContext,
  checkSafeBrowsing,
  createDomainAgeChecker,
  finalizeAnalysis,
  inspectDestinations,
  inspectInput,
  inspectPage,
  KNOWLEDGE_IDS,
  redactSensitive,
  totalRedactions,
  uniqueEvidence,
  type LinkContext,
  type SafeBrowsingResult,
} from "@scamlens/core";
import { analyzeContent, type ContentAnalysis } from "./ai/analyze-content";
import type { AnalyzeRequest, StreamEvent } from "./api-contract";
import { requestHop } from "./net/safe-hop";

/** Tạo một lần để nhớ danh bạ RDAP giữa các yêu cầu. */
const checkDomainAge = createDomainAgeChecker();

/** Chỉ ghi loại lỗi và mã HTTP; thông báo lỗi của SDK có thể chứa nội dung người dùng. */
function describeError(err: unknown): string {
  if (!(err instanceof Error)) return "unknown";
  const status = "statusCode" in err && typeof err.statusCode === "number" ? ` HTTP ${err.statusCode}` : "";
  return `${err.name}${status}`;
}

async function tryAnalyzeContent(redactedText: string, links: LinkContext): Promise<ContentAnalysis | null> {
  try {
    return await analyzeContent(redactedText, links);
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
export async function checkLinks(linkText: string, checkedAt: string) {
  const destinations = await inspectDestinations(linkText, requestHop, checkedAt);
  const [google, domainAge] = await Promise.all([
    lookupSafeBrowsing(destinations.lookupText, checkedAt),
    checkDomainAge(destinations.lookupText, checkedAt),
  ]);
  return { destinations, google, domainAge };
}

/** Trang đang xem chỉ được phân tích tên miền, tra Google và ngày đăng ký; không truy cập. */
function checkPage(pageHost: string, checkedAt: string) {
  return inspectPage(pageHost, checkedAt, [
    async (url, at) => (await lookupSafeBrowsing(url, at)).evidence,
    checkDomainAge,
  ]);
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
 * 2. Song song: AI đọc nội dung; code phân tích tên miền, đi theo link tìm đích rồi tra
 *    Google Safe Browsing (chỉ nhận các link) và ngày đăng ký tên miền.
 * 3. Gộp và áp quy tắc bằng chứng; trích dẫn của AI được đối chiếu với bản đã che.
 *
 * `emit` nhận bằng chứng do code đo được ngay khi có, rồi tới kết quả cuối hoặc lỗi.
 */
export async function runAnalysis(
  { text, links = [], pageHost = "" }: AnalyzeRequest,
  remainingUses: number,
  emit: (event: StreamEvent) => void,
): Promise<void> {
  const checkedAt = new Date().toISOString();
  const inspected = inspectInput(text, links, checkedAt);
  const redaction = redactSensitive(inspected.contentText);
  const emitPartial = (evidence: typeof inspected.evidence) => {
    if (evidence.length > 0) emit({ type: "partial", evidence });
  };
  emitPartial(inspected.evidence);

  let aiFinished = false;
  const page = checkPage(pageHost, checkedAt);
  const [ai, system] = await Promise.all([
    tryAnalyzeContent(redaction.text, buildLinkContext(inspected.linkText, links)).finally(() => {
      aiFinished = true;
    }),
    Promise.all([checkLinks(inspected.linkText, checkedAt), page]).then(([{ destinations, google, domainAge }, onPage]) => {
      const evidence = uniqueEvidence([
        ...onPage,
        ...google.evidence,
        ...inspected.evidence,
        ...destinations.evidence,
        ...domainAge,
      ]);
      // AI xong trước thì kết quả cuối đến ngay, không cần gửi bản tạm.
      if (!aiFinished) emitPartial(evidence);
      return { evidence, google, visitedLinks: destinations.visitedLinks };
    }),
  ]);

  // Không có AI lẫn bằng chứng thì báo lỗi, tránh hiển thị "chưa thấy dấu hiệu" khi chưa đọc nội dung.
  if (!ai && system.evidence.length === 0) {
    return emit({ type: "error", error: "Chưa phân tích được nội dung lúc này, vui lòng thử lại." });
  }

  const outcome = finalizeAnalysis(redaction.text, ai?.raw ?? WITHOUT_AI, KNOWLEDGE_IDS, system.evidence);
  if (!outcome.ok) {
    // Chỉ ghi lỗi khuôn, không ghi nội dung người dùng.
    console.error("[analyze] finalize failed:", outcome.error);
    return emit({ type: "error", error: "AI trả kết quả không hợp lệ, vui lòng thử lại." });
  }

  emit({
    type: "result",
    response: {
      result: outcome.result,
      downgraded: outcome.downgraded,
      raisedBySystem: ai !== null && outcome.raisedBySystem,
      droppedEvidence: outcome.droppedEvidence,
      redactedCount: totalRedactions(redaction.counts),
      checkedLinks: inspected.checkedLinks,
      visitedLinks: system.visitedLinks,
      aiModel: ai?.model ?? null,
      safeBrowsing: system.google.status,
      remainingUses,
    },
  });
}
