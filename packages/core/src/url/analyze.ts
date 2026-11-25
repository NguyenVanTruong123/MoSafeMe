import punycode from "punycode/";
import { parse } from "tldts";
import { BRANDS, findOfficialBrand, type Brand } from "./brands";
import { hasMixedScripts, toSkeleton } from "./confusables";

export type UrlSignalCode =
  | "official_domain"
  | "brand_lookalike"
  | "brand_in_subdomain_or_path"
  | "mixed_script"
  | "punycode"
  | "ip_host"
  | "risky_tld"
  | "url_shortener"
  | "no_https"
  | "userinfo_at"
  | "nonstandard_port"
  | "many_subdomains";

export type UrlSignal = {
  code: UrlSignalCode;
  strength: "strong" | "weak" | "info";
  detail: string;
  brandId?: string;
};

export type UrlAnalysis = {
  url: string;
  hostname: string;
  unicodeHostname: string;
  registrableDomain: string | null;
  officialBrandId?: string;
  signals: UrlSignal[];
};

const RISKY_TLDS = new Set([
  "top",
  "xyz",
  "click",
  "icu",
  "vip",
  "cyou",
  "shop",
  "online",
  "site",
  "live",
  "buzz",
  "monster",
  "rest",
  "sbs",
  "cfd",
  "lol",
  "quest",
  "bond",
  "cc",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
]);

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "cutt.ly",
  "rebrand.ly",
  "is.gd",
  "ow.ly",
  "shorturl.at",
  "tiny.cc",
  "s.id",
  "rb.gy",
  "t.ly",
  "t.co",
  "goo.gl",
]);

const EXPLICIT_HTTP_SCHEME_RE = /^https?:\/\//i;
const OTHER_SCHEME_RE = /^[a-z][a-z0-9+.-]*:\/\//i;
const NON_SLASH_SCHEME_RE = /^(?:javascript|data|mailto|tel|blob|about|file):/i;

/** Tính khoảng cách Levenshtein giữa hai chuỗi theo từng ký tự Unicode. */
function levenshtein(a: string, b: string): number {
  const aChars = [...a];
  const bChars = [...b];
  if (a === b) return 0;
  if (aChars.length === 0) return bChars.length;
  if (bChars.length === 0) return aChars.length;

  let prev = Array.from({ length: bChars.length + 1 }, (_, i) => i);
  let curr = new Array<number>(bChars.length + 1).fill(0);

  for (let i = 1; i <= aChars.length; i++) {
    curr[0] = i;
    const ca = aChars[i - 1];
    for (let j = 1; j <= bChars.length; j++) {
      const cost = ca === bChars[j - 1] ? 0 : 1;
      const del = (prev[j] ?? 0) + 1;
      const ins = (curr[j - 1] ?? 0) + 1;
      const sub = (prev[j - 1] ?? 0) + cost;
      curr[j] = Math.min(del, ins, sub);
    }
    [prev, curr] = [curr, prev];
  }

  return prev[bChars.length] ?? 0;
}

/** Kiểm tra một thương hiệu có khớp giả mạo (lookalike) với phần domain chính hay không. */
function isBrandLookalike(
  brand: Brand,
  collapsedSkeleton: string,
  tokens: readonly string[],
): boolean {
  for (const keyword of brand.keywords) {
    if (keyword.length >= 5 && collapsedSkeleton.includes(keyword)) {
      return true;
    }
    if (keyword.length < 5 && tokens.some((token) => token === keyword)) {
      return true;
    }

    // Tên ngắn (≤4) chỉ bắt khi trùng sau chuẩn hoá ký tự giả dạng: cho lệch 1 sẽ báo nhầm
    // từ thường ("memo" ~ "momo", "bid" ~ "bidv"). Tên dài mới cho lệch, để bắt lỗi gõ cố ý.
    const maxDistance = keyword.length >= 10 ? 2 : keyword.length >= 5 ? 1 : 0;
    if (maxDistance > 0) {
      for (const token of tokens) {
        if (token !== keyword && levenshtein(token, keyword) <= maxDistance) {
          return true;
        }
      }
    }
  }
  return false;
}

/** Từ khoá thương hiệu có xuất hiện trong một phần của URL (bản đã gộp hoặc các token) không. */
function containsBrandKeyword(brand: Brand, collapsed: string, tokens: readonly string[]): boolean {
  return brand.keywords.some((keyword) =>
    keyword.length >= 5 ? collapsed.includes(keyword) : tokens.some((token) => token === keyword),
  );
}

