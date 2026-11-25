import { getDomain } from "tldts";
import { z } from "zod";
import type { Evidence } from "./schema";
import { findOfficialBrand } from "./url/brands";
import { extractUrls } from "./url/extract";

/**
 * Tra ngày đăng ký tên miền qua RDAP, tìm máy chủ của từng đuôi theo danh bạ của IANA.
 * Đuôi chưa hỗ trợ RDAP (ví dụ .vn) thì bỏ qua. Chỉ tên miền đăng ký được gửi đi.
 */

const BOOTSTRAP_URL = "https://data.iana.org/rdap/dns.json";
const TIMEOUT_MS = 4000;
const MAX_DOMAINS = 3;
export const NEW_DOMAIN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const BootstrapSchema = z.object({ services: z.array(z.tuple([z.array(z.string()), z.array(z.string())])) });
const DomainSchema = z.object({
  events: z.array(z.object({ eventAction: z.string(), eventDate: z.string() })),
});

/** Đuôi tên miền → địa chỉ gốc của máy chủ RDAP (chỉ nhận https). */
type Registry = ReadonlyMap<string, string>;

async function getJson(url: string, fetchFn: typeof fetch, signal: AbortSignal): Promise<unknown> {
  const res = await fetchFn(url, { headers: { Accept: "application/rdap+json, application/json" }, signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function loadRegistry(fetchFn: typeof fetch): Promise<Registry> {
  const data = BootstrapSchema.parse(await getJson(BOOTSTRAP_URL, fetchFn, AbortSignal.timeout(TIMEOUT_MS)));
  const registry = new Map<string, string>();
  for (const [suffixes, bases] of data.services) {
    const base = bases.find((b) => b.startsWith("https://"));
    if (!base) continue;
    for (const suffix of suffixes) registry.set(suffix.toLowerCase(), base.endsWith("/") ? base : `${base}/`);
  }
  return registry;
}

/** Tên miền đăng ký cần tra: bỏ IP, tên miền chính thức, trùng nhau; giới hạn số lượng. */
function domainsToCheck(text: string): string[] {
  const domains = extractUrls(text)
    .filter((l) => findOfficialBrand(l.hostname) === undefined)
    .map((l) => getDomain(new URL(l.url).hostname))
    .filter((d): d is string => d !== null);
  return [...new Set(domains)].slice(0, MAX_DOMAINS);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

async function checkDomain(
  domain: string,
  base: string,
  checkedAt: string,
  fetchFn: typeof fetch,
): Promise<Evidence | null> {
  const url = `${base}domain/${encodeURIComponent(domain)}`;
  const { events } = DomainSchema.parse(await getJson(url, fetchFn, AbortSignal.timeout(TIMEOUT_MS)));
  const registered = new Date(events.find((e) => e.eventAction === "registration")?.eventDate ?? "");
  const days = Math.floor((new Date(checkedAt).getTime() - registered.getTime()) / DAY_MS);
  if (!Number.isFinite(days) || days < 0 || days > NEW_DOMAIN_DAYS) return null;
  const age = days === 0 ? "trong vòng 1 ngày qua" : `${days} ngày trước`;
  return {
    level: "verified",
    // Mới đăng ký chưa phải lừa đảo, nên chỉ là dấu hiệu phụ.
    weight: "supporting",
    reason: `Tên miền ${domain} mới được đăng ký ${age} (ngày ${formatDate(registered)}).`,
    source: { name: `Tra cứu RDAP (${new URL(base).hostname})`, url, checkedAt },
  };
}

export type DomainAgeChecker = (text: string, checkedAt: string) => Promise<Evidence[]>;

/** Tạo bộ kiểm tra; danh bạ IANA được nhớ lại giữa các lần dùng. */
export function createDomainAgeChecker(fetchFn: typeof fetch = fetch): DomainAgeChecker {
  let registry: Promise<Registry> | null = null;
  return async (text, checkedAt) => {
    const domains = domainsToCheck(text);
    if (domains.length === 0) return [];
    registry ??= loadRegistry(fetchFn);
    let known: Registry;
    try {
      known = await registry;
    } catch {
      registry = null; // Lần sau tải lại.
      return [];
    }
    const results = await Promise.all(
      domains.map((domain) => {
        const base = known.get(domain.slice(domain.lastIndexOf(".") + 1));
        // Không tra được thì thôi: thiếu bằng chứng không làm hỏng cả lần phân tích.
        return base ? checkDomain(domain, base, checkedAt, fetchFn).catch(() => null) : null;
      }),
    );
    return results.filter((e): e is Evidence => e !== null);
  };
}
