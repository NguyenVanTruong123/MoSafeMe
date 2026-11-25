import { describe, expect, it } from "vitest";
import { analyzeUrl } from "./analyze";
import { findOfficialBrand } from "./brands";
import { hasMixedScripts, toSkeleton } from "./confusables";
import { extractUrls } from "./extract";

describe("extractUrls: không nhận nhầm chữ thường", () => {
  it("bỏ chỗ thiếu dấu cách và tên tệp", () => {
    expect(extractUrls("xong rồi.Me đi chợ")).toEqual([]);
    expect(extractUrls("gửi file bao-cao.zip cho anh")).toEqual([]);
  });
  it("vẫn bắt tên miền giả có dấu và link .zip không phải tên tệp", () => {
    expect(extractUrls("vào mômo.vn")).toHaveLength(1);
    expect(extractUrls("Vào Momo-vn.Top ngay")).toHaveLength(1);
    expect(extractUrls("tải tại cap-nhat.zip")).toHaveLength(1);
    expect(extractUrls("file ở http://bao-cao.zip")).toHaveLength(1);
  });
});

describe("toSkeleton", () => {
  it("chuẩn hoá ký tự Cyrillic và Greek sang Latin", () => {
    expect(toSkeleton("m\u043Emo")).toBe("momo");
    expect(toSkeleton("\u0430\u0441b")).toBe("acb");
    expect(toSkeleton("sh\u03bfpee")).toBe("shopee");
    expect(toSkeleton("\u03B1\u03B9")).toBe("ai");
  });

  it("bỏ dấu tiếng Việt và đổi đ thành d", () => {
    expect(toSkeleton("điệnmáy")).toBe("dienmay");
    expect(toSkeleton("mômô-khuyếnmãi")).toBe("momo-khuyenmai");
  });

  it("thay 0→o, 1→l, rn→m, vv→w", () => {
    expect(toSkeleton("m0mo")).toBe("momo");
    expect(toSkeleton("za1o")).toBe("zalo");
    expect(toSkeleton("vietcornbank")).toBe("vietcombank");
    expect(toSkeleton("vvpay")).toBe("wpay");
  });
});

describe("hasMixedScripts", () => {
  it("phát hiện nhãn trộn Latin với Cyrillic hoặc Greek", () => {
    expect(hasMixedScripts("m\u043Emo")).toBe(true);
    expect(hasMixedScripts("sh\u03BFpee")).toBe(true);
  });

  it("trả về false khi chỉ có một hệ chữ viết", () => {
    expect(hasMixedScripts("momo")).toBe(false);
    expect(hasMixedScripts("việt-nam-2026")).toBe(false);
    expect(hasMixedScripts("\u043C\u043E\u043C\u043E")).toBe(false);
  });
});

describe("findOfficialBrand", () => {
  it("nhận tên miền chính thức và tên miền con hợp lệ", () => {
    expect(findOfficialBrand("momo.vn")?.id).toBe("momo");
    expect(findOfficialBrand("techcombank.com.vn")?.id).toBe("techcombank");
    expect(findOfficialBrand("www.techcombank.com")?.id).toBe("techcombank");
    expect(findOfficialBrand("login.dichvucong.gov.vn")?.id).toBe("dichvucong");
  });

  it("không nhận tên miền gần giống hoặc ghép hậu tố", () => {
    expect(findOfficialBrand("fakemomo.vn")).toBeUndefined();
    expect(findOfficialBrand("momo.vn.evil.com")).toBeUndefined();
    expect(findOfficialBrand("techcombank.com.xyz")).toBeUndefined();
  });
});

