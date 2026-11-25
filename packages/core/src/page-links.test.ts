import { describe, expect, it } from "vitest";
import type { LinkTarget } from "./link-target";
import { evidenceFromPageHost, filterPageLinks, pageUrlForCheck } from "./page-links";

const AT = "2026-11-26T05:00:00.000Z";
const FB_PAGE = "https://www.facebook.com/groups/123456";

describe("filterPageLinks", () => {
  it("bỏ qua tên người dùng, link bình luận và các domain cùng nhóm Facebook", () => {
    const targets: LinkTarget[] = [
      { text: "Nguyễn Văn A", href: "https://www.facebook.com/nguyen.van.a" },
      { text: "2 giờ", href: "https://www.facebook.com/groups/123456/posts/999?comment_id=111" },
      { text: "Xem video", href: "https://fb.watch/abc123/" },
      { text: "Nhắn tin", href: "https://www.messenger.com/t/10001" },
      { text: "Trang rút gọn", href: "https://fb.com/promo" },
      {
        text: "Bình luận qua link bọc nội bộ",
        href: "https://lm.facebook.com/l.php?u=https%3A%2F%2Fwww.facebook.com%2Fsomeone",
      },
    ];

    expect(filterPageLinks(targets, FB_PAGE)).toEqual({ links: [], skipped: 6 });
  });

  it("giữ nguyên target gốc khi l.facebook.com bọc link trỏ ra ngoài", () => {
    const externalWrapped: LinkTarget = {
      text: "Nhận quà ngay",
      href: "https://l.facebook.com/l.php?u=https%3A%2F%2Fmomo-tri-an.top%2Fqua&h=AT0",
    };

    const out = filterPageLinks([externalWrapped], FB_PAGE);
    expect(out.skipped).toBe(0);
    expect(out.links).toEqual([externalWrapped]);
    expect(out.links[0]).toBe(externalWrapped);
  });

  it("giữ link có chữ hiển thị là momo.vn dù href trỏ về chính Facebook", () => {
    const spoofedText: LinkTarget = {
      text: "momo.vn",
      href: "https://www.facebook.com/fake-momo-page",
    };
    const disguisedText: LinkTarget = {
      text: "momo[.]vn",
      href: "https://www.facebook.com/another-fake",
    };

    const out = filterPageLinks([spoofedText, disguisedText], FB_PAGE);
    expect(out).toEqual({ links: [spoofedText, disguisedText], skipped: 0 });
  });

  it("giữ các địa chỉ ngoài trang đang xem", () => {
    const external: LinkTarget = { text: "Xem chi tiết", href: "https://shopee.vn/khuyen-mai" };
    const googleWrapped: LinkTarget = {
      text: "Mở link",
      href: "https://www.google.com/url?q=https%3A%2F%2Fexample.org%2Ftest",
    };

    const out = filterPageLinks([external, googleWrapped], FB_PAGE);
    expect(out).toEqual({ links: [external, googleWrapped], skipped: 0 });
  });

  it("đếm skipped theo số href khác nhau bị bỏ và bỏ qua href không phải http/https", () => {
    const targets: LinkTarget[] = [
      { text: "Tên A", href: "https://www.facebook.com/user-a" },
      { text: "Ảnh A", href: "https://www.facebook.com/user-a" },
      { text: "1 giờ", href: "https://www.facebook.com/post-1" },
      { text: "Email", href: "mailto:hotro@facebook.com" },
      { text: "Script", href: "javascript:void(0)" },
      { text: "Neo", href: "#comments" },
    ];

    expect(filterPageLinks(targets, FB_PAGE)).toEqual({ links: [], skipped: 2 });
  });

  it("giữ tất cả link http/https khi pageUrl không hợp lệ", () => {
    const targets: LinkTarget[] = [
      { text: "A", href: "https://www.facebook.com/a" },
      { text: "B", href: "https://example.com/b" },
      { text: "Mail", href: "mailto:a@example.com" },
    ];

    expect(filterPageLinks(targets, "not-a-url")).toEqual({ links: targets.slice(0, 2), skipped: 0 });
    expect(filterPageLinks(targets, "chrome://extensions")).toEqual({
      links: targets.slice(0, 2),
      skipped: 0,
    });
    expect(filterPageLinks(targets, "")).toEqual({ links: targets.slice(0, 2), skipped: 0 });
  });

  it("phân biệt tên miền riêng tư (github.io) và hỗ trợ fallback hostname (localhost)", () => {
    const githubOut = filterPageLinks(
      [
        { text: "Cùng trang", href: "https://shop1.github.io/about" },
        { text: "Trang khác", href: "https://shop2.github.io/login" },
      ],
      "https://shop1.github.io/",
    );
    expect(githubOut).toEqual({
      links: [{ text: "Trang khác", href: "https://shop2.github.io/login" }],
      skipped: 1,
    });

    const localOut = filterPageLinks(
      [
        { text: "Cùng localhost", href: "http://localhost:8080/home" },
        { text: "Ngoài", href: "https://example.com/" },
      ],
      "http://localhost:3000/app",
    );
    expect(localOut).toEqual({
      links: [{ text: "Ngoài", href: "https://example.com/" }],
      skipped: 1,
    });
  });
});

