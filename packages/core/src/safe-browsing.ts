import { redactSensitive, totalRedactions } from "./redact";
import { decodeSearchUrlsResponse } from "./safe-browsing-proto";
import type { Evidence } from "./schema";
import { extractUrls } from "./url/extract";

/** Google Safe Browsing v5, phương thức urls.search (chỉ cho mục đích phi thương mại). */
const ENDPOINT = "https://safebrowsing.googleapis.com/v5/urls:search";
/** Điều khoản của Google yêu cầu ghi nguồn bằng đúng câu này, kèm link. */
export const GOOGLE_ADVISORY_NAME = "Advisory provided by Google";
export const GOOGLE_ADVISORY_URL = "https://developers.google.com/safe-browsing/v4/advisory";
const DEFAULT_TIMEOUT_MS = 4000;

const THREAT_LABELS: Record<string, string> = {
  SOCIAL_ENGINEERING: "trang lừa đảo (phishing)",
  MALWARE: "trang phát tán mã độc",
  UNWANTED_SOFTWARE: "trang phát tán phần mềm không mong muốn",
  POTENTIALLY_HARMFUL_APPLICATION: "trang phát tán ứng dụng có thể gây hại",
};

export type SafeBrowsingResult =
  | { status: "checked"; evidence: Evidence[] }
  | { status: "unavailable"; evidence: []; error: string }
  | { status: "no_links"; evidence: [] };

/**
 * Bỏ phần không cần gửi cho Google: tài khoản trong URL, phần sau dấu #,
 * và cả phần truy vấn nếu trong đó có số điện thoại, mã OTP...
 */
export function toLookupUrl(url: string): string {
  const u = new URL(url);
  u.username = "";
  u.password = "";
  u.hash = "";
  let query = u.search;
  try {
    query = decodeURIComponent(u.search);
  } catch {
    // Mã hoá hỏng: kiểm tra trên chuỗi gốc.
  }
  if (totalRedactions(redactSensitive(query).counts) > 0) u.search = "";
  return u.toString();
}

function toEvidence(url: string, threatTypes: readonly string[], checkedAt: string): Evidence {
  const labels = [...new Set(threatTypes.map((t) => THREAT_LABELS[t] ?? "trang có thể gây hại"))];
  return {
    level: "verified",
    reason: `Google Safe Browsing nghi ngờ địa chỉ ${url} là ${labels.join(", ")}.`,
    source: { name: GOOGLE_ADVISORY_NAME, url: GOOGLE_ADVISORY_URL, checkedAt },
  };
}

export type SafeBrowsingOptions = {
  apiKey: string;
  checkedAt: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
};

/**
 * Hỏi Google về các link trong văn bản. Không có kết quả khớp thì không sinh bằng chứng:
 * Google chưa biết không có nghĩa là an toàn. Lỗi mạng không làm hỏng cả lần phân tích.
 * Thông báo lỗi không chứa URL của người dùng hay API key.
 */
export async function checkSafeBrowsing(text: string, options: SafeBrowsingOptions): Promise<SafeBrowsingResult> {
  const links = extractUrls(text);
  if (links.length === 0) return { status: "no_links", evidence: [] };

  const query = new URLSearchParams();
  for (const url of new Set(links.map((l) => toLookupUrl(l.url)))) query.append("urls", url);

  const unavailable = (error: string): SafeBrowsingResult => ({ status: "unavailable", evidence: [], error });
  try {
    const fetchFn = options.fetchFn ?? fetch;
    const res = await fetchFn(`${ENDPOINT}?${query.toString()}`, {
      headers: { "X-Goog-Api-Key": options.apiKey },
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
    if (!res.ok) return unavailable(`HTTP ${res.status}`);
    if (!res.headers.get("content-type")?.includes("protobuf")) return unavailable("sai định dạng");
    const threats = decodeSearchUrlsResponse(new Uint8Array(await res.arrayBuffer()));
    return {
      status: "checked",
      evidence: threats.map((t) => toEvidence(t.url, t.threatTypes, options.checkedAt)),
    };
  } catch (err) {
    return unavailable(err instanceof Error ? err.name : "unknown");
  }
}
