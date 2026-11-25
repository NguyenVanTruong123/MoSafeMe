import { describe, expect, it } from "vitest";
import { isStrongEvidence } from "./evidence";
import { checkSafeBrowsing, toLookupUrl } from "./safe-browsing";

const options = { apiKey: "test-key", checkedAt: "2026-11-25T10:00:00.000Z" };

/** Mã hoá một trường protobuf dạng chuỗi byte (đủ cho độ dài dưới 128). */
function field(number: number, bytes: number[]): number[] {
  return [number * 8 + 2, bytes.length, ...bytes];
}

function threat(url: string, type: number): number[] {
  return field(1, [...field(1, [...new TextEncoder().encode(url)]), ...field(2, [type])]);
}

/** Trường cache_duration = 300 giây. */
const CACHE_DURATION = field(2, [0x08, 0xac, 0x02]);

function fakeFetch(body: number[], status = 200, contentType = "application/x-protobuf") {
  const calls: { url: string; headers: Headers }[] = [];
  const fetchFn: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), headers: new Headers(init?.headers) });
    return new Response(new Uint8Array(body), { status, headers: { "Content-Type": contentType } });
  };
  return { calls, fetchFn };
}

describe("checkSafeBrowsing", () => {
  it("kết quả khớp thành bằng chứng mạnh có ghi nguồn Google", async () => {
    const { calls, fetchFn } = fakeFetch([...threat("xau.example.com/", 2), ...CACHE_DURATION]);
    const out = await checkSafeBrowsing("vào xau.example.com nhé", { ...options, fetchFn });
    expect(out.status).toBe("checked");
    expect(out.evidence[0] && isStrongEvidence(out.evidence[0])).toBe(true);
    expect(out.evidence[0]?.reason).toContain("phishing");
    expect(out.evidence[0]?.source?.name).toBe("Advisory provided by Google");
    // Key nằm trong header, không nằm trong URL (URL hay bị ghi log).
    expect(calls[0]?.url).not.toContain("test-key");
    expect(calls[0]?.headers.get("X-Goog-Api-Key")).toBe("test-key");
  });

  it("không khớp thì không có bằng chứng", async () => {
    const { fetchFn } = fakeFetch(CACHE_DURATION);
    const out = await checkSafeBrowsing("momo.vn", { ...options, fetchFn });
    expect(out).toEqual({ status: "checked", evidence: [] });
  });

  it("không có link thì không gọi mạng", async () => {
    const { calls, fetchFn } = fakeFetch([]);
    const out = await checkSafeBrowsing("chào bạn", { ...options, fetchFn });
    expect(out.status).toBe("no_links");
    expect(calls).toHaveLength(0);
  });

  it("lỗi HTTP hoặc lỗi mạng trả unavailable", async () => {
    const { fetchFn } = fakeFetch([], 403);
    expect((await checkSafeBrowsing("momo.vn", { ...options, fetchFn })).status).toBe("unavailable");
    const broken: typeof fetch = async () => {
      throw new TypeError("network");
    };
    expect((await checkSafeBrowsing("momo.vn", { ...options, fetchFn: broken })).status).toBe("unavailable");
  });
});

describe("câu trả lời hỏng", () => {
  it("dữ liệu bị cắt hoặc không phải protobuf trả unavailable, không coi là đã kiểm tra", async () => {
    const cut = fakeFetch(threat("xau.example.com/", 2).slice(0, 8));
    expect((await checkSafeBrowsing("momo.vn", { ...options, fetchFn: cut.fetchFn })).status).toBe("unavailable");
    const html = fakeFetch([60, 104, 62], 200, "text/html");
    expect((await checkSafeBrowsing("momo.vn", { ...options, fetchFn: html.fetchFn })).status).toBe("unavailable");
  });
});

describe("toLookupUrl", () => {
  it("bỏ tài khoản, mảnh và truy vấn chứa dữ liệu nhạy cảm", () => {
    expect(toLookupUrl("http://a:b@x.com/p?sdt=0912345678#frag")).toBe("http://x.com/p");
    expect(toLookupUrl("http://x.com/p?id=5")).toBe("http://x.com/p?id=5");
  });
});