describe("extractUrls", () => {
  it("trích xuất tên miền trần từ câu tiếng Việt", () => {
    const text = "Đăng nhập tại vi-tri-an-2026.top, nhập số điện thoại";
    const res = extractUrls(text);
    expect(res).toHaveLength(1);
    expect(res[0]?.hostname).toBe("vi-tri-an-2026.top");
    expect(res[0]?.url).toBe("http://vi-tri-an-2026.top");
    expect(res[0]?.index).toBe(text.indexOf("vi-tri-an-2026.top"));
  });

  it("không bắt email thành link", () => {
    expect(extractUrls("Liên hệ lienhe@momo.vn để hỗ trợ")).toEqual([]);
    expect(extractUrls("Gửi về user.name@sub.momo.vn ngay")).toEqual([]);
  });

  it("không bắt số tiền, số có dấu chấm hoặc tên file", () => {
    expect(extractUrls("Chuyển 500.000đ hoặc 1.000 điểm, xem file.txt")).toEqual([]);
  });

  it("cắt dấu câu ở cuối bao gồm dấu chấm và ngoặc kép Việt", () => {
    const res = extractUrls('Truy cập https://momo.vn. hoặc “momo.vn/abc”!');
    expect(res).toHaveLength(2);
    expect(res[0]?.url).toBe("https://momo.vn");
    expect(res[1]?.url).toBe("http://momo.vn/abc");
  });

  it("cắt dấu ba chấm U+2026 và dấu đóng ngoặc cuối", () => {
    const res = extractUrls("(xem https://zalopay.vn/km…)");
    expect(res).toHaveLength(1);
    expect(res[0]?.url).toBe("https://zalopay.vn/km");
  });

  it("bỏ trùng theo url và giữ tối đa 20 kết quả", () => {
    const repeated = extractUrls("momo.vn và http://MOMO.VN");
    expect(repeated).toHaveLength(1);

    const many = Array.from({ length: 25 }, (_, i) => `site${i}.com`).join(" ");
    expect(extractUrls(many)).toHaveLength(20);
  });

  it("trích xuất link có địa chỉ IP", () => {
    const res = extractUrls("Vào http://192.168.1.10/login để xác nhận");
    expect(res).toHaveLength(1);
    expect(res[0]?.hostname).toBe("192.168.1.10");
  });
});

