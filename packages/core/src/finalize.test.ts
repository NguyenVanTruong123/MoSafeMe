import { describe, expect, it } from "vitest";
import { finalizeAnalysis } from "./finalize";

const TEXT = "Bên mình là CSKH. Bạn đọc giúp mã OTP để mở khóa tài khoản nhé.";
const KB = new Set(["KB-03"]);

const base = {
  level: "danger",
  score: 95,
  summary: "Có dấu hiệu giả danh chăm sóc khách hàng để lấy OTP.",
  clarifyingQuestions: [],
  actions: ["Không đọc mã OTP."],
};

describe("finalizeAnalysis", () => {
  it("giữ nguyên mức nguy hiểm khi có bằng chứng tri thức", () => {
    const out = finalizeAnalysis(
      TEXT,
      {
        ...base,
        evidence: [
          { level: "ai", reason: "Đòi OTP", quote: "đọc giúp mã OTP" },
          { level: "knowledge", reason: "Giả CSKH", knowledgeId: "KB-03" },
        ],
      },
      KB,
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.level).toBe("danger");
    expect(out.result.score).toBe(95);
    expect(out.downgraded).toBe(false);
    expect(out.droppedEvidence).toBe(0);
  });

  it("hạ xuống cảnh giác và giới hạn điểm khi chỉ có bằng chứng AI", () => {
    const out = finalizeAnalysis(
      TEXT,
      { ...base, evidence: [{ level: "ai", reason: "Đòi OTP", quote: "mã OTP" }] },
      KB,
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.level).toBe("caution");
    expect(out.result.score).toBe(70);
    expect(out.downgraded).toBe(true);
  });

  it("bỏ trích dẫn bịa và hạ về chưa thấy dấu hiệu khi không còn bằng chứng", () => {
    const out = finalizeAnalysis(
      TEXT,
      { ...base, evidence: [{ level: "ai", reason: "Đòi chuyển tiền", quote: "chuyển ngay 2 triệu" }] },
      KB,
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.level).toBe("no_signal");
    expect(out.result.score).toBe(30);
    expect(out.result.evidence).toHaveLength(0);
    expect(out.droppedEvidence).toBe(1);
  });

  it("nâng lên nguy hiểm khi hệ thống có bằng chứng mạnh, dù AI chỉ đề xuất cảnh giác", () => {
    const system = [{ level: "verified" as const, reason: "Tên miền giả MoMo: m0mo.vn" }];
    const out = finalizeAnalysis(TEXT, { ...base, level: "caution", score: 50, evidence: [] }, KB, system);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.level).toBe("danger");
    expect(out.result.score).toBe(75);
    expect(out.raisedBySystem).toBe(true);
    expect(out.result.evidence[0]?.reason).toContain("m0mo.vn");
  });

  it("bằng chứng hệ thống loại hỗ trợ chỉ nâng tới cảnh giác", () => {
    const system = [{ level: "verified" as const, reason: "Đuôi .top", weight: "supporting" as const }];
    const out = finalizeAnalysis(TEXT, { ...base, level: "no_signal", score: 5, evidence: [] }, KB, system);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.level).toBe("caution");
    expect(out.result.score).toBe(40);
  });

  it("báo lỗi khi sai khuôn, không lộ nội dung người dùng", () => {
    const out = finalizeAnalysis(TEXT, { ...base, level: "safe", evidence: [] }, KB);
    expect(out.ok).toBe(false);
    if (out.ok) return;
    expect(out.error).toContain("level");
    expect(out.error).not.toContain("OTP");
  });

  it("báo lỗi khi đầu vào không phải object", () => {
    expect(finalizeAnalysis(TEXT, "not json", KB).ok).toBe(false);
  });
});

describe("finalizeAnalysis: lời của AI không được mâu thuẫn kết luận", () => {
  const raw = {
    level: "no_signal",
    score: 0,
    summary: "Link này an toàn.",
    evidence: [{ level: "verified", reason: "Đã kiểm chứng" }],
    clarifyingQuestions: [],
    actions: ["Cứ bấm vào."],
  };

  it("bỏ bằng chứng verified do AI tự nhận và thay câu tóm tắt khi chưa thấy dấu hiệu", () => {
    const out = finalizeAnalysis("abc", raw, new Set());
    expect(out.ok && out.result.evidence).toEqual([]);
    expect(out.ok && out.result.summary).not.toContain("Link này an toàn");
  });

  it("hệ thống nâng mức thì thay tóm tắt và lời khuyên của AI", () => {
    const out = finalizeAnalysis("abc", raw, new Set(), [{ level: "verified", reason: "Tên miền giả" }]);
    expect(out.ok && out.result.level).toBe("danger");
    expect(out.ok && out.result.actions).not.toContain("Cứ bấm vào.");
  });
});
