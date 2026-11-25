import { parse } from "tldts";

export type ExtractedUrl = {
  raw: string;
  url: string;
  hostname: string;
  index: number;
};

const MAX_EXTRACTED_URLS = 20;

// Dấu câu cuối cần cắt: . , ; : ! ? ) ] } " ' … (U+2026) “ ” « » (U+201C, U+201D, U+00AB, U+00BB).
const TRAILING_PUNCT_RE = /[.,;:!?)\]}"'\u2026\u201C\u201D\u00AB\u00BB]+$/u;

// Nhóm 1: URL có scheme http:// hoặc https://
// Nhóm 2 (không capture): địa chỉ email để bỏ qua, tránh bắt phần đứng sau @
// Nhóm 3: tên miền trần hoặc IP trần không có scheme
const URL_CANDIDATE_RE =
  /(https?:\/\/[^\s<>"{}|\\^`\u201C\u201D\u00AB\u00BB]+)|(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}\p{N}-]+|(?<![\p{L}\p{N}._@+-])((?:[\p{L}\p{N}_-]+\.)+[\p{L}\p{N}-]+(?::\d{1,5})?(?:[/?#][^\s<>"{}|\\^`\[\]\u201C\u201D\u00AB\u00BB]*)?)/giu;

const EXPLICIT_HTTP_SCHEME_RE = /^https?:\/\//i;

/**
 * Cắt dấu câu dư ở cuối chuỗi khớp được, nhưng giữ lại dấu `]` nếu thuộc IPv6 trong URL.
 */
function stripTrailingPunctuation(raw: string): string {
  let result = raw;
  while (result.length > 0) {
    const match = TRAILING_PUNCT_RE.exec(result);
    if (!match) break;

    const trimmed = result.slice(0, match.index);
    // Nếu chỉ có `]` ở cuối và chuỗi là URL IPv6 dạng `http://[::1]` thì không cắt `]`.
    if (match[0] === "]" && /^https?:\/\/\[[^\]]*$/i.test(trimmed)) {
      break;
    }
    result = trimmed;
  }
  return result;
}

/**
 * Chuẩn hoá URL: thêm "http://" nếu thiếu scheme, giữ nguyên scheme (viết thường),
 * viết thường phần hostname trong authority.
 */
function normalizeUrl(raw: string): string {
  const withScheme = EXPLICIT_HTTP_SCHEME_RE.test(raw) ? raw : `http://${raw}`;
  const schemeEnd = withScheme.indexOf("://");
  const scheme = withScheme.slice(0, schemeEnd + 3).toLowerCase();
  const rest = withScheme.slice(schemeEnd + 3);

  const pathMatch = /[/?#]/.exec(rest);
  const authorityEnd = pathMatch ? pathMatch.index : rest.length;
  const authority = rest.slice(0, authorityEnd);
  const suffix = rest.slice(authorityEnd);

  const atIndex = authority.lastIndexOf("@");
  if (atIndex === -1) {
    return `${scheme}${authority.toLowerCase()}${suffix}`;
  }
  const userinfo = authority.slice(0, atIndex + 1);
  const hostPort = authority.slice(atIndex + 1).toLowerCase();
  return `${scheme}${userinfo}${hostPort}${suffix}`;
}

const FILE_WORDS_RE = /(?:file|tệp|tập tin|đính kèm|gửi kèm)[^.?!\n]{0,30}$/iu;
const FILE_LIKE_RE = /\.(?:zip|mov)$/i;
// "rồi.Me": thiếu dấu cách sau dấu chấm. Tên miền thật không viết hoa kiểu đầu câu ở đuôi.
const MISSING_SPACE_RE = /^\p{Ll}*(?![a-z])\p{Ll}+\.\p{Lu}\p{Ll}+$/u;

/** Chuỗi viết trần trông như tên miền nhưng thực ra là chữ thường hoặc tên tệp. */
function looksLikePlainText(raw: string, before: string): boolean {
  if (EXPLICIT_HTTP_SCHEME_RE.test(raw)) return false;
  if (MISSING_SPACE_RE.test(raw)) return true;
  return FILE_LIKE_RE.test(raw) && FILE_WORDS_RE.test(before);
}

/**
 * Trích xuất danh sách URL và tên miền hợp lệ từ văn bản tiếng Việt.
 * Chỉ nhận tên miền ICANN hoặc địa chỉ IP, bỏ trùng theo url, tối đa 20 kết quả.
 */
export function extractUrls(text: string): ExtractedUrl[] {
  const results: ExtractedUrl[] = [];
  const seenUrls = new Set<string>();

  URL_CANDIDATE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = URL_CANDIDATE_RE.exec(text)) !== null) {
    const rawCandidate = match[1] ?? match[2];
    if (!rawCandidate) continue;

    const raw = stripTrailingPunctuation(rawCandidate);
    if (raw.length === 0) continue;
    if (looksLikePlainText(raw, text.slice(Math.max(0, match.index - 40), match.index))) continue;

    const normalizedUrl = normalizeUrl(raw);
    if (seenUrls.has(normalizedUrl)) continue;

    // Kiểm tra bằng tldts trước để loại các chuỗi số kiểu "1.000" (tránh WHATWG URL tự mở rộng thành 1.0.0.0).
    const parsedTld = parse(normalizedUrl);
    if (parsedTld.isIcann !== true && parsedTld.isIp !== true) continue;
    if (!parsedTld.hostname) continue;

    // Xác thực cấu trúc URL đầy đủ (cổng hợp lệ, octet IPv4 <= 255, ...).
    try {
      const parsedStd = new URL(normalizedUrl);
      if (parsedStd.protocol !== "http:" && parsedStd.protocol !== "https:") continue;
      if (!parsedStd.hostname) continue;
    } catch {
      continue;
    }

    seenUrls.add(normalizedUrl);
    results.push({
      raw,
      url: normalizedUrl,
      hostname: parsedTld.hostname.toLowerCase(),
      index: match.index,
    });

    if (results.length >= MAX_EXTRACTED_URLS) break;
  }

  return results;
}
