import { describe, expect, it } from "vitest";
import { DEMO_WARNED_ACCOUNTS } from "../account-list-demo";
import type { HopResponse } from "../redirects";
import type { Evidence } from "../schema";
import { composeResult } from "./compose";
import { findAccounts, findEmails, findPhones } from "./contacts";
import { collectFacts, type FactLookups, type GoogleLookup } from "./facts";
import { AiLabelsSchema, buildLabelPrompt, verifyLabels, type AiLabels } from "./labels";
import { DEMO_WARNED_PHONES } from "./phone-list";
import { applyRules, isSwappedBrand } from "./rules";

const AT = "2026-12-01T03:00:00.000Z";

type Fake = {
  redirects?: Record<string, string>;
  unreachable?: string[];
  googleBad?: string[];
  newDomains?: string[];
};

function lookups(fake: Fake = {}): FactLookups {
  return {
    requestHop: async (url): Promise<HopResponse> => {
      const key = url.hostname + url.pathname;
      if (fake.unreachable?.includes(url.hostname)) throw new Error("unreachable");
      const to = fake.redirects?.[key];
      return to ? { status: 301, location: to } : { status: 200, location: null };
    },
    google: async (text): Promise<GoogleLookup> => {
      const bad = fake.googleBad?.find((h) => text.includes(h));
      return {
        status: "checked",
        evidence: bad
          ? [{ level: "verified", reason: `Google Safe Browsing nghi ngờ địa chỉ http://${bad}/ là trang lừa đảo (phishing).` }]
          : [],
      };
    },
    domainAge: async (text): Promise<Evidence[]> => {
      const d = fake.newDomains?.find((h) => text.includes(h));
      return d ? [{ level: "verified", weight: "supporting", reason: `Tên miền ${d} mới được đăng ký 3 ngày trước.` }] : [];
    },
    warnedPhones: DEMO_WARNED_PHONES,
    warnedAccounts: DEMO_WARNED_ACCOUNTS,
  };
}

async function run(text: string, ai: AiLabels | null, fake: Fake = {}, extra: { qr?: { bankBin: string; accountNumber: string } } = {}) {
  const facts = await collectFacts({ text, qrAccount: extra.qr ?? null }, lookups(fake), AT);
  const labels = ai ? verifyLabels(AiLabelsSchema.parse(ai), facts) : null;
  const outcome = applyRules(facts, labels, true);
  return { facts, labels, outcome, result: composeResult(outcome, labels) };
}

const codes = (o: { hits: { code: string }[] }) => [...new Set(o.hits.map((h) => h.code))].sort();

describe("tìm email, số điện thoại, số tài khoản", () => {
  it("nhận ra hộp thư miễn phí", () => {
    expect(findEmails("Gửi về cskh.vcb@gmail.com hoặc hotro@vcb.com.vn.")).toEqual([
      { address: "cskh.vcb@gmail.com", domain: "gmail.com", free: true },
      { address: "hotro@vcb.com.vn", domain: "vcb.com.vn", free: false },
    ]);
  });

  it("phân loại số và bỏ số tiền", () => {
    const found = findPhones("Gọi 0912 345 678, tổng đài 1900 1234 hoặc +44 7911 123456. Phí 2000000 đồng.");
    expect(found.map((p) => p.kind)).toEqual(["mobile", "hotline", "foreign"]);
    expect(found[0]?.masked.endsWith("678")).toBe(true);
  });

  it("lấy số tài khoản và ngân hàng đứng gần", () => {
    expect(findAccounts("Chuyển vào STK 0000 1111 2222 Vietcombank, số tiền 500000 đồng")).toEqual([
      { accountNumber: "000011112222", bankBin: "970436" },
    ]);
  });
});

describe("luật N2 tráo chữ", () => {
  it("chỉ khớp khi phải đổi ký tự mới ra tên hãng", () => {
    expect(isSwappedBrand("vietc0mbank.xyz", "vietcombank")).toBe(true);
    expect(isSwappedBrand("rnomo-vn.com", "momo")).toBe(true);
    expect(isSwappedBrand("vietcombank.com.vn", "vietcombank")).toBe(false);
    expect(isSwappedBrand("momovn-qua.com", "momo")).toBe(false);
  });
});