describe("analyzeUrl", () => {
  it("nhận diện https://momo.vn là chính thức và không có lookalike", () => {
    const res = analyzeUrl("https://momo.vn");
    expect(res.officialBrandId).toBe("momo");
    expect(res.signals.some((s) => s.code === "official_domain" && s.strength === "info")).toBe(
      true,
    );
    expect(res.signals.some((s) => s.code === "brand_lookalike")).toBe(false);
    expect(res.signals.some((s) => s.code === "brand_in_subdomain_or_path")).toBe(false);
  });

  it("nhận diện techcombank.com.vn và www.techcombank.com là chính thức", () => {
    expect(analyzeUrl("https://techcombank.com.vn").officialBrandId).toBe("techcombank");
    expect(analyzeUrl("https://www.techcombank.com").officialBrandId).toBe("techcombank");
  });

  it("phát hiện m0mo.vn, momo-vn.top, rnomo.vn là giả mạo MoMo", () => {
    for (const domain of ["m0mo.vn", "momo-vn.top", "rnomo.vn"]) {
      const res = analyzeUrl(domain);
      const lookalike = res.signals.find((s) => s.code === "brand_lookalike");
      expect(lookalike).toBeDefined();
      expect(lookalike?.strength).toBe("strong");
      expect(lookalike?.brandId).toBe("momo");
    }
  });

  it("phát hiện shoppe-nhiemvu.top là giả mạo Shopee bằng khoảng cách Levenshtein", () => {
    const res = analyzeUrl("shoppe-nhiemvu.top");
    const lookalike = res.signals.find((s) => s.code === "brand_lookalike");
    expect(lookalike?.strength).toBe("strong");
    expect(lookalike?.brandId).toBe("shopee");
  });

  it("phát hiện vietcornbank.com giả mạo Vietcombank", () => {
    const res = analyzeUrl("vietcornbank.com");
    const lookalike = res.signals.find((s) => s.code === "brand_lookalike");
    expect(lookalike?.strength).toBe("strong");
    expect(lookalike?.brandId).toBe("vietcombank");
  });

  it("phát hiện tên miền m\u043Emo.vn chứa chữ o Cyrillic (U+043E) có mixed_script và brand_lookalike", () => {
    const res = analyzeUrl("https://m\u043Emo.vn");
    expect(res.signals.some((s) => s.code === "mixed_script" && s.strength === "strong")).toBe(
      true,
    );
    expect(
      res.signals.some(
        (s) => s.code === "brand_lookalike" && s.strength === "strong" && s.brandId === "momo",
      ),
    ).toBe(true);
    expect(res.signals.some((s) => s.code === "punycode" && s.strength === "weak")).toBe(true);
  });

  it("phát hiện vietcombank.com.vn.secure-login.xyz có brand_in_subdomain_or_path và risky_tld", () => {
    const res = analyzeUrl("vietcombank.com.vn.secure-login.xyz");
    expect(
      res.signals.some(
        (s) =>
          s.code === "brand_in_subdomain_or_path" &&
          s.strength === "strong" &&
          s.brandId === "vietcombank",
      ),
    ).toBe(true);
    expect(res.signals.some((s) => s.code === "risky_tld" && s.strength === "weak")).toBe(true);
  });

  it("phát hiện google.com.vn.login-verify.top có brand_in_subdomain_or_path", () => {
    const res = analyzeUrl("google.com.vn.login-verify.top");
    expect(
      res.signals.some(
        (s) =>
          s.code === "brand_in_subdomain_or_path" &&
          s.strength === "strong" &&
          s.brandId === "google",
      ),
    ).toBe(true);
  });

  it("thương hiệu trong đường dẫn của tên miền lạ chỉ là tín hiệu phụ", () => {
    const res = analyzeUrl("https://abc.top/momo/login");
    expect(
      res.signals.some(
        (s) =>
          s.code === "brand_in_subdomain_or_path" &&
          s.strength === "weak" &&
          s.brandId === "momo",
      ),
    ).toBe(true);
  });

  it("bài báo nhắc tới thương hiệu không bị coi là giả mạo mạnh", () => {
    const res = analyzeUrl("https://tintuc.vn/momo-ra-mat-tinh-nang-moi");
    expect(res.signals.some((s) => s.strength === "strong")).toBe(false);
  });

  it("không báo nhầm từ thường gần giống tên ngắn", () => {
    for (const host of ["memo.vn", "bid.vn", "demo.vn", "tik.vn", "halo.vn", "passenger.com", "evnews.com"]) {
      const res = analyzeUrl(host);
      expect(res.signals.filter((s) => s.code === "brand_lookalike"), host).toEqual([]);
    }
  });

  it("vẫn bắt lỗi gõ cố ý ở tên dài", () => {
    expect(analyzeUrl("facebok-login.com").signals.some((s) => s.brandId === "facebook")).toBe(true);
    expect(analyzeUrl("vietconbank.com").signals.some((s) => s.brandId === "vietcombank")).toBe(true);
  });

  it("phát hiện http://192.168.1.10/login có ip_host và no_https", () => {
    const res = analyzeUrl("http://192.168.1.10/login");
    expect(res.registrableDomain).toBeNull();
    expect(res.signals.some((s) => s.code === "ip_host" && s.strength === "weak")).toBe(true);
    expect(res.signals.some((s) => s.code === "no_https" && s.strength === "weak")).toBe(true);
  });

  it("không phát no_https khi input không ghi scheme", () => {
    const res = analyzeUrl("m0mo.vn");
    expect(res.signals.some((s) => s.code === "no_https")).toBe(false);
  });

  it("phát hiện https://bit.ly/abc là url_shortener", () => {
    const res = analyzeUrl("https://bit.ly/abc");
    const shortener = res.signals.find((s) => s.code === "url_shortener");
    expect(shortener?.strength).toBe("weak");
    expect(shortener?.detail).toBe("Link rút gọn, chưa biết đích thật");
  });

  it("phát hiện https://user@evil.com có userinfo_at strong", () => {
    const res = analyzeUrl("https://user@evil.com");
    expect(res.signals.some((s) => s.code === "userinfo_at" && s.strength === "strong")).toBe(true);
  });

  it("không coi acbd.com là giả mạo ACB", () => {
    const res = analyzeUrl("acbd.com");
    expect(res.signals.some((s) => s.brandId === "acb")).toBe(false);
  });

  it("phát hiện cổng lạ và nhiều cấp subdomain", () => {
    const res = analyzeUrl("https://a.b.c.example.com:8443/login");
    expect(res.signals.some((s) => s.code === "nonstandard_port" && s.strength === "weak")).toBe(
      true,
    );
    expect(res.signals.some((s) => s.code === "many_subdomains" && s.strength === "weak")).toBe(
      true,
    );
  });

  it("vẫn kiểm tra no_https, userinfo_at, nonstandard_port với tên miền chính thức", () => {
    const res = analyzeUrl("http://user@momo.vn:8080/login");
    expect(res.officialBrandId).toBe("momo");
    expect(res.signals.some((s) => s.code === "official_domain")).toBe(true);
    expect(res.signals.some((s) => s.code === "no_https")).toBe(true);
    expect(res.signals.some((s) => s.code === "userinfo_at")).toBe(true);
    expect(res.signals.some((s) => s.code === "nonstandard_port")).toBe(true);
  });

  it("ném Error tiếng Việt khi URL không hợp lệ", () => {
    expect(() => analyzeUrl("")).toThrow(/URL không hợp lệ/);
    expect(() => analyzeUrl("javascript:alert(1)")).toThrow(/URL không hợp lệ/);
  });
});
