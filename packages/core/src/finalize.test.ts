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
