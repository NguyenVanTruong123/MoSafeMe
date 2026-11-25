import { parse } from "tldts";
import { normalizeContent } from "./normalize";
import type { Evidence } from "./schema";
import { findOfficialBrand } from "./url/brands";
import { extractUrls } from "./url/extract";

/** Một link trong vùng bôi đen: chữ người đọc thấy và địa chỉ thật khi bấm. */
export type LinkTarget = { text: string; href: string };

const SOURCE_NAME = "ScamLens VN: so chữ hiển thị với địa chỉ thật";

/** Trang trung gian của nền tảng lớn bọc link ngoài; cần lấy địa chỉ đích để so. */
const WRAPPERS: readonly { host: RegExp; path: string; param: string }[] = [
  { host: /^lm?\.facebook\.com$/, path: "/l.php", param: "u" },
  { host: /^(?:www\.)?google\.com(?:\.vn)?$/, path: "/url", param: "q" },
];

export function unwrapRedirect(href: string): string {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return href;
  }
  const wrapper = WRAPPERS.find((w) => w.host.test(url.hostname) && url.pathname === w.path);
  const target = wrapper ? url.searchParams.get(wrapper.param) : null;
  return target && /^https?:\/\//i.test(target) ? target : href;
}

/**
 * Chữ hiển thị là một địa chỉ nhưng bấm vào lại sang tên miền khác.
 * Mạo tên miền chính thức của thương hiệu là bằng chứng mạnh; các trường hợp khác
 * (bản tin hay dùng link theo dõi) chỉ là dấu hiệu phụ.
 */
export function evidenceFromLinkTargets(targets: readonly LinkTarget[], checkedAt: string): Evidence[] {
  const evidence: Evidence[] = [];
  const seen = new Set<string>();

  for (const target of targets) {
    if (!/^https?:\/\//i.test(target.href)) continue;
    const real = parse(unwrapRedirect(target.href));
    if (!real.hostname) continue;
    const realDomain = real.domain ?? real.hostname;

    for (const shown of extractUrls(normalizeContent(target.text).text)) {
      const shownDomain = parse(shown.url).domain ?? shown.hostname;
      if (shownDomain === realDomain) continue;

      const reason = `Chữ hiển thị là "${shown.hostname}" nhưng bấm vào sẽ tới "${real.hostname}".`;
      if (seen.has(reason)) continue;
      seen.add(reason);

      const item: Evidence = { level: "verified", reason, source: { name: SOURCE_NAME, checkedAt } };
      if (!findOfficialBrand(shown.hostname)) item.weight = "supporting";
      evidence.push(item);
    }
  }
  return evidence;
}