describe("nhánh link", () => {
  it("Google cảnh báo thì Nguy hiểm (N1)", async () => {
    const { outcome } = await run("Nhận quà tại http://qua-tang.xyz/abc", null, { googleBad: ["qua-tang.xyz"] });
    expect(outcome.level).toBe("danger");
    expect(codes(outcome)).toContain("N1");
  });

  it("link rút gọn không mở được là Đáng ngờ (LK3), link thường chỉ ghi chú", async () => {
    const short = await run("Xem tại https://bit.ly/abc", null, { unreachable: ["bit.ly"] });
    expect(codes(short.outcome)).toEqual(["LK3"]);
    expect(short.outcome.level).toBe("caution");

    const normal = await run("Xem tại https://tin-tuc.com/bai-viet", { su_kien: [] }, { unreachable: ["tin-tuc.com"] });
    expect(normal.outcome.level).toBe("no_signal");
    expect(normal.outcome.groups[0]?.items[0]?.summary).toContain("Chưa mở được trang này");
  });

  it("đi theo đích và kiểm cả đích", async () => {
    const { outcome } = await run("Bấm https://bit.ly/x", null, {
      redirects: { "bit.ly/x": "https://moi-dang-ky.xyz/login" },
      newDomains: ["moi-dang-ky.xyz"],
    });
    expect(codes(outcome)).toEqual(["LK2"]);
    expect(outcome.groups[0]?.items[0]?.summary).toContain("Dẫn tới moi-dang-ky.xyz");
  });

  it("tráo chữ theo tên hãng AI đọc được là Nguy hiểm (N2)", async () => {
    const { outcome } = await run("Cập nhật tại https://vietc0mbank.xyz/login", {
      ten_mien: [{ ten_mien: "vietc0mbank.xyz", mao_danh: "co", bi_gia_mao: "Vietcombank", ten_hang: "vietcombank" }],
    });
    expect(codes(outcome)).toEqual(["MD1", "N2"]);
    expect(outcome.level).toBe("danger");
  });
});

describe("khi AI lỗi", () => {
  it("không luật nào khớp thì báo chưa phân tích xong, không hiện Chưa thấy dấu hiệu", async () => {
    const { outcome } = await run("Chào bạn, mai đi học nhé.", null);
    expect(outcome.incomplete).toBe(true);
  });

  it("luật không cần AI vẫn chạy", async () => {
    const { outcome, result } = await run("Gọi ngay 0123456781 để nhận hỗ trợ", null);
    expect(codes(outcome)).toEqual(["N3"]);
    expect(outcome.incomplete).toBe(false);
    expect(result.summary).toContain("Chưa phân tích được bằng AI");
  });
});

describe("nhánh email", () => {
  it("ngân hàng lên tiếng mà dùng hộp thư miễn phí là Đáng ngờ (EM1)", async () => {
    const text = "Ngân hàng Vietcombank thông báo: tài khoản bị khoá. Gửi ảnh CCCD về cskh.vcb@gmail.com.";
    const { outcome } = await run(text, {
      nguoi_noi: "to_chuc",
      loai_to_chuc: "ngan_hang",
      ten_hang: "vietcombank",
      trich_nguoi_noi: "Ngân hàng Vietcombank thông báo",
      su_kien: [],
    });
    expect(codes(outcome)).toEqual(["EM1"]);
  });

  it("bài kể lại thì không áp EM1", async () => {
    const text = "Mình vừa nhận mail từ cskh.momo@gmail.com bảo trúng thưởng, có ai bị giống không?";
    const { outcome } = await run(text, {
      nguoi_noi: "ke_lai",
      loai_to_chuc: "vi_dien_tu",
      trich_nguoi_noi: "Mình vừa nhận mail",
      su_kien: [{ ma: "NC3", trich: "có ai bị giống không?" }],
    });
    expect(outcome.level).toBe("no_signal");
  });
});

