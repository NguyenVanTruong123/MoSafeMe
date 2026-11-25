import { evidenceFromLinks } from "./link-evidence";
import { evidenceFromRedirects, followLinks, redirectDestinations, type RequestHop } from "./redirects";
import type { Evidence } from "./schema";

export type FollowedLinks = {
  /** Bằng chứng từ chuyển hướng và từ phân tích tên miền của đích cuối. */
  evidence: Evidence[];
  /** Văn bản ban đầu cộng các đích cuối, để tra danh sách lừa đảo. */
  lookupText: string;
  /** Số link máy chủ đã truy cập. */
  visitedLinks: number;
};

/** Đi theo link để tìm đích thật rồi kiểm tra luôn đích đó. */
export async function inspectDestinations(
  linkText: string,
  requestHop: RequestHop,
  checkedAt: string,
): Promise<FollowedLinks> {
  const results = await followLinks(linkText, requestHop);
  const destinations = redirectDestinations(results);
  const onDestinations = destinations.length > 0 ? evidenceFromLinks(destinations.join("\n"), checkedAt).evidence : [];
  return {
    evidence: [...onDestinations, ...evidenceFromRedirects(results, checkedAt)],
    lookupText: [linkText, ...destinations].join("\n"),
    visitedLinks: results.length,
  };
}

/** Bỏ bằng chứng trùng lý do (đích cuối có thể chính là một link đã có trong tin). */
export function uniqueEvidence(evidence: readonly Evidence[]): Evidence[] {
  return [...new Map(evidence.map((e) => [e.reason, e])).values()];
}