/** Chuẩn bị URL để parse và ghi nhận người dùng có ghi rõ scheme hay không. */
function parseInputUrl(rawUrl: string): {
  parsedUrl: URL;
  hasExplicitScheme: boolean;
} {
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) {
    throw new Error("URL không hợp lệ: chuỗi rỗng");
  }
  if (NON_SLASH_SCHEME_RE.test(trimmed)) {
    throw new Error("URL không hợp lệ: không hỗ trợ giao thức này");
  }

  const hasExplicitHttp = EXPLICIT_HTTP_SCHEME_RE.test(trimmed);
  if (!hasExplicitHttp && OTHER_SCHEME_RE.test(trimmed)) {
    throw new Error("URL không hợp lệ: chỉ hỗ trợ giao thức http hoặc https");
  }

  const target = hasExplicitHttp ? trimmed : `http://${trimmed}`;
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(target);
  } catch {
    throw new Error(`URL không hợp lệ: "${rawUrl}"`);
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("URL không hợp lệ: chỉ hỗ trợ giao thức http hoặc https");
  }
  if (!parsedUrl.hostname) {
    throw new Error("URL không hợp lệ: thiếu tên miền");
  }

  return { parsedUrl, hasExplicitScheme: hasExplicitHttp };
}

/** Phát các tín hiệu giả mạo thương hiệu hoặc lạm dụng tên thương hiệu trong subdomain/path. */
function collectBrandSignals(
  unicodeDomainWithoutSuffix: string | null,
  unicodeSubdomain: string,
  pathname: string,
  unicodeHostname: string,
): UrlSignal[] {
  const signals: UrlSignal[] = [];

  if (unicodeDomainWithoutSuffix) {
    const tokens = unicodeDomainWithoutSuffix
      .split(/[-.]+/)
      .filter(Boolean)
      .map(toSkeleton);
    const collapsedSkeleton = toSkeleton(unicodeDomainWithoutSuffix).replace(/[-.]/g, "");

    for (const brand of BRANDS) {
      if (isBrandLookalike(brand, collapsedSkeleton, tokens)) {
        signals.push({
          code: "brand_lookalike",
          strength: "strong",
          brandId: brand.id,
          detail: `Tên miền "${unicodeHostname}" có dấu hiệu giả mạo thương hiệu ${brand.name}`,
        });
      }
    }
  }

  const subdomainSkeleton = toSkeleton(unicodeSubdomain).replace(/[-.]/g, "");
  const subdomainTokens = unicodeSubdomain
    .split(/[-.]+/)
    .filter(Boolean)
    .map(toSkeleton);
  const pathnameLower = pathname.toLowerCase();
  const pathTokens = pathnameLower
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(toSkeleton);
  const pathCollapsed = pathTokens.join("");
  const alreadyLookalike = new Set(signals.map((s) => s.brandId));

  for (const brand of BRANDS) {
    if (alreadyLookalike.has(brand.id)) continue;
    // Tên thương hiệu nằm ở tên miền phụ (vcb.com.vn.secure.xyz) là thủ đoạn giả mạo rõ ràng.
    // Nằm ở đường dẫn thì có thể chỉ là bài viết nhắc tới thương hiệu, nên chỉ là tín hiệu phụ.
    if (containsBrandKeyword(brand, subdomainSkeleton, subdomainTokens)) {
      signals.push({
        code: "brand_in_subdomain_or_path",
        strength: "strong",
        brandId: brand.id,
        detail: `Tên miền phụ chứa tên ${brand.name} nhưng tên miền thật không phải của ${brand.name}`,
      });
    } else if (containsBrandKeyword(brand, pathCollapsed, pathTokens)) {
      signals.push({
        code: "brand_in_subdomain_or_path",
        strength: "weak",
        brandId: brand.id,
        detail: `Đường dẫn nhắc tới ${brand.name} trên một tên miền không phải của ${brand.name}`,
      });
    }
  }

  return signals;
}

