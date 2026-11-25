import { describe, expect, it } from "vitest";
import { createDomainAgeChecker } from "./domain-age";

const AT = "2026-11-25T10:00:00.000Z";
const BOOTSTRAP = { services: [[["top", "com"], ["http://cu.example/", "https://rdap.example/v1"]]] };

function fakeFetch(registrations: Record<string, string>, calls: string[] = []): typeof fetch {
  return async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("iana.org")) return Response.json(BOOTSTRAP);
    const date = registrations[url.split("/domain/")[1] ?? ""];
    if (!date) return new Response("không thấy", { status: 404 });
    return Response.json({ events: [{ eventAction: "registration", eventDate: date }] });
  };
}

describe("createDomainAgeChecker", () => {
  it("báo tên miền mới, loại dấu hiệu phụ, có link nguồn", async () => {
    const check = createDomainAgeChecker(fakeFetch({ "qua-tang.top": "2026-11-22T00:00:00Z" }));
    const out = await check("vào http://nhan.qua-tang.top/x", AT);
    expect(out).toHaveLength(1);
    expect(out[0]?.reason).toBe("Tên miền qua-tang.top mới được đăng ký 3 ngày trước (ngày 22/11/2026).");
    expect(out[0]?.weight).toBe("supporting");
    expect(out[0]?.source?.url).toBe("https://rdap.example/v1/domain/qua-tang.top");
  });

  it("tên miền cũ, không tra được hoặc đuôi chưa hỗ trợ thì không có bằng chứng", async () => {
    const calls: string[] = [];
    const check = createDomainAgeChecker(fakeFetch({ "cu.com": "2020-01-01T00:00:00Z" }, calls));
    expect(await check("cu.com khong-co.com abc.vn", AT)).toEqual([]);
    expect(calls.some((c) => c.includes("abc.vn"))).toBe(false);
  });

  it("không có link, hoặc chỉ có tên miền chính thức và IP thì không gọi mạng", async () => {
    const calls: string[] = [];
    const check = createDomainAgeChecker(fakeFetch({}, calls));
    expect(await check("đi ăn không, momo.vn, http://8.8.8.8/", AT)).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("danh bạ lỗi thì bỏ qua và lần sau tải lại", async () => {
    let failures = 1;
    const ok = fakeFetch({ "moi.top": "2026-11-25T00:00:00Z" });
    const check = createDomainAgeChecker(async (input, init) => {
      if (failures-- > 0) throw new Error("mất mạng");
      return ok(input, init);
    });
    expect(await check("moi.top", AT)).toEqual([]);
    expect((await check("moi.top", AT))[0]?.reason).toContain("trong vòng 1 ngày qua");
  });
});
