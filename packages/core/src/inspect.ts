import { evidenceFromLinks } from "./link-evidence";
import { evidenceFromLinkTargets, unwrapRedirect, type LinkTarget } from "./link-target";
import { normalizeContent } from "./normalize";
import type { Evidence } from "./schema";
import { extractUrls } from "./url/extract";

const SOURCE_NAME = "ScamLens VN: kiểm tra cách viết";

export type InspectedInput = {
  /** Văn bản đã làm sạch: đem che dữ liệu rồi gửi AI. */
  contentText: string;
  /** Văn bản để tra link: bản đã làm sạch cộng địa chỉ thật của các link được bôi đen. */
  linkText: string;
  evidence: Evidence[];
  checkedLinks: number;
};

function obfuscationEvidence(reason: string, checkedAt: string): Evidence {
  // Chỉ là dấu hiệu phụ: bài cảnh báo lừa đảo cũng hay viết "[.]" để người đọc khỏi bấm nhầm.
  return { level: "verified", weight: "supporting", reason, source: { name: SOURCE_NAME, checkedAt } };
}

/**
 * Bước bóc tách trước khi phân tích: làm sạch cách viết né, kiểm tra tên miền,
 * so chữ hiển thị với địa chỉ thật của link. Không gọi mạng.
 */
export function inspectInput(text: string, targets: readonly LinkTarget[], checkedAt: string): InspectedInput {
  const normalized = normalizeContent(text);
  // Link bọc của nền tảng (l.facebook.com…) được gỡ để kiểm tra đúng đích.
  const hrefs = targets.map((t) => unwrapRedirect(t.href)).filter((h) => /^https?:\/\//i.test(h));
  const linkText = [normalized.text, ...hrefs].join("\n");

  const links = evidenceFromLinks(linkText, checkedAt);
  const evidence = [...evidenceFromLinkTargets(targets, checkedAt), ...links.evidence];

  const hasLink = extractUrls(normalized.text).length > 0;
  if (hasLink && normalized.tricks.includes("disguised_link")) {
    evidence.push(obfuscationEvidence("Đường link được viết biến dạng, có thể để né bộ lọc.", checkedAt));
  }
  if (normalized.tricks.includes("hidden_characters")) {
    evidence.push(obfuscationEvidence("Đoạn văn có ký tự ẩn chen giữa chữ, có thể để né bộ lọc.", checkedAt));
  }

  return { contentText: normalized.text, linkText, evidence, checkedLinks: links.checkedLinks };
}