/** Phát các tín hiệu kỹ thuật của URL (HTTP, userinfo, cổng lạ, IP, TLD rủi ro, rút gọn, subdomain). */
function collectTechnicalSignals(params: {
  parsedUrl: URL;
  hasExplicitScheme: boolean;
  hostname: string;
  unicodeHostname: string;
  isIp: boolean;
  publicSuffix: string | null;
  domain: string | null;
  subdomain: string | null;
  isOfficial: boolean;
}): UrlSignal[] {
  const {
    parsedUrl,
    hasExplicitScheme,
    hostname,
    unicodeHostname,
    isIp,
    publicSuffix,
    domain,
    subdomain,
    isOfficial,
  } = params;

  const signals: UrlSignal[] = [];

  if (hasExplicitScheme && parsedUrl.protocol === "http:") {
    signals.push({
      code: "no_https",
      strength: "weak",
      detail: `Liên kết dùng giao thức HTTP không mã hoá (${hostname})`,
    });
  }

  if (parsedUrl.username !== "" || parsedUrl.password !== "") {
    signals.push({
      code: "userinfo_at",
      strength: "strong",
      detail: `URL chứa thông tin trước dấu "@" để che giấu tên miền thật (${hostname})`,
    });
  }

  if (parsedUrl.port !== "" && parsedUrl.port !== "80" && parsedUrl.port !== "443") {
    signals.push({
      code: "nonstandard_port",
      strength: "weak",
      detail: `URL sử dụng cổng kết nối bất thường (:${parsedUrl.port})`,
    });
  }

  if (isOfficial) {
    return signals;
  }

  if (unicodeHostname.split(".").some(hasMixedScripts)) {
    signals.push({
      code: "mixed_script",
      strength: "strong",
      detail: `Tên miền "${unicodeHostname}" trộn lẫn nhiều bảng chữ cái (nghi vấn giả mạo ký tự)`,
    });
  }

  if (hostname.includes("xn--")) {
    signals.push({
      code: "punycode",
      strength: "weak",
      detail: `Tên miền sử dụng mã hoá Punycode (${hostname})`,
    });
  }

  if (isIp) {
    signals.push({
      code: "ip_host",
      strength: "weak",
      detail: `Liên kết dùng địa chỉ IP trực tiếp (${hostname}) thay vì tên miền`,
    });
  }

  const normalizedSuffix = publicSuffix?.toLowerCase() ?? null;
  if (normalizedSuffix && RISKY_TLDS.has(normalizedSuffix)) {
    signals.push({
      code: "risky_tld",
      strength: "weak",
      detail: `Đuôi tên miền .${normalizedSuffix} thường bị lợi dụng để phát tán lừa đảo`,
    });
  }

  if (URL_SHORTENERS.has(hostname) || (domain !== null && URL_SHORTENERS.has(domain))) {
    signals.push({
      code: "url_shortener",
      strength: "weak",
      detail: "Link rút gọn, chưa biết đích thật",
    });
  }

  if (subdomain) {
    const subLabels = subdomain.split(".").filter(Boolean);
    if (subLabels.length >= 3) {
      signals.push({
        code: "many_subdomains",
        strength: "weak",
        detail: `Tên miền có nhiều cấp tên miền phụ (${subLabels.length} tầng)`,
      });
    }
  }

  return signals;
}

/**
 * Phân tích thuần (không gọi mạng) một URL để phát hiện các tín hiệu đáng ngờ.
 * Ném Error với thông báo tiếng Việt nếu URL không parse được.
 */
export function analyzeUrl(url: string): UrlAnalysis {
  const { parsedUrl, hasExplicitScheme } = parseInputUrl(url);
  const hostname = parsedUrl.hostname.toLowerCase();
  const unicodeHostname = punycode.toUnicode(hostname).toLowerCase();
  const tld = parse(hostname);

  const officialBrand = findOfficialBrand(unicodeHostname) ?? findOfficialBrand(hostname);
  const signals: UrlSignal[] = [];

  if (officialBrand) {
    signals.push({
      code: "official_domain",
      strength: "info",
      brandId: officialBrand.id,
      detail: `Tên miền chính thức của ${officialBrand.name} (${unicodeHostname})`,
    });
  } else {
    const unicodeDomainWithoutSuffix = tld.domainWithoutSuffix
      ? punycode.toUnicode(tld.domainWithoutSuffix).toLowerCase()
      : null;
    const unicodeSubdomain = tld.subdomain ? punycode.toUnicode(tld.subdomain).toLowerCase() : "";

    signals.push(
      ...collectBrandSignals(
        unicodeDomainWithoutSuffix,
        unicodeSubdomain,
        parsedUrl.pathname,
        unicodeHostname,
      ),
    );
  }

  signals.push(
    ...collectTechnicalSignals({
      parsedUrl,
      hasExplicitScheme,
      hostname,
      unicodeHostname,
      isIp: tld.isIp === true,
      publicSuffix: tld.publicSuffix,
      domain: tld.domain,
      subdomain: tld.subdomain,
      isOfficial: officialBrand !== undefined,
    }),
  );

  return {
    url: parsedUrl.href,
    hostname,
    unicodeHostname,
    registrableDomain: tld.domain,
    ...(officialBrand ? { officialBrandId: officialBrand.id } : {}),
    signals,
  };
}