describe("nhánh số điện thoại và tài khoản", () => {
  it("tự xưng ngân hàng mà bảo gọi số di động là Đáng ngờ (DT1)", async () => {
    const text = "Em là nhân viên ngân hàng ACB, anh gọi lại em số 0912345678 để mở khoá thẻ.";
    const { outcome } = await run(text, {
      su_kien: [{ ma: "NC1", trich: "Em là nhân viên ngân hàng ACB", loai: "ngan_hang" }],
    });
    expect(codes(outcome)).toContain("DT1");
  });

  it("khớp danh sách tài khoản (N4) và số trong tin khác QR (TK3)", async () => {
    const listed = await run("Chuyển vào STK 000011112222 Vietcombank", { su_kien: [] });
    expect(codes(listed.outcome)).toEqual(["N4"]);

    const qr = await run("Chuyển vào STK 123456789 nhé", { su_kien: [] }, {}, { qr: { bankBin: "970422", accountNumber: "987654321" } });
    expect(codes(qr.outcome)).toEqual(["TK3"]);
  });

  it("tự xưng công an đòi chuyển vào tài khoản tạm giữ (TK4, ND2)", async () => {
    const text = "Công an TP đây. Chuyển tiền vào tài khoản tạm giữ số 123456789 để điều tra.";
    const { outcome } = await run(text, {
      su_kien: [
        { ma: "NC1", trich: "Công an TP đây", loai: "co_quan" },
        { ma: "TI4", trich: "Chuyển tiền vào tài khoản tạm giữ" },
      ],
    });
    expect(codes(outcome)).toEqual(expect.arrayContaining(["TK4", "ND2"]));
    expect(outcome.level).toBe("caution");
  });
});

describe("nhánh nội dung", () => {
  it("đòi OTP là Đáng ngờ (ND1); câu trích sai thì bỏ", async () => {
    const text = "Em là nhân viên MoMo, anh đọc giúp em mã OTP vừa gửi về máy.";
    const ok = await run(text, { su_kien: [{ ma: "BM1", trich: "anh đọc giúp em mã OTP" }] });
    expect(codes(ok.outcome)).toEqual(["ND1"]);

    const bad = await run(text, { su_kien: [{ ma: "BM1", trich: "gửi mã OTP cho tôi ngay" }] });
    expect(bad.outcome.level).toBe("no_signal");
    expect(bad.labels?.dropped).toBe(1);
  });

  it("bài cảnh báo bỏ qua luật nội dung (ND0)", async () => {
    const text = "Mọi người cẩn thận, có kẻ giả công an bắt chuyển tiền vào tài khoản tạm giữ, đừng làm theo.";
    const { outcome } = await run(text, {
      su_kien: [
        { ma: "NC3", trich: "Mọi người cẩn thận" },
        { ma: "TI4", trich: "chuyển tiền vào tài khoản tạm giữ" },
      ],
    });
    expect(outcome.level).toBe("no_signal");
  });
});

describe("lời gửi AI", () => {
  it("chỉ chứa bản đã che", async () => {
    const facts = await collectFacts({ text: "Gọi 0912345678, STK 123456789 Vietcombank" }, lookups(), AT);
    const prompt = buildLabelPrompt(facts);
    expect(prompt).not.toContain("0912345678");
    expect(prompt).not.toContain("123456789");
  });
});

describe("gộp link trùng", () => {
  it("link chỉ khác tham số theo dõi được tính là một", async () => {
    const { facts } = await run(
      "Đăng ký https://www.hocbong.com/vtv rồi https://www.hocbong.com/vtv?fbclid=IwZXh0bg&utm_source=fb",
      null,
    );
    expect(facts.links.map((l) => l.raw)).toEqual(["https://www.hocbong.com/vtv"]);
  });
});

describe("MD1 cần bên bị giả", () => {
  it("AI không chỉ ra bên bị giả thì không tính", async () => {
    const { outcome } = await run("Đăng ký tại https://www.hocbongs80.com/vtv", {
      ten_mien: [{ ten_mien: "www.hocbongs80.com", mao_danh: "co", ten_hang: "s80" }],
    });
    expect(codes(outcome)).toEqual([]);
  });
});

describe("ND8 cần dấu hiệu chính của kịch bản", () => {
  it("tin tuyển dụng không đòi nạp tiền thì không khớp kịch bản làm nhiệm vụ", async () => {
    const text = "Tuyển CTV like video, ngày kiếm 500k. Nhắn Telegram để nhận việc.";
    const { outcome } = await run(text, {
      su_kien: [
        { ma: "DU2", trich: "Tuyển CTV like video, ngày kiếm 500k" },
        { ma: "HD4", trich: "Nhắn Telegram để nhận việc" },
      ],
      kich_ban: "KB-05",
      trich_kb: "Tuyển CTV like video, ngày kiếm 500k",
    });
    expect(codes(outcome)).toEqual(["ND7"]);
  });
});
