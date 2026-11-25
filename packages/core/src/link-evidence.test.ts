import { describe, expect, it } from "vitest";
import { evidenceFromLinks } from "./link-evidence";
import { finalizeAnalysis } from "./finalize";

const AT = "2026-11-25T10:00:00.000Z";

describe("evidenceFromLinks", () => {
  it("tên miền giả MoMo thành bằng chứng mạnh kèm tên miền chính thức", () => {
    const out = evidenceFromLinks("Nhận quà tại momo-vn.top nhé", AT);
    expect(out.checkedLinks).toBe(1);
    const strong = out.evidence.filter((e) => e.weight !== "supporting");
    expect(strong.length).toBeGreaterThan(0);
    expect(strong[0]?.level).toBe("verified");
    expect(strong[0]?.reason).toContain("momo.vn");
    expect(strong[0]?.source?.checkedAt).toBe(AT);
  });

  it("tên miền viết trần không bị báo nhầm là dùng HTTP", () => {
    const out = evidenceFromLinks("Nhận quà tại momo-vn.top", AT);
    expect(out.evidence.some((e) => e.reason.includes("HTTP"))).toBe(false);
    const explicit = evidenceFromLinks("Nhận quà tại http://momo-vn.top", AT);
    expect(explicit.evidence.some((e) => e.reason.includes("HTTP"))).toBe(true);
  });

  it("đuôi tên miền rủi ro chỉ là bằng chứng hỗ trợ", () => {
    const out = evidenceFromLinks("Đăng ký tại vi-tri-an-2026.top", AT);
    expect(out.evidence.length).toBeGreaterThan(0);
    expect(out.evidence.every((e) => e.weight === "supporting")).toBe(true);
  });

  it("tên miền chính thức không tạo bằng chứng nào (không kết luận an toàn)", () => {
    const out = evidenceFromLinks("Xem tại https://momo.vn/khuyen-mai", AT);
    expect(out.checkedLinks).toBe(1);
    expect(out.evidence).toEqual([]);
  });

  it("không có link thì không có gì", () => {
    expect(evidenceFromLinks("Trưa nay đi ăn không?", AT)).toEqual({ evidence: [], checkedLinks: 0 });
  });

  it("đi cùng finalizeAnalysis: link giả nâng mức lên nguy hiểm", () => {
    const text = "Nhận quà tại m0mo.vn";
    const links = evidenceFromLinks(text, AT);
    const out = finalizeAnalysis(
      text,
      { level: "no_signal", score: 5, summary: "Chưa thấy dấu hiệu.", evidence: [], clarifyingQuestions: [], actions: [] },
      new Set(),
      links.evidence,
    );
    expect(out.ok && out.result.level).toBe("danger");
  });
});
