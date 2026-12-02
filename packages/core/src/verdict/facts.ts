import { checkWarnedAccount, type WarnedAccountList } from "../account-check";
import { evidenceFromLinkTargets, unwrapRedirect, type LinkTarget } from "../link-target";
import { normalizeContent } from "../normalize";
import { pageUrlForCheck } from "../page-links";
import { redactSensitive, totalRedactions } from "../redact";
import { followRedirects, type RedirectStatus, type RequestHop } from "../redirects";
import type { Evidence } from "../schema";
import { analyzeUrl, type UrlSignal } from "../url/analyze";
import { extractUrls } from "../url/extract";
import { findAccounts, findEmails, findPhones, type PhoneKind } from "./contacts";
import { findWarnedPhone, type WarnedPhone, type WarnedPhoneList } from "./phone-list";

/**
 * Bước "phiếu" của từng nhánh: code tự đo, chưa gọi AI. Mạng (đi theo link, Google, RDAP)
 * được truyền vào qua `FactLookups` để kiểm thử được và để máy chủ tự chặn địa chỉ nội bộ.
 */

/** Theo LUONG_VA_LUAT.md: chỉ tìm đích cho tối đa 3 link. */
export const MAX_FOLLOWED = 3;

export type GoogleLookup = {
  status: "checked" | "unavailable" | "not_configured" | "no_links";
  evidence: Evidence[];
};

export type FactLookups = {
  requestHop: RequestHop;
  google: (text: string) => Promise<GoogleLookup>;
  domainAge: (text: string) => Promise<Evidence[]>;
  warnedPhones: WarnedPhoneList;
  warnedAccounts: WarnedAccountList;
};

export type FollowResult =
  | { kind: "moved"; final: string; finalHost: string }
  | { kind: "same" }
  | { kind: Exclude<RedirectStatus, "ok"> }
  | { kind: "not_followed" };

/** Kết quả kiểm một địa chỉ (link gốc, đích, trang đang xem, tên miền email). */
export type AddressFact = {
  url: string;
  /** Tên miền dạng chữ thường, Unicode. */
  host: string;
  /** Tín hiệu cấu trúc địa chỉ (bỏ tín hiệu dựa trên danh sách hãng). */
  signals: UrlSignal[];
  google: GoogleLookup;
  /** Bằng chứng tên miền mới đăng ký, nếu có. */
  newDomain: Evidence | null;
};

export type LinkFact = {
  raw: string;
  shortened: boolean;
  follow: FollowResult;
  origin: AddressFact;
  destination: AddressFact | null;
  /** Chữ hiển thị khác địa chỉ thật (luật LK4). */
  shownMismatch: string | null;
};

export type EmailFact = { address: string; domain: string; free: boolean; google: GoogleLookup | null };
export type PhoneFact = { digits: string; masked: string; kind: PhoneKind; warned: WarnedPhone | null };
export type AccountFact = {
  masked: string;
  fromQr: boolean;
  bankBin?: string | undefined;
  /** Bằng chứng khớp danh sách: mạnh (N4) hoặc chỉ khớp số (TK1). */
  warned: Evidence | null;
  accountNumber: string;
};

export type QrAccount = { bankBin: string; accountNumber: string };

export type Facts = {
  checkedAt: string;
  /** Chữ đã làm sạch cách viết né. */
  contentText: string;
  /** Bản đã che, là bản duy nhất AI được đọc; câu trích phải khớp bản này. */
  redactedText: string;
  redactedCount: number;
  disguisedLink: boolean;
  links: LinkFact[];
  page: AddressFact | null;
  emails: EmailFact[];
  phones: PhoneFact[];
  /** Số tài khoản ghi trong chữ (không gồm QR). */
  textAccounts: AccountFact[];
  qrAccount: AccountFact | null;
  visitedLinks: number;
  /** Tình trạng tra Google chung cho mọi địa chỉ. */
  googleStatus: GoogleLookup["status"];
};

/** Tín hiệu dựa trên danh sách hãng không dùng nữa (luật mới không dùng danh sách). */
const BRAND_SIGNALS = new Set(["official_domain", "brand_lookalike", "brand_in_subdomain_or_path"]);

