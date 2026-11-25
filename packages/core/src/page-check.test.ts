import { describe, expect, it } from "vitest";
import { levelFromSystemEvidence } from "./finalize";
import { inspectPage, type PageLookup } from "./page-check";

const AT = "2026-11-26T10:00:00.000Z";

describe("inspectPage", () => {
  it("trang giả thương hiệu cho bằng chứng mạnh; kết quả tra thêm ghi rõ là về trang đang xem", async () => {
    const asked: string[] = [];
    const lookup: PageLookup = async (url) => {
      asked.push(url);
      return [{ level: "verified", weight: "supporting", reason: "Tên miền mới đăng ký." }];
    };
    const out = await inspectPage("momo-tri-an.top", AT, [lookup]);
    expect(asked).toEqual(["http://momo-tri-an.top/"]);
    expect(levelFromSystemEvidence(out)).toBe("danger");
    expect(out.every((e) => e.reason.startsWith("Trang bạn đang xem: "))).toBe(true);
  });

  it.each(["localhost", "127.0.0.1", "www.momo.vn", "a.com/path"])("không hỏi gì về %s", async (host) => {
    let called = false;
    const out = await inspectPage(host, AT, [
      async () => {
        called = true;
        return [];
      },
    ]);
    expect(out).toEqual([]);
    expect(called).toBe(false);
  });
});
