import { describe, expect, it } from "vitest";
import { checkWarnedAccount, maskAccountNumber, WarnedAccountListSchema } from "./account-check";
import { DEMO_WARNED_ACCOUNTS } from "./account-list-demo";
import { EvidenceSchema } from "./schema";
import { BANK_NAMES } from "./vietqr";

const NOW = "2026-12-01T10:00:00.000Z";
const check = (accountNumber: string, bankBin?: string, at = NOW) =>
  checkWarnedAccount({ accountNumber, bankBin }, DEMO_WARNED_ACCOUNTS, at);

describe("danh sách minh hoạ", () => {
  it("đúng cấu trúc, được đánh dấu minh hoạ và chỉ chứa số bịa", () => {
    expect(() => WarnedAccountListSchema.parse(DEMO_WARNED_ACCOUNTS)).not.toThrow();
    expect(DEMO_WARNED_ACCOUNTS.isDemo).toBe(true);
    for (const e of DEMO_WARNED_ACCOUNTS.entries) {
      expect(e.accountNumber.startsWith("0000")).toBe(true);
      expect(e.source.name).toBe("Dữ liệu minh hoạ");
      expect(BANK_NAMES[e.bankBin]).toBeDefined();
    }
  });
});

describe("checkWarnedAccount", () => {
  it("khớp ngân hàng và số: bằng chứng mạnh, ghi rõ minh hoạ, che số", () => {
    const evidence = check("000011112222", "970436");
    expect(EvidenceSchema.parse(evidence)).toMatchObject({ level: "verified", weight: "strong" });
    expect(evidence?.reason).toContain("dữ liệu minh hoạ");
    expect(evidence?.reason).toContain("Vietcombank");
    expect(evidence?.reason).not.toContain("000011112222");
    expect(evidence?.source?.checkedAt).toBe(NOW);
  });

  it("nhận số viết có khoảng trắng, dấu chấm, gạch ngang", () => {
    expect(check("0000 1111.22-22", "970436")).not.toBeNull();
  });

  it("chưa biết ngân hàng: chỉ là bằng chứng phụ", () => {
    expect(check("000011112222")).toMatchObject({ weight: "supporting" });
  });

  it("khác ngân hàng hoặc số lạ: không kết luận gì", () => {
    expect(check("000011112222", "970422")).toBeNull();
    expect(check("000099999999", "970436")).toBeNull();
    expect(check("00001111222", "970436")).toBeNull();
  });

  it("mục quá hạn xét lại thì không dùng", () => {
    expect(check("000011112222", "970436", "2027-06-01T23:00:00.000Z")).not.toBeNull();
    expect(check("000011112222", "970436", "2027-06-02T00:00:00.000Z")).toBeNull();
  });

  it("danh sách thật thì không gắn chữ minh hoạ", () => {
    const real = { ...DEMO_WARNED_ACCOUNTS, isDemo: false };
    const evidence = checkWarnedAccount({ accountNumber: "000011112222", bankBin: "970436" }, real, NOW);
    expect(evidence?.reason).not.toContain("minh hoạ");
  });
});

describe("maskAccountNumber", () => {
  it("chỉ để lộ 4 số cuối", () => {
    expect(maskAccountNumber("0000 1111 2222")).toBe("••••2222");
  });
});