function structureSignals(url: string): { host: string; signals: UrlSignal[] } {
  try {
    const a = analyzeUrl(url);
    return { host: a.unicodeHostname, signals: a.signals.filter((s) => !BRAND_SIGNALS.has(s.code)) };
  } catch {
    return { host: "", signals: [] };
  }
}

async function checkAddress(url: string, lookups: FactLookups, onlyHost = false): Promise<AddressFact> {
  const structure = structureSignals(url);
  const host = structure.host;
  // Trang đang xem chỉ có tên miền, không biết giao thức: bỏ ghi chú "HTTP không mã hoá".
  const signals = onlyHost ? structure.signals.filter((s) => s.code !== "no_https") : structure.signals;
  const [google, age] = await Promise.all([
    lookups.google(url).catch((): GoogleLookup => ({ status: "unavailable", evidence: [] })),
    lookups.domainAge(url).catch(() => []),
  ]);
  return { url, host, signals, google, newDomain: age[0] ?? null };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function sameSite(a: string, b: string): boolean {
  const strip = (h: string) => h.replace(/^www\./, "");
  return strip(hostOf(a)) === strip(hostOf(b));
}

/** Tham số theo dõi do nền tảng tự gắn (fbclid, utm_…): không đổi trang đích nên bỏ trước khi so và kiểm. */
const TRACKING_PARAM = /^(?:fbclid|gclid|dclid|msclkid|igshid|mibextid|ttclid|yclid|_ga|utm_[a-z]+)$/i;

/** Bỏ tham số theo dõi và phần sau dấu #; hai link chỉ khác nhau ở đó coi là một. */
export function stripTracking(url: string): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  const keys = new Set<string>();
  u.searchParams.forEach((_, key) => keys.add(key));
  for (const key of keys) if (TRACKING_PARAM.test(key)) u.searchParams.delete(key);
  u.hash = "";
  return u.toString();
}

/** Hiển thị chữ gốc; chữ gốc có tham số theo dõi thì hiển thị địa chỉ đã bỏ tham số. */
function displayOf(raw: string, clean: string): string {
  const full = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  try {
    const same = new URL(full);
    same.hash = "";
    return stripTracking(full) === same.toString() ? raw : clean;
  } catch {
    return raw;
  }
}

/** Link rút gọn ưu tiên đi theo trước; còn lại theo thứ tự xuất hiện. */
function pickFollowed(urls: readonly { url: string; shortened: boolean }[]): Set<string> {
  const order = [...urls].sort((a, b) => Number(b.shortened) - Number(a.shortened));
  return new Set(order.slice(0, MAX_FOLLOWED).map((u) => u.url));
}

async function followOne(url: string, lookups: FactLookups): Promise<FollowResult> {
  const r = await followRedirects(url, lookups.requestHop);
  if (r.status !== "ok") return { kind: r.status };
  if (sameSite(r.start, r.final)) return { kind: "same" };
  return { kind: "moved", final: r.final, finalHost: structureSignals(r.final).host || hostOf(r.final) };
}

function mismatchFor(url: string, targets: readonly LinkTarget[], checkedAt: string): string | null {
  for (const t of targets) {
    if (stripTracking(unwrapRedirect(t.href)) !== url) continue;
    const found = evidenceFromLinkTargets([t], checkedAt)[0];
    if (found) return found.reason;
  }
  return null;
}

