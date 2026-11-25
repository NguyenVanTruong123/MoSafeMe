import { evidenceFromLinkTargets, type LinkTarget } from "./link-target";
import { analyzeUrl } from "./url/analyze";
import { BRANDS } from "./url/brands";
import { extractUrls } from "./url/extract";

/** Kết quả kiểm tra link mà code đo được ngay (không gọi mạng), đưa cho AI để khỏi đoán. */
export type LinkContext = {
  /** Mỗi dòng một sự thật về một tên miền; không chứa đường dẫn hay tham số. */
  facts: string[];
  /** Có link và MỌI link (kể cả địa chỉ thật sau chữ bấm được) đều thuộc tên miền chính thức. */
  allOfficial: boolean;
};

export const NO_LINKS: LinkContext = { facts: [], allOfficial: false };

const MAX_FACTS = 8;

function describeHost(url: string): { fact: string; official: boolean } {
  const { unicodeHostname, officialBrandId, signals } = analyzeUrl(url);
  const brand = BRANDS.find((b) => b.id === officialBrandId);
  // Tên miền chính thức nhưng kèm thủ đoạn che giấu thì không coi là chính thức.
  if (brand && !signals.some((s) => s.strength === "strong")) {
    return { fact: `${unicodeHostname}: tên miền chính thức của ${brand.name}`, official: true };
  }
  const strong = signals.find((s) => s.strength === "strong");
  return {
    fact: strong ? strong.detail : `${unicodeHostname}: không có trong danh sách tên miền chính thức đã biết`,
    official: false,
  };
}

/** `linkText` là văn bản đã làm sạch kèm địa chỉ thật của các link (xem `inspectInput`). */
export function buildLinkContext(linkText: string, targets: readonly LinkTarget[]): LinkContext {
  const hosts = extractUrls(linkText).flatMap((link) => {
    try {
      return [describeHost(link.raw)];
    } catch {
      return [];
    }
  });
  const mismatches = evidenceFromLinkTargets(targets, "").map((e) => e.reason);
  return {
    facts: [...new Set([...mismatches, ...hosts.map((h) => h.fact)])].slice(0, MAX_FACTS),
    allOfficial: mismatches.length === 0 && hosts.length > 0 && hosts.every((h) => h.official),
  };
}
