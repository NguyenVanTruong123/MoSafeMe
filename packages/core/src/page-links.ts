import { getDomain, parse } from "tldts";
import { unwrapRedirect, type LinkTarget } from "./link-target";
import { normalizeContent } from "./normalize";
import type { Evidence } from "./schema";
import { analyzeUrl } from "./url/analyze";
import { extractUrls } from "./url/extract";

const SOURCE_NAME = "ScamLens VN: phân tích địa chỉ trang đang xem";
const HTTP_SCHEME_RE = /^https?:\/\//i;
const FORBIDDEN_HOST_CHARS_RE = /[\s/?@#:\\]/;

/** Các tên miền thuộc cùng một chủ sở hữu, coi là nội bộ với nhau khi lọc link trên trang. */
const SAME_OWNER_GROUPS: readonly (readonly string[])[] = [
  ["facebook.com", "fb.com", "fb.watch", "messenger.com"],
];

const DOMAIN_OWNER_GROUP = new Map<string, string>(
  SAME_OWNER_GROUPS.flatMap((group) => {
    const canonical = group[0];
    if (!canonical) return [];
    return group.map((domain) => [domain, canonical] as const);
  }),
);

function isValidHttpUrl(raw: string): boolean {
  if (!HTTP_SCHEME_RE.test(raw)) return false;
  try {
    const parsed = new URL(raw);
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

function getDomainKey(url: string): string | null {
  const domain = getDomain(url, { allowPrivateDomains: true });
  if (domain) {
    const lower = domain.toLowerCase();
    return DOMAIN_OWNER_GROUP.get(lower) ?? lower;
  }
  const hostname = parse(url).hostname;
  if (!hostname) return null;
  const lower = hostname.toLowerCase();
  return DOMAIN_OWNER_GROUP.get(lower) ?? lower;
}

/** Khớp đúng cách nhận biết chữ hiển thị lệch tên miền đích của `evidenceFromLinkTargets`. */
function hasShownDomainMismatch(text: string, realDomain: string): boolean {
  for (const shown of extractUrls(normalizeContent(text).text)) {
    const shownDomain = parse(shown.url).domain ?? shown.hostname;
    if (shownDomain !== realDomain) return true;
  }
  return false;
}

/**
 * Lọc bỏ link nội bộ cùng trang (tên người dùng, giờ đăng, bình luận...) trước khi gửi kiểm tra.
 * Vẫn giữ lại link chuyển hướng ra ngoài, link khác trang, và link có chữ hiển thị lệch đích thật.
 */
export function filterPageLinks(
  targets: readonly LinkTarget[],
  pageUrl: string,
): { links: LinkTarget[]; skipped: number } {
  const pageKey = isValidHttpUrl(pageUrl) ? getDomainKey(pageUrl) : null;
  const links: LinkTarget[] = [];
  const skippedHrefs = new Set<string>();

  for (const target of targets) {
    if (!HTTP_SCHEME_RE.test(target.href)) continue;

    if (!pageKey) {
      links.push(target);
      continue;
    }

    const unwrapped = unwrapRedirect(target.href);
    const real = parse(unwrapped);
    if (!real.hostname) continue;

    const realDomain = real.domain ?? real.hostname;
    if (hasShownDomainMismatch(target.text, realDomain)) {
      links.push(target);
      continue;
    }

    const targetKey = getDomainKey(unwrapped);
    if (targetKey !== null && targetKey === pageKey) {
      skippedHrefs.add(target.href);
      continue;
    }

    links.push(target);
  }

  return { links, skipped: skippedHrefs.size };
}

/**
 * Chuyển hostname trang đang xem thành URL tối thiểu để phân tích tên miền.
 * Trả null với localhost, địa chỉ IP, tên nội bộ hoặc chuỗi chứa đường dẫn/ký tự lạ.
 */
export function pageUrlForCheck(host: string): string | null {
  if (host.length === 0 || FORBIDDEN_HOST_CHARS_RE.test(host)) return null;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(`http://${host}/`);
  } catch {
    return null;
  }

  if (
    parsedUrl.hostname.length === 0 ||
    parsedUrl.username !== "" ||
    parsedUrl.password !== "" ||
    parsedUrl.port !== "" ||
    parsedUrl.pathname !== "/" ||
    parsedUrl.search !== "" ||
    parsedUrl.hash !== ""
  ) {
    return null;
  }

  const parsedTld = parse(parsedUrl.href);
  if (parsedTld.isIcann !== true || parsedTld.isIp === true || parsedTld.domain === null) {
    return null;
  }

  return `http://${parsedUrl.hostname}/`;
}

/**
 * Tạo bằng chứng mạnh nếu địa chỉ trang đang xem có dấu hiệu giả mạo thương hiệu hoặc trộn bảng chữ cái.
 */
export function evidenceFromPageHost(host: string, checkedAt: string): Evidence[] {
  const url = pageUrlForCheck(host);
  if (!url) return [];

  let analysis: ReturnType<typeof analyzeUrl>;
  try {
    analysis = analyzeUrl(url);
  } catch {
    return [];
  }

  if (analysis.officialBrandId) return [];

  const evidence: Evidence[] = [];
  const seen = new Set<string>();

  for (const signal of analysis.signals) {
    if (signal.strength !== "strong") continue;
    const detail = signal.detail.endsWith(".") ? signal.detail : `${signal.detail}.`;
    const reason = `Trang bạn đang xem: ${detail}`;
    if (seen.has(reason)) continue;
    seen.add(reason);

    evidence.push({
      level: "verified",
      reason,
      source: { name: SOURCE_NAME, checkedAt },
    });
  }

  return evidence;
}
