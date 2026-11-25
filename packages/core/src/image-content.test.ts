import { describe, expect, it } from "vitest";
import { buildImageText, describeQr, imageForChat, transcriptToText } from "./image-content";
import { redactSensitive } from "./redact";
import type { QrContent } from "./vietqr";

const PAYMENT: QrContent = {
  kind: "payment",
  payment: {
    bankBin: "970436",
    bankName: "Vietcombank",
    accountNumber: "0123456789012",
    toCard: false,
    amount: "500000",
    merchantName: null,
    purpose: "nhan hoan tien",
    checksumOk: true,
  },
};

describe("transcriptToText", () => {
  it("gắn nhãn khi biết người nói của mọi dòng", () => {
    const out = transcriptToText({
      lines: [
        { speaker: "them", text: "Gửi mã OTP cho em" },
        { speaker: "me", text: "Để làm gì?" },
      ],
    });
    expect(out).toBe("Người kia: Gửi mã OTP cho em\nTôi: Để làm gì?");
  });

  it("có dòng không rõ thì không gắn nhãn", () => {
    const out = transcriptToText({
      lines: [
        { speaker: "unknown", text: "Tặng quà" },
        { speaker: "them", text: " " },
        { speaker: "them", text: "Quét mã" },
      ],
    });
    expect(out).toBe("Tặng quà\nQuét mã");
  });

  it("ảnh không có chữ", () => {
    expect(transcriptToText({ lines: [] })).toBe("");
  });
});

describe("describeQr", () => {
  it("không đưa số tài khoản vào mô tả; số tiền không bị che nhầm", () => {
    const out = describeQr(PAYMENT);
    expect(out).toBe(
      'Mã QR trong ảnh: mã chuyển tiền (quét là chuyển tiền đi) tới Vietcombank, số tiền 500000 đồng, nội dung "nhan hoan tien".',
    );
    expect(out).not.toContain("0123456789012");
    expect(redactSensitive(out).text).toBe(out);
  });

  it("mã chứa link giữ nguyên địa chỉ", () => {
    expect(describeQr({ kind: "link", text: "http://a.top/x" })).toBe("Mã QR trong ảnh chứa: http://a.top/x");
  });
});

describe("buildImageText", () => {
  it("cắt phần chữ nhưng giữ mô tả QR", () => {
    const out = buildImageText("a".repeat(500), { kind: "link", text: "http://a.top" }, 100);
    expect(out).toHaveLength(100);
    expect(out.endsWith("http://a.top")).toBe(true);
  });

  it("chỉ có một phần", () => {
    expect(buildImageText("chữ", null, 100)).toBe("chữ");
    expect(buildImageText("", null, 100)).toBe("");
  });
});

describe("imageForChat", () => {
  it("luôn cho biết đây là ảnh, kể cả khi không có chữ", () => {
    expect(imageForChat("Nhóm người\nở sân bóng.", "", 500)).toBe(
      "Ảnh người dùng gửi.\nMô tả hình: Nhóm người ở sân bóng.\nChữ trong ảnh: không đọc được chữ nào.",
    );
  });

  it("kèm chữ đọc được và không quá độ dài", () => {
    expect(imageForChat("", "Quét mã", 500)).toBe("Ảnh người dùng gửi.\nChữ trong ảnh:\nQuét mã");
    expect(imageForChat("x".repeat(900), "y".repeat(900), 400)).toHaveLength(400);
  });
});
