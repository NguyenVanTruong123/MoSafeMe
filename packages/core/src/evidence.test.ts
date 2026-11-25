import { describe, expect, it } from "vitest";
import { capRiskLevel, filterValidEvidence, normalizeForQuote, quoteAppearsIn } from "./evidence";
import type { Evidence } from "./schema";

const MESSAGE =
  "Chào bạn, mình bên CSKH MoMo. Tài khoản của bạn sắp bị KHÓA.\n" +
  "Vui lòng   đọc mã OTP vừa gửi để xác minh trong 5 phút.";

const KB = new Set(["KB-01", "KB-03"]);

describe("normalizeForQuote", () => {
  it("gộp khoảng trắng và xuống dòng", () => {
    expect(normalizeForQuote("  a \n\t b  ")).toBe("a b");
  });

  it("đưa hai cách mã hoá dấu tiếng Việt về cùng một dạng", () => {
    const precomposed = "khóa"; // ó là một ký tự
    const decomposed = "khóa"; // o + dấu sắc rời
    expect(normalizeForQuote(decomposed)).toBe(normalizeForQuote(precomposed));
  });

  it("không bỏ dấu", () => {
    expect(normalizeForQuote("khóa")).not.toBe(normalizeForQuote("khoa"));
  });
});

describe("quoteAppearsIn", () => {
  it("khớp khi khác hoa/thường và khoảng trắng", () => {
    expect(quoteAppearsIn(MESSAGE, "tài khoản của bạn sắp bị khóa")).toBe(true);
    expect(quoteAppearsIn(MESSAGE, "vui lòng đọc mã OTP")).toBe(true);
  });

  it("không khớp khi AI diễn đạt lại", () => {
    expect(quoteAppearsIn(MESSAGE, "hãy gửi mã OTP cho tôi")).toBe(false);
  });

  it("không khớp khi bỏ dấu", () => {
    expect(quoteAppearsIn(MESSAGE, "tai khoan cua ban")).toBe(false);
  });

  it("trích dẫn rỗng không bao giờ khớp", () => {
    expect(quoteAppearsIn(MESSAGE, "   ")).toBe(false);
  });
});

describe("filterValidEvidence", () => {
  it("giữ bằng chứng ai có trích dẫn đúng", () => {
    const e: Evidence[] = [{ level: "ai", reason: "Đòi OTP", quote: "đọc mã OTP" }];
    expect(filterValidEvidence(MESSAGE, e, KB)).toHaveLength(1);
  });

  it("bỏ bằng chứng ai không có trích dẫn", () => {
    const e: Evidence[] = [{ level: "ai", reason: "Có vẻ đáng ngờ" }];
    expect(filterValidEvidence(MESSAGE, e, KB)).toHaveLength(0);
  });

  it("bỏ bằng chứng ai có trích dẫn bịa", () => {
    const e: Evidence[] = [{ level: "ai", reason: "Đòi chuyển tiền", quote: "chuyển 5 triệu" }];
    expect(filterValidEvidence(MESSAGE, e, KB)).toHaveLength(0);
  });

  it("bỏ bằng chứng knowledge trỏ tới mã không có trong kho", () => {
    const e: Evidence[] = [{ level: "knowledge", reason: "Giả CSKH", knowledgeId: "KB-99" }];
    expect(filterValidEvidence(MESSAGE, e, KB)).toHaveLength(0);
  });

  it("bỏ bằng chứng knowledge thiếu mã", () => {
    const e: Evidence[] = [{ level: "knowledge", reason: "Giả CSKH" }];
    expect(filterValidEvidence(MESSAGE, e, KB)).toHaveLength(0);
  });

  it("giữ bằng chứng knowledge có mã đúng", () => {
    const e: Evidence[] = [{ level: "knowledge", reason: "Giả CSKH", knowledgeId: "KB-03" }];
    expect(filterValidEvidence(MESSAGE, e, KB)).toHaveLength(1);
  });

  it("bỏ bằng chứng knowledge kèm trích dẫn sai", () => {
    const e: Evidence[] = [
      { level: "knowledge", reason: "Giả CSKH", knowledgeId: "KB-03", quote: "bên ngân hàng" },
    ];
    expect(filterValidEvidence(MESSAGE, e, KB)).toHaveLength(0);
  });

  it("giữ bằng chứng verified không cần trích dẫn", () => {
    const e: Evidence[] = [
      {
        level: "verified",
        reason: "Link nằm trong danh sách lừa đảo",
        source: { name: "Google Safe Browsing", checkedAt: "2026-11-25T10:00:00Z" },
      },
    ];
    expect(filterValidEvidence(MESSAGE, e, KB)).toHaveLength(1);
  });
});

describe("capRiskLevel", () => {
  const ai: Evidence = { level: "ai", reason: "Đòi OTP", quote: "đọc mã OTP" };
  const kb: Evidence = { level: "knowledge", reason: "Giả CSKH", knowledgeId: "KB-03" };
  const verified: Evidence = { level: "verified", reason: "Safe Browsing báo lừa đảo" };

  it("không có bằng chứng thì là chưa thấy dấu hiệu, dù đề xuất là nguy hiểm", () => {
    expect(capRiskLevel("danger", [])).toBe("no_signal");
    expect(capRiskLevel("caution", [])).toBe("no_signal");
  });

  it("chỉ có bằng chứng ai thì tối đa là cảnh giác", () => {
    expect(capRiskLevel("danger", [ai])).toBe("caution");
  });

  it("có bằng chứng knowledge thì được nguy hiểm", () => {
    expect(capRiskLevel("danger", [ai, kb])).toBe("danger");
  });

  it("có bằng chứng verified thì được nguy hiểm", () => {
    expect(capRiskLevel("danger", [verified])).toBe("danger");
  });

  it("bằng chứng verified loại hỗ trợ không đủ để nguy hiểm", () => {
    const tld: Evidence = { level: "verified", reason: "Đuôi .top hay bị lạm dụng", weight: "supporting" };
    expect(capRiskLevel("danger", [ai, tld])).toBe("caution");
    expect(capRiskLevel("danger", [tld, verified])).toBe("danger");
  });

  it("không bao giờ nâng mức cao hơn đề xuất", () => {
    expect(capRiskLevel("caution", [verified])).toBe("caution");
    expect(capRiskLevel("no_signal", [kb])).toBe("no_signal");
  });
});
