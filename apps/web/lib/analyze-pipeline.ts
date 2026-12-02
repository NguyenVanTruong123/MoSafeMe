import {
  applyRules,
  checkSafeBrowsing,
  collectFacts,
  composeResult,
  createDomainAgeChecker,
  DEMO_WARNED_ACCOUNTS,
  DEMO_WARNED_PHONES,
  hitsToEvidence,
  inspectDestinations,
  verifyLabels,
  type FactLookups,
  type SafeBrowsingResult,
  type VerifiedLabels,
} from "@scamlens/core";
import { LabelFormatError, labelContent, type ContentLabels } from "./ai/label-content";
import type { AnalyzeRequest, StreamEvent } from "./api-contract";
import { DEV_LOG_ENABLED, writeDevLog } from "./dev-log";
import { requestHop } from "./net/safe-hop";

/** Tạo một lần để nhớ danh bạ RDAP giữa các yêu cầu. */
const checkDomainAge = createDomainAgeChecker();

/** Chỉ ghi loại lỗi và mã HTTP; thông báo lỗi của SDK có thể chứa nội dung người dùng. */
function describeError(err: unknown): string {
  if (!(err instanceof Error)) return "unknown";
  const status = "statusCode" in err && typeof err.statusCode === "number" ? ` HTTP ${err.statusCode}` : "";
  return `${err.name}${status}`;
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

/** Đi theo link tìm đích thật, rồi tra cả link gốc lẫn đích với Google và RDAP (dùng cho khung chat). */
export async function checkLinks(linkText: string, checkedAt: string) {
  const destinations = await inspectDestinations(linkText, requestHop, checkedAt);
  const [google, domainAge] = await Promise.all([
    lookupSafeBrowsing(destinations.lookupText, checkedAt),
    checkDomainAge(destinations.lookupText, checkedAt),
  ]);
  return { destinations, google, domainAge };
}

function lookupsFor(checkedAt: string): FactLookups {
  return {
    requestHop,
    google: (text) => lookupSafeBrowsing(text, checkedAt),
    domainAge: (text) => checkDomainAge(text, checkedAt),
    // Dữ liệu minh hoạ; khi triển khai thay bằng danh sách được phép dùng.
    warnedPhones: DEMO_WARNED_PHONES,
    warnedAccounts: DEMO_WARNED_ACCOUNTS,
  };
}

type LabelAttempt = { ai: ContentLabels | null; error: string | null; rawText: string | null };

async function tryLabel(facts: Parameters<typeof labelContent>[0]): Promise<LabelAttempt> {
  try {
    const ai = await labelContent(facts);
    return { ai, error: null, rawText: ai.rawText };
  } catch (err) {
    const error = describeError(err);
    console.error("[analyze] AI failed:", error);
    return { ai: null, error, rawText: err instanceof LabelFormatError ? err.rawText : null };
  }
}

/**
 * Luồng chung trong LUONG_VA_LUAT.md:
 * 1. Các nhánh (link, trang đang xem, email, số điện thoại, tài khoản) ghi phiếu bằng code.
 *    Luật không cần AI được áp ngay và gửi trước dạng kết quả tạm.
 * 2. Gộp phiếu + bài đã che, gọi AI MỘT lần để lấy nhãn và câu trích.
 * 3. Code kiểm câu trích, sai thì bỏ; áp luật từng nhánh; mức chung = mức cao nhất.
 * AI lỗi: luật không cần AI vẫn chạy; không luật nào khớp thì báo lỗi, không hiện "chưa thấy dấu hiệu".
 */
export async function runAnalysis(
  input: AnalyzeRequest,
  remainingUses: number,
  emit: (event: StreamEvent) => void,
  client = "web",
): Promise<void> {
  const { text, links = [], pageHost = "", qrAccount } = input;
  const started = Date.now();
  const checkedAt = new Date().toISOString();
  // Chỉ khi chạy dev: ghi lại toàn bộ lượt kiểm tra để xem lại và cải thiện luật.
  const log: Record<string, unknown> = DEV_LOG_ENABLED ? { at: checkedAt, client, input } : {};
  const finish = (result: Record<string, unknown>) => {
    if (DEV_LOG_ENABLED) writeDevLog({ ...log, ...result, ms: { ...(log.ms as object), total: Date.now() - started } });
  };

  const facts = await collectFacts({ text, links, pageHost, qrAccount: qrAccount ?? null }, lookupsFor(checkedAt), checkedAt);
  if (DEV_LOG_ENABLED) Object.assign(log, { facts, ms: { facts: Date.now() - started } });

  const machineOnly = applyRules(facts, null, DEMO_WARNED_PHONES.isDemo);
  if (machineOnly.hits.length > 0) emit({ type: "partial", evidence: hitsToEvidence(machineOnly.hits) });

  const aiStarted = Date.now();
  const attempt = await tryLabel(facts);
  const ai = attempt.ai;
  const labels: VerifiedLabels | null = ai ? verifyLabels(ai.labels, facts) : null;
  const outcome = ai ? applyRules(facts, labels, DEMO_WARNED_PHONES.isDemo) : machineOnly;
  if (DEV_LOG_ENABLED) {
    Object.assign(log, {
      ai: { model: ai?.model ?? null, error: attempt.error, rawText: attempt.rawText, labels: ai?.labels ?? null },
      verifiedLabels: labels,
    });
    (log.ms as Record<string, number>).ai = Date.now() - aiStarted;
  }

  if (outcome.incomplete) {
    const error = "Chưa phân tích xong nội dung lúc này, vui lòng thử lại.";
    finish({ error, outcome });
    return emit({ type: "error", error });
  }

  const result = composeResult(outcome, labels);
  finish({ level: outcome.level, codes: [...new Set(outcome.hits.map((h) => h.code))], result, checks: outcome.groups });
  emit({
    type: "result",
    response: {
      result,
      checks: outcome.groups,
      droppedLabels: labels?.dropped ?? 0,
      redactedCount: facts.redactedCount,
      checkedLinks: facts.links.length,
      visitedLinks: facts.visitedLinks,
      aiModel: ai?.model ?? null,
      safeBrowsing: facts.googleStatus,
      remainingUses,
    },
  });
}
