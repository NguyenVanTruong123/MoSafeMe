import { evidenceFromPageHost, pageUrlForCheck } from "./page-links";
import type { Evidence } from "./schema";
import { findOfficialBrand } from "./url/brands";

/** Hỏi thêm về địa chỉ trang đang xem (Google, ngày đăng ký tên miền). */
export type PageLookup = (url: string, checkedAt: string) => Promise<Evidence[]>;

const PREFIX = "Trang bạn đang xem: ";

/**
 * Kiểm tra trang người dùng đang đứng, chỉ dựa trên tên miền. Trang chính thức, máy nội bộ
 * hoặc tên không hợp lệ thì bỏ qua. Không có bằng chứng không có nghĩa là trang an toàn.
 */
export async function inspectPage(host: string, checkedAt: string, lookups: readonly PageLookup[]): Promise<Evidence[]> {
  const url = pageUrlForCheck(host);
  if (!url || findOfficialBrand(new URL(url).hostname)) return [];
  const found = (await Promise.all(lookups.map((lookup) => lookup(url, checkedAt)))).flat();
  return [
    ...evidenceFromPageHost(host, checkedAt),
    ...found.map((e) => ({ ...e, reason: e.reason.startsWith(PREFIX) ? e.reason : `${PREFIX}${e.reason}` })),
  ];
}
