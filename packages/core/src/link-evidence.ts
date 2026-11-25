import type { Evidence } from "./schema";
import { BRANDS } from "./url/brands";
import { analyzeUrl, type UrlSignal } from "./url/analyze";
import { extractUrls } from "./url/extract";

/** Giới hạn số bằng chứng từ link, để kết quả không bị ngập khi tin nhắn có nhiều link. */
const MAX_LINK_EVIDENCE = 8;

const SOURCE_NAME = "ScamLens VN: phân tích tên miền";

export type LinkEvidenceResult = {
  evidence: Evidence[];
  /** Số link đã kiểm tra (kể cả link không có dấu hiệu gì). */
  checkedLinks: number;
};

function officialHint(brandId: string | undefined): string {
  const brand = BRANDS.find((b) => b.id === brandId);
  if (!brand) return "";
  return ` Tên miền chính thức: ${brand.officialDomains.join(", ")}.`;
}

function toEvidence(signal: UrlSignal, checkedAt: string): Evidence {
  const evidence: Evidence = {
    level: "verified",
    reason: `${signal.detail}.${signal.strength === "strong" ? officialHint(signal.brandId) : ""}`,
    source: { name: SOURCE_NAME, checkedAt },
  };
  if (signal.strength === "weak") evidence.weight = "supporting";
  return evidence;
}

/**
 * Tìm và kiểm tra các link trong văn bản (không gọi mạng), đổi tín hiệu thành bằng chứng.
 * - Tín hiệu mạnh (giả mạo thương hiệu, trộn bảng chữ cái...) → bằng chứng verified đầy đủ.
 * - Tín hiệu yếu (đuôi tên miền hay bị lạm dụng, link rút gọn...) → verified loại hỗ trợ.
 * - Tên miền chính thức không thành bằng chứng: không bao giờ kết luận một link là an toàn.
 */
export function evidenceFromLinks(text: string, checkedAt: string): LinkEvidenceResult {
  const links = extractUrls(text);
  const strong: Evidence[] = [];
  const weak: Evidence[] = [];
  const seen = new Set<string>();

  for (const link of links) {
    let signals: UrlSignal[];
    try {
      // Dùng đoạn chữ gốc: `link.url` đã tự thêm "http://" nên sẽ báo nhầm "không dùng HTTPS".
      signals = analyzeUrl(link.raw).signals;
    } catch {
      continue; // Link không phân tích được thì bỏ qua, không làm hỏng cả kết quả.
    }
    for (const signal of signals) {
      if (signal.strength === "info") continue;
      const ev = toEvidence(signal, checkedAt);
      if (seen.has(ev.reason)) continue;
      seen.add(ev.reason);
      (signal.strength === "strong" ? strong : weak).push(ev);
    }
  }

  return { evidence: [...strong, ...weak].slice(0, MAX_LINK_EVIDENCE), checkedLinks: links.length };
}
