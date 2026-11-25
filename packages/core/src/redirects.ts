import { getDomain } from "tldts";
import { isPublicAddress } from "./ip-guard";
import type { Evidence } from "./schema";
import { findOfficialBrand } from "./url/brands";
import { analyzeUrl } from "./url/analyze";
import { extractUrls } from "./url/extract";

/**
 * Theo dõi chuyển hướng để biết đích thật của link. Phần gửi yêu cầu mạng do máy chủ cung cấp
 * (`RequestHop`) và PHẢI tự chặn địa chỉ nội bộ ngay tại lần kết nối (chống DNS rebinding).
 */

const MAX_HOPS = 5;
const MAX_FOLLOWED_LINKS = 3;
const TIMEOUT_MS = 5000;
const SOURCE_NAME = "ScamLens VN: truy cập link để tìm đích";

export type HopResponse = { status: number; location: string | null };
export type RequestHop = (url: URL, signal: AbortSignal) => Promise<HopResponse>;

/** Đích bị từ chối: địa chỉ nội bộ, giao thức hoặc cổng không cho phép. */
export class BlockedTargetError extends Error {
  override name = "BlockedTargetError";
}

export type RedirectStatus = "ok" | "blocked" | "too_many" | "unreachable";

export type RedirectResult = {
  start: string;
  /** Địa chỉ cuối cùng đã đi tới được (hoặc được chỉ tới trước khi dừng). */
  final: string;
  status: RedirectStatus;
};

/** Chỉ http/https, cổng 80/443, không phải IP nội bộ. Bỏ tài khoản và phần sau dấu #. */
export function assertAllowedTarget(url: URL): URL {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new BlockedTargetError();
  if (url.port !== "" && url.port !== "80" && url.port !== "443") throw new BlockedTargetError();
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const isIpLiteral = host.includes(":") || /^\d+\.\d+\.\d+\.\d+$/.test(host);
  if (isIpLiteral && !isPublicAddress(host)) throw new BlockedTargetError();
  const clean = new URL(url);
  clean.username = "";
  clean.password = "";
  clean.hash = "";
  return clean;
}

export async function followRedirects(
  start: string,
  requestHop: RequestHop,
  timeoutMs = TIMEOUT_MS,
): Promise<RedirectResult> {
  const signal = AbortSignal.timeout(timeoutMs);
  let current = start;
  try {
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      const target = assertAllowedTarget(new URL(current));
      const { status, location } = await requestHop(target, signal);
      if (status < 300 || status >= 400 || !location) return { start, final: current, status: "ok" };
      current = new URL(location, target).toString();
    }
    return { start, final: current, status: "too_many" };
  } catch (err) {
    const blocked = err instanceof Error && err.name === "BlockedTargetError";
    return { start, final: current, status: blocked ? "blocked" : "unreachable" };
  }
}

function isShortened(url: string): boolean {
  try {
    return analyzeUrl(url).signals.some((s) => s.code === "url_shortener");
  } catch {
    return false;
  }
}

/** Chọn link đáng đi theo: bỏ tên miền chính thức, ưu tiên link rút gọn, giới hạn số lượng. */
export function pickLinksToFollow(text: string): string[] {
  return extractUrls(text)
    .filter((l) => findOfficialBrand(l.hostname) === undefined)
    .map((l) => l.url)
    .sort((a, b) => Number(isShortened(b)) - Number(isShortened(a)))
    .slice(0, MAX_FOLLOWED_LINKS);
}

export function followLinks(text: string, requestHop: RequestHop): Promise<RedirectResult[]> {
  return Promise.all(pickLinksToFollow(text).map((url) => followRedirects(url, requestHop)));
}

function siteOf(url: string): string {
  const { hostname } = new URL(url);
  return getDomain(hostname, { allowPrivateDomains: true }) ?? hostname;
}

function evidence(reason: string, checkedAt: string): Evidence {
  // Tự việc chuyển hướng chưa phải lừa đảo; đích cuối còn được phân tích và tra Google riêng.
  return { level: "verified", weight: "supporting", reason, source: { name: SOURCE_NAME, checkedAt } };
}

export function evidenceFromRedirects(results: readonly RedirectResult[], checkedAt: string): Evidence[] {
  return results.flatMap(({ start, final, status }) => {
    const from = new URL(start).hostname;
    if (status === "blocked") {
      return [evidence(`Link ${from} dẫn tới địa chỉ nội bộ hoặc cổng bất thường nên không truy cập tiếp.`, checkedAt)];
    }
    if (status === "too_many") {
      return [evidence(`Link ${from} chuyển hướng quá nhiều lần liên tiếp.`, checkedAt)];
    }
    if (siteOf(start) === siteOf(final)) return [];
    return [evidence(`Link ${from} thật ra chuyển tới ${new URL(final).hostname}.`, checkedAt)];
  });
}

/** Các đích khác tên miền ban đầu, để phân tích tên miền và tra danh sách lừa đảo. */
export function redirectDestinations(results: readonly RedirectResult[]): string[] {
  const destinations = results
    .filter((r) => r.status !== "blocked" && siteOf(r.start) !== siteOf(r.final))
    .map((r) => r.final);
  return [...new Set(destinations)];
}
