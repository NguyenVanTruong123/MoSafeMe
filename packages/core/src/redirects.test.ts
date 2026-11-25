import { describe, expect, it } from "vitest";
import { levelFromSystemEvidence } from "./finalize";
import { isPublicAddress } from "./ip-guard";
import { inspectDestinations, uniqueEvidence } from "./link-check";
import {
  BlockedTargetError,
  evidenceFromRedirects,
  followRedirects,
  pickLinksToFollow,
  redirectDestinations,
  type RequestHop,
} from "./redirects";

const AT = "2026-11-25T10:00:00.000Z";

/** Máy chủ giả: map địa chỉ → nơi chuyển tới; không có trong map thì trả 200. */
function fakeHop(routes: Record<string, string>, visited: string[] = []): RequestHop {
  return async (url) => {
    visited.push(url.toString());
    const location = routes[url.toString()];
    return location ? { status: 302, location } : { status: 200, location: null };
  };
}

describe("isPublicAddress", () => {
  it.each(["8.8.8.8", "113.161.0.1", "172.32.0.1", "2606:4700::1111", "2001:4860:4860::8888"])("cho phép %s", (ip) => {
    expect(isPublicAddress(ip)).toBe(true);
  });

  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "255.255.255.255",
    "::1",
    "::",
    "::ffff:127.0.0.1",
    "::ffff:8.8.8.8",
    "fe80::1",
    "fe80::1%eth0",
    "fd00::1",
    "64:ff9b::7f00:1",
    "2002:7f00:1::",
    "2001::1",
    "2001:db8::1",
    "010.0.0.1",
    "localhost",
    "",
  ])("chặn %j", (ip) => {
    expect(isPublicAddress(ip)).toBe(false);
  });
});

describe("followRedirects", () => {
  it("đi tới đích cuối, hiểu đường dẫn tương đối", async () => {
    const hop = fakeHop({
      "http://bit.ly/abc": "https://x.co/def",
      "https://x.co/def": "/ghi",
      "https://x.co/ghi": "http://momo-nhanqua.top/",
    });
    expect(await followRedirects("http://bit.ly/abc", hop)).toEqual({
      start: "http://bit.ly/abc",
      final: "http://momo-nhanqua.top/",
      status: "ok",
    });
  });

  it.each([
    "http://127.0.0.1/",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/",
    "http://2130706433/",
    "http://x.co:8080/",
    "file:///etc/passwd",
  ])("dừng trước khi gửi yêu cầu tới %s", async (target) => {
    const visited: string[] = [];
    const out = await followRedirects("http://bit.ly/a", fakeHop({ "http://bit.ly/a": target }, visited));
    expect(out.status).toBe("blocked");
    expect(visited).toEqual(["http://bit.ly/a"]);
  });

  it("máy chủ báo đích bị chặn (tên miền trỏ về mạng nội bộ)", async () => {
    const hop: RequestHop = async () => {
      throw new BlockedTargetError();
    };
    expect((await followRedirects("http://noi-bo.example.com/", hop)).status).toBe("blocked");
  });

  it("lỗi mạng và vòng lặp", async () => {
    const down: RequestHop = async () => {
      throw new Error("ECONNREFUSED");
    };
    expect((await followRedirects("http://a.com/", down)).status).toBe("unreachable");
    const visited: string[] = [];
    const loop = fakeHop({ "http://a.com/": "http://a.com/" }, visited);
    expect((await followRedirects("http://a.com/", loop)).status).toBe("too_many");
    expect(visited).toHaveLength(6);
  });

  it("không gửi tài khoản trong URL", async () => {
    const visited: string[] = [];
    await followRedirects("http://user:pw@a.com/x#y", fakeHop({}, visited));
    expect(visited).toEqual(["http://a.com/x"]);
  });
});

describe("chọn link và bằng chứng", () => {
  it("bỏ link chính thức, ưu tiên link rút gọn, tối đa 3", () => {
    const picked = pickLinksToFollow("momo.vn a.com b.com c.com bit.ly/z");
    expect(picked[0]).toBe("http://bit.ly/z");
    expect(picked).toHaveLength(3);
    expect(picked.join()).not.toContain("momo.vn");
  });

  it("chỉ báo khi sang tên miền khác; tất cả là dấu hiệu phụ", () => {
    const results = [
      { start: "http://a.com/", final: "https://www.a.com/home", status: "ok" as const },
      { start: "http://bit.ly/x", final: "http://momo-nhanqua.top/", status: "ok" as const },
    ];
    const out = evidenceFromRedirects(results, AT);
    expect(out).toHaveLength(1);
    expect(out[0]?.reason).toContain("momo-nhanqua.top");
    expect(out[0]?.weight).toBe("supporting");
    expect(redirectDestinations(results)).toEqual(["http://momo-nhanqua.top/"]);
  });
});

describe("inspectDestinations", () => {
  it("link rút gọn tới tên miền giả mạo thành bằng chứng mạnh", async () => {
    const hop = fakeHop({ "http://bit.ly/abc": "http://momo-nhanqua.top/" });
    const out = await inspectDestinations("nhận quà bit.ly/abc", hop, AT);
    expect(out.visitedLinks).toBe(1);
    expect(out.lookupText).toContain("http://momo-nhanqua.top/");
    expect(levelFromSystemEvidence(out.evidence)).toBe("danger");
    expect(uniqueEvidence([...out.evidence, ...out.evidence])).toHaveLength(out.evidence.length);
  });

  it("không có link thì không truy cập gì", async () => {
    const visited: string[] = [];
    const out = await inspectDestinations("đi ăn không", fakeHop({}, visited), AT);
    expect(visited).toEqual([]);
    expect(out.evidence).toEqual([]);
  });
});
