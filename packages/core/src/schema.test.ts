import { describe, expect, it } from "vitest";
import { AnalysisResultSchema, SourceSchema } from "./schema";

const valid = {
  level: "caution",
  score: 60,
  summary: "Tin nhắn đòi mã OTP.",
  evidence: [{ level: "ai", reason: "Đòi OTP", quote: "đọc mã OTP" }],
  clarifyingQuestions: ["Bạn là ai và gọi từ số nào?"],
  actions: ["Không đọc mã OTP cho bất kỳ ai."],
};

describe("AnalysisResultSchema", () => {
  it("nhận kết quả hợp lệ", () => {
    expect(AnalysisResultSchema.safeParse(valid).success).toBe(true);
  });

  it("không có mức 'safe'", () => {
    expect(AnalysisResultSchema.safeParse({ ...valid, level: "safe" }).success).toBe(false);
  });

  it("từ chối điểm ngoài 0-100", () => {
    expect(AnalysisResultSchema.safeParse({ ...valid, score: 120 }).success).toBe(false);
  });

  it("từ chối quá 3 câu hỏi gợi ý", () => {
    const r = AnalysisResultSchema.safeParse({ ...valid, clarifyingQuestions: ["a", "b", "c", "d"] });
    expect(r.success).toBe(false);
  });
});

describe("SourceSchema", () => {
  it("chỉ nhận link http/https", () => {
    expect(SourceSchema.safeParse({ name: "x", url: "https://momo.vn" }).success).toBe(true);
    expect(SourceSchema.safeParse({ name: "x", url: "javascript:alert(1)" }).success).toBe(false);
  });
});
