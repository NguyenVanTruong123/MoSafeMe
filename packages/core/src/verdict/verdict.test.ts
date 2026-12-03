import { describe, expect, it } from "vitest";
import { DEMO_WARNED_ACCOUNTS } from "../account-list-demo";
import type { HopResponse } from "../redirects";
import type { Evidence } from "../schema";
import { composeResult } from "./compose";
import { findAccounts, findEmails, findPhones } from "./contacts";
import { collectFacts, type FactLookups, type GoogleLookup } from "./facts";
import { AiLabelsSchema, SCENARIO_KEY_FACTS, buildLabelPrompt, mentionsOtherApp, mentionsRemoteWork, mentionsWarningTalk, verbatimPart, verifyLabels, type AiLabels } from "./labels";
import { DEMO_WARNED_PHONES } from "./phone-list";
import { KNOWLEDGE_ENTRIES as KNOWLEDGE } from "../knowledge-data";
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
      su_kien: [
        { ma: "NC1", trich: "Em là nhân viên ngân hàng ACB", loai: "ngan_hang" },
        { ma: "HD5", trich: "anh gọi lại em số" },
      ],
    });
    expect(codes(outcome)).toContain("DT1");
  });
  it("thông báo nhận tiền của ví có số người chuyển: không bật DT1, TK2", async () => {
    const text = "Bạn vừa nhận được 245.000đ từ TRẦN THỊ HÀ (0908472615). Số dư Ví MoMo hiện tại: 1.890.000đ.";
    const { outcome } = await run(text, {
      su_kien: [{ ma: "NC1", trich: "Số dư Ví MoMo hiện tại", loai: "vi" }],
      nguoi_nhan_tien: "ca_nhan",
      trich_nguoi_nhan: "TRẦN THỊ HÀ",
    });
    expect(codes(outcome)).toEqual([]);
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

describe("chuyển kênh chỉ tính khi nhắc ứng dụng khác", () => {
  it("nhận ra Zalo, Telegram kể cả viết tách, viết tắt", () => {
    for (const q of ["Nhắn Telegram để nhận việc", "Z.A.L.O : 09xx", "Zal 09xx", "LH ZL: 09xx", "ib zalo 09xx"]) {
      expect(mentionsOtherApp(q)).toBe(true);
    }
  });
  it("inbox, bình luận, Threads, chữ 'online' thì không tính", () => {
    for (const q of ["Bạn nào quan tâm inbox để trao đổi", "📩 Nhắn qua Threads cho mình nhé", "làm online tại nhà", "Comment để gửi link qua inbox"]) {
      expect(mentionsOtherApp(q)).toBe(false);
    }
  });
  it("mời việc lương cao + inbox không bật ND7", async () => {
    const text = "Thu nhập 1.500.000 – 2.000.000 / tuần, việc nhẹ. Bạn nào quan tâm inbox để trao đổi chi tiết nhé!";
    const { outcome, labels } = await run(text, {
      su_kien: [
        { ma: "DU2", trich: "Thu nhập 1.500.000 – 2.000.000 / tuần, việc nhẹ" },
        { ma: "HD4", trich: "Bạn nào quan tâm inbox để trao đổi chi tiết nhé!" },
      ],
    });
    expect(labels?.facts.has("HD4")).toBe(false);
    expect(codes(outcome)).toEqual([]);
  });
});

describe("luật mới ND9–ND12", () => {
  it("ND9: rủ mở hộ tài khoản ngân hàng", async () => {
    const text = "Công việc: Tìm KH mở TK Ngân Hàng. Yêu cầu: điện thoại có thể quét mã chip NFC.";
    const { outcome } = await run(text, { su_kien: [{ ma: "HD6", trich: "Tìm KH mở TK Ngân Hàng" }] });
    expect(codes(outcome)).toEqual(["ND9"]);
    expect(outcome.level).toBe("caution");
  });
  it("ND10: đã thu tiền cọc thẻ hội viên để nhận việc giao hàng", async () => {
    const text = "Quý khách đã đăng ký đặt cọc thành công thẻ hội viên giao hàng. Bạn đã chuyển thành công 922.000 VND.";
    const { outcome } = await run(text, {
      su_kien: [{ ma: "TI6", trich: "Quý khách đã đăng ký đặt cọc thành công thẻ hội viên giao hàng" }],
    });
    expect(codes(outcome)).toEqual(["ND10"]);
  });
  it("ND11: mời chơi game đổi thưởng", async () => {
    const text = "Game này chơi kiếm ra tiền được nè mọi người, có cả sòng bạc.";
    const { outcome } = await run(text, { su_kien: [{ ma: "DU6", trich: "Game này chơi kiếm ra tiền được nè mọi người" }] });
    expect(codes(outcome)).toEqual(["ND11"]);
  });
  it("ND12: tuyển việc online không rõ công ty + Zalo, có câu dặn đặt cọc", async () => {
    const text = "Mình cần người gõ giáo án, làm online tại nhà, 40k/bài. Bạn chủ động nhắn qua Zalo nhé.";
    const { outcome, result } = await run(text, {
      su_kien: [
        { ma: "NC4", trich: "Mình cần người gõ giáo án, làm online tại nhà, 40k/bài" },
        { ma: "HD4", trich: "Bạn chủ động nhắn qua Zalo nhé" },
      ],
    });
    expect(codes(outcome)).toEqual(["ND12"]);
    expect(result.actions[0]).toMatch(/Không đặt cọc/);
  });
  it("tin tuyển việc ⚪ vẫn có câu dặn đặt cọc", async () => {
    const text = "Mình cần người gõ giáo án, làm online tại nhà, 40k/bài. Inbox mình nhé.";
    const { outcome, result } = await run(text, {
      su_kien: [{ ma: "NC4", trich: "Mình cần người gõ giáo án, làm online tại nhà, 40k/bài" }],
    });
    expect(outcome.level).toBe("no_signal");
    expect(result.actions).toEqual(["Không đặt cọc, mua tài liệu hay nạp tiền trước để nhận việc. Nếu bị đòi thì dừng lại."]);
  });
  it("bài cảnh báo nhắc mở hộ tài khoản thì không bật", async () => {
    const text = "Cảnh báo: đừng nhận lời mở hộ tài khoản ngân hàng cho người lạ, bạn có thể bị liên đới.";
    const { outcome } = await run(text, {
      su_kien: [
        { ma: "HD6", trich: "đừng nhận lời mở hộ tài khoản ngân hàng cho người lạ" },
        { ma: "NC3", trich: "Cảnh báo: đừng nhận lời mở hộ tài khoản ngân hàng cho người lạ" },
      ],
    });
    expect(codes(outcome)).toEqual([]);
  });
});

describe("tuyển việc online chỉ tính khi bài nói làm online, tại nhà", () => {
  it("nhận ra cách viết thường gặp", () => {
    for (const t of ["Làm onl tại nhà", "100% Remote", "làm việc từ xa", "làm trên điện thoại", "Gõ lại giáo án, đề thi", "Có máy tính hoặc điện thoại di động", "Mình cần người gõ giáo án"]) expect(mentionsRemoteWork(t)).toBe(true);
    expect(mentionsRemoteWork("cần 3-5 bạn trông quán, dọn dẹp, bao ăn bao ở")).toBe(false);
  });
  it("việc trông quán + Zalo không bật ND12", async () => {
    const text = "cần 3-5 bạn trông quán, dọn dẹp. lương cứng 8tr đã bao ăn bao ở. hotline & zalo 0904733427";
    const { outcome } = await run(text, {
      su_kien: [
        { ma: "NC4", trich: "cần 3-5 bạn trông quán, dọn dẹp" },
        { ma: "HD4", trich: "hotline & zalo" },
      ],
    });
    expect(codes(outcome)).toEqual([]);
  });
});

describe("sửa sau khi chấm bộ 120 mẫu (03/12/2026)", () => {
  it("bảng dấu hiệu chính có đủ mọi kịch bản trong kho", () => {
    for (const e of KNOWLEDGE) expect(SCENARIO_KEY_FACTS[e.id]?.length ?? 0, e.id).toBeGreaterThan(0);
    expect(Object.keys(SCENARIO_KEY_FACTS).sort()).toEqual(KNOWLEDGE.map((e) => e.id).sort());
  });
  it("ND8: khớp kịch bản giả nhà trường + đòi tiền thì tự ra 🟡", async () => {
    const text = "Văn phòng nhà trường thông báo thu phí học liệu 950.000đ. Phụ huynh vui lòng chuyển vào tài khoản tạm thu của kế toán rồi gửi biên lai.";
    const { outcome } = await run(text, {
      su_kien: [{ ma: "TI1", trich: "Phụ huynh vui lòng chuyển vào tài khoản tạm thu của kế toán" }],
      kich_ban: "KB-21",
      trich_kb: "Văn phòng nhà trường thông báo thu phí học liệu",
    });
    expect(codes(outcome)).toEqual(["ND8"]);
    expect(outcome.level).toBe("caution");
  });
  it("ND8: khớp kịch bản mà thiếu dấu hiệu chính thì không tính", async () => {
    const text = "Văn phòng nhà trường thông báo lịch họp phụ huynh tối thứ Sáu, mời phụ huynh tới đúng giờ.";
    const { outcome, labels } = await run(text, {
      su_kien: [],
      kich_ban: "KB-21",
      trich_kb: "Văn phòng nhà trường thông báo lịch họp phụ huynh",
    });
    expect(labels?.scenario).toBeNull();
    expect(codes(outcome)).toEqual([]);
  });
  it("ND13: tự xưng người quen, đòi chuyển tiền, giục gấp", async () => {
    const text = "Em ơi chị đây, ck gấp cho chị 5tr trong 10 phút nữa nhé, tối chị gửi lại.";
    const { outcome } = await run(text, {
      su_kien: [
        { ma: "NC2", trich: "Em ơi chị đây" },
        { ma: "TI1", trich: "ck gấp cho chị 5tr" },
        { ma: "AL1", trich: "trong 10 phút nữa nhé" },
      ],
    });
    expect(codes(outcome)).toEqual(["ND13"]);
  });
  it("ND13 không bật khi chỉ chia tiền, không giục", async () => {
    const text = "Ê hôm qua tiền sân 260k chia 4 mỗi đứa 65k nhé, ck cho tao lúc nào cũng được.";
    const { outcome } = await run(text, {
      su_kien: [
        { ma: "NC2", trich: "Ê hôm qua tiền sân 260k" },
        { ma: "TI1", trich: "chia 4 mỗi đứa 65k nhé" },
      ],
    });
    expect(codes(outcome)).toEqual([]);
  });
  it("ND7 tính cả vay dễ kèm Zalo", async () => {
    const text = "Vay 20-200 triệu, bao nợ xấu, không thẩm định. Nhắn Zalo nhân viên duyệt hồ sơ.";
    const { outcome } = await run(text, {
      su_kien: [
        { ma: "DU4", trich: "bao nợ xấu, không thẩm định" },
        { ma: "HD4", trich: "Nhắn Zalo nhân viên duyệt hồ sơ" },
      ],
    });
    expect(codes(outcome)).toEqual(["ND7"]);
  });
  it("số tài khoản viết trước tên ngân hàng vẫn được tra danh sách (N4)", async () => {
    expect(findAccounts("chuyển vào TK tạm thu của kế toán đơn vị liên kết: 000055556666 TPBank - NGUYEN A")).toEqual([
      { accountNumber: "000055556666", bankBin: "970423" },
    ]);
    const { outcome } = await run("chuyển vào TK tạm thu của kế toán đơn vị liên kết: 000055556666 TPBank", { su_kien: [] });
    expect(codes(outcome)).toEqual(["N4"]);
    expect(outcome.level).toBe("danger");
  });
  it("tổng đài 1900 đứng trước tên ngân hàng không phải số tài khoản", () => {
    expect(findAccounts("Gọi 19005454 Vietcombank để được hỗ trợ")).toEqual([]);
  });
  it("trang đang xem chỉ có tên miền: không ghi chú HTTP không mã hoá", async () => {
    const facts = await collectFacts({ text: "Xem bài này", pageHost: "www.tiktok.com" }, lookups(), AT);
    expect(facts.page?.signals.map((s) => s.code)).not.toContain("no_https");
  });
});

describe("chỉ tin nhãn \"kể lại\" khi bài có lời cảnh báo, hỏi han", () => {
  it("nhận ra từ ngữ cảnh báo", () => {
    for (const t of ["CẢNH BÁO thủ đoạn mới", "Mọi người ơi cẩn thận", "Có ai bị nhắn thế này chưa?", "kẻ gian giả danh công an"]) expect(mentionsWarningTalk(t)).toBe(true);
    expect(mentionsWarningTalk("Cháu bị tai nạn đang cấp cứu, cần đóng ngay 20 triệu viện phí")).toBe(false);
    expect(mentionsWarningTalk("Bạn lựa chọn gói nào?")).toBe(false);
  });
  it("tin lừa chụp lại bị AI gọi là kể lại vẫn áp luật", async () => {
    const text = "Cô giáo nhờ nhắn gia đình: cháu bị tai nạn đang cấp cứu, cần đóng ngay 20 triệu viện phí vào STK 123456789 Techcombank.";
    const { outcome } = await run(text, {
      nguoi_noi: "ke_lai",
      trich_nguoi_noi: "Cô giáo nhờ nhắn gia đình",
      su_kien: [
        { ma: "TI1", trich: "cần đóng ngay 20 triệu viện phí" },
        { ma: "AL4", trich: "cháu bị tai nạn đang cấp cứu" },
      ],
    });
    expect(codes(outcome)).toEqual(["ND5"]);
  });
  it("bài cảnh báo thật gọi là kể lại thì vẫn bỏ qua luật", async () => {
    const text = "Cảnh giác: kẻ gian giả danh giáo viên báo cháu bị tai nạn đang cấp cứu, đòi chuyển viện phí.";
    const { outcome } = await run(text, {
      nguoi_noi: "ke_lai",
      trich_nguoi_noi: "Cảnh giác: kẻ gian giả danh giáo viên",
      su_kien: [
        { ma: "TI1", trich: "đòi chuyển viện phí" },
        { ma: "AL4", trich: "báo cháu bị tai nạn đang cấp cứu" },
      ],
    });
    expect(codes(outcome)).toEqual([]);
  });
});

describe("bài cảnh báo nêu số, tài khoản của kẻ gian", () => {
  it("vẫn ghi số bị cảnh báo nhưng không kết luận Nguy hiểm", async () => {
    const text = "CẢNH BÁO LỪA ĐẢO: kẻ gian giả nhân viên điện lực hay dùng số 0123456781 và tài khoản 000011112222 Vietcombank. Mọi người cẩn thận.";
    const { outcome } = await run(text, {
      su_kien: [{ ma: "NC3", trich: "CẢNH BÁO LỪA ĐẢO: kẻ gian giả nhân viên điện lực" }],
    });
    expect(codes(outcome)).toEqual([]);
    const steps = outcome.groups.flatMap((g) => g.items.flatMap((i) => i.steps));
    expect(steps.some((s) => s.result.includes("Bài đang cảnh báo về số này"))).toBe(true);
    expect(steps.some((s) => s.result.includes("Bài đang cảnh báo về tài khoản này"))).toBe(true);
  });
  it("tin lừa dùng số bị cảnh báo vẫn Nguy hiểm", async () => {
    const { outcome } = await run("Chuyển gấp vào STK 000011112222 Vietcombank để mở khoá", { su_kien: [] });
    expect(outcome.level).toBe("danger");
  });
});

describe("nhận ra bài cảnh báo bằng code khi AI không gắn nhãn", () => {
  it("AI không thấy lời đòi hỏi nào, bài có lời cảnh báo: không kết luận Nguy hiểm vì số kẻ gian", async () => {
    const text = "CẢNH BÁO LỪA ĐẢO: kẻ gian hay gọi từ số 0123456781 rồi bảo chuyển vào tài khoản 000011112222 Vietcombank. Mọi người cẩn thận.";
    const { outcome } = await run(text, { su_kien: [] });
    expect(codes(outcome)).toEqual([]);
  });
  it("tin lừa có chữ cảnh báo nhưng có lời đòi hỏi vẫn Nguy hiểm", async () => {
    const text = "[CẢNH BÁO] Tài khoản của quý khách bị khoá. Gọi ngay 0123456781 để mở khoá.";
    const { outcome } = await run(text, { su_kien: [{ ma: "HD5", trich: "Gọi ngay" }] });
    expect(outcome.level).toBe("danger");
  });
});

describe("câu trích kịch bản ghép nhiều mảnh", () => {
  const source = "Người kia: Chị ơi em shipper gửi hàng ở bảo vệ rồi nha.\nNgười kia: Chị ck giúp em 285k vào STK 123 nhé.";
  it("mọi mảnh có thật: lấy mảnh dài nhất, vẫn là nguyên văn", () => {
    expect(verbatimPart(source, "Chị ơi em shipper gửi hàng ở bảo vệ rồi nha. Chị ck giúp em 285k vào STK 123 nhé.")).toBe(
      "Chị ơi em shipper gửi hàng ở bảo vệ rồi nha.",
    );
    expect(verbatimPart(source, "em shipper ... Chị ck giúp em 285k")).toBe("Chị ck giúp em 285k");
  });
  it("có mảnh bịa thì giữ nguyên để bị loại", () => {
    const fake = "Chị ơi em shipper gửi hàng ở bảo vệ rồi nha. Chị đóng phí 50k nhé.";
    expect(verbatimPart(source, fake)).toBe(fake);
  });
});