describe("pageUrlForCheck", () => {
  it("trả về URL chuẩn cho tên miền công khai hợp lệ", () => {
    expect(pageUrlForCheck("momo-tri-an.top")).toBe("http://momo-tri-an.top/");
    expect(pageUrlForCheck("www.momo.vn")).toBe("http://www.momo.vn/");
    expect(pageUrlForCheck("WWW.MOMO.VN")).toBe("http://www.momo.vn/");
  });

  it("trả về null cho các trường hợp xấu", () => {
    const badHosts = [
      "",
      "localhost",
      "127.0.0.1",
      "192.168.1.1",
      "::1",
      "[::1]",
      "intranet",
      "momo.internal",
      "vn",
      "com",
      "momo.vn/login",
      "momo.vn?ref=1",
      "user@momo.vn",
      "momo.vn:8080",
      "momo.vn#top",
      " momo.vn",
      "momo vn",
      "https://momo.vn",
    ];

    for (const host of badHosts) {
      expect(pageUrlForCheck(host)).toBeNull();
    }
  });
});

describe("evidenceFromPageHost", () => {
  it("tạo bằng chứng verified mạnh cho momo-tri-an.top", () => {
    const out = evidenceFromPageHost("momo-tri-an.top", AT);
    expect(out.length).toBeGreaterThan(0);

    for (const ev of out) {
      expect(ev.level).toBe("verified");
      expect(ev.weight).toBeUndefined();
      expect("weight" in ev).toBe(false);
      expect(ev.reason.startsWith("Trang bạn đang xem: ")).toBe(true);
      expect(ev.reason.endsWith(".")).toBe(true);
      expect(ev.source).toEqual({
        name: "ScamLens VN: phân tích địa chỉ trang đang xem",
        checkedAt: AT,
      });
    }

    expect(out[0]?.reason).toContain("MoMo");
  });

  it("trả mảng rỗng cho tên miền chính thức, host không hợp lệ và tên miền chỉ có tín hiệu yếu", () => {
    expect(evidenceFromPageHost("www.momo.vn", AT)).toEqual([]);
    expect(evidenceFromPageHost("facebook.com", AT)).toEqual([]);
    expect(evidenceFromPageHost("localhost", AT)).toEqual([]);
    expect(evidenceFromPageHost("127.0.0.1", AT)).toEqual([]);
    expect(evidenceFromPageHost("momo.vn/login", AT)).toEqual([]);
    expect(evidenceFromPageHost("tin-tuc-binh-thuong.top", AT)).toEqual([]);
  });
});