async function collectLinks(
  text: string,
  targets: readonly LinkTarget[],
  lookups: FactLookups,
  checkedAt: string,
): Promise<{ links: LinkFact[]; visited: number }> {
  const hrefs = targets.map((t) => unwrapRedirect(t.href)).filter((h) => /^https?:\/\//i.test(h));
  const all = extractUrls([text, ...hrefs].join("\n"));
  const byKey = new Map<string, (typeof all)[number]>();
  for (const l of all) {
    const url = stripTracking(l.url);
    if (!byKey.has(url)) byKey.set(url, { ...l, url, raw: displayOf(l.raw, url) });
  }
  const unique = [...byKey.values()];
  const marked = unique.map((l) => ({
    ...l,
    shortened: structureSignals(l.raw).signals.some((s) => s.code === "url_shortener"),
  }));
  const followed = pickFollowed(marked);

  const links = await Promise.all(
    marked.map(async (l): Promise<LinkFact> => {
      const follow: FollowResult = followed.has(l.url) ? await followOne(l.url, lookups) : { kind: "not_followed" };
      const [origin, destination] = await Promise.all([
        checkAddress(l.raw.startsWith("http") ? l.raw : l.url, lookups),
        follow.kind === "moved" ? checkAddress(follow.final, lookups) : Promise.resolve(null),
      ]);
      // Chỉ báo "không dùng HTTPS" khi chính người viết ghi "http://".
      if (!/^https?:\/\//i.test(l.raw)) origin.signals = origin.signals.filter((s) => s.code !== "no_https");
      return {
        raw: l.raw,
        shortened: l.shortened,
        follow,
        origin,
        destination,
        shownMismatch: mismatchFor(l.url, targets, checkedAt),
      };
    }),
  );
  return { links, visited: followed.size };
}

export type FactInput = {
  text: string;
  links?: readonly LinkTarget[];
  pageHost?: string;
  qrAccount?: QrAccount | null;
};

export async function collectFacts(input: FactInput, lookups: FactLookups, checkedAt: string): Promise<Facts> {
  const normalized = normalizeContent(input.text);
  const redaction = redactSensitive(normalized.text);
  const targets = input.links ?? [];
  const pageUrl = input.pageHost ? pageUrlForCheck(input.pageHost) : null;

  const emailsFound = findEmails(normalized.text);
  const [{ links, visited }, page, emails] = await Promise.all([
    collectLinks(normalized.text, targets, lookups, checkedAt),
    pageUrl ? checkAddress(pageUrl, lookups, true) : Promise.resolve(null),
    Promise.all(
      emailsFound.map(async (e): Promise<EmailFact> => {
        const google = e.free
          ? null
          : await lookups.google(`http://${e.domain}/`).catch((): GoogleLookup => ({ status: "unavailable", evidence: [] }));
        return { ...e, google };
      }),
    ),
  ]);

  const phones = findPhones(normalized.text).map(
    (p): PhoneFact => ({ ...p, warned: findWarnedPhone(p.digits, lookups.warnedPhones, checkedAt) }),
  );
  const accountFact = (accountNumber: string, bankBin: string | undefined, fromQr: boolean): AccountFact => ({
    accountNumber,
    masked: `••••${accountNumber.slice(-4)}`,
    fromQr,
    bankBin,
    warned: checkWarnedAccount({ accountNumber, bankBin }, lookups.warnedAccounts, checkedAt),
  });
  // Số trùng số điện thoại đã tìm thấy mà không có chữ "tài khoản" đi kèm vẫn được giữ: ví điện tử dùng số điện thoại làm số tài khoản.
  const textAccounts = findAccounts(normalized.text).map((a) => accountFact(a.accountNumber, a.bankBin, false));
  const qr = input.qrAccount ? accountFact(input.qrAccount.accountNumber, input.qrAccount.bankBin, true) : null;

  const statuses = [
    ...links.flatMap((l) => [l.origin.google.status, l.destination?.google.status]),
    page?.google.status,
    ...emails.map((e) => e.google?.status),
  ].filter((s): s is GoogleLookup["status"] => s !== undefined);
  const googleStatus: GoogleLookup["status"] =
    statuses.length === 0
      ? "no_links"
      : statuses.includes("checked")
        ? "checked"
        : statuses.includes("not_configured")
          ? "not_configured"
          : "unavailable";

  return {
    checkedAt,
    contentText: normalized.text,
    redactedText: redaction.text,
    redactedCount: totalRedactions(redaction.counts),
    disguisedLink: normalized.tricks.includes("disguised_link") && links.length > 0,
    links,
    page,
    emails,
    phones,
    textAccounts,
    qrAccount: qr,
    visitedLinks: visited,
    googleStatus,
  };
}
