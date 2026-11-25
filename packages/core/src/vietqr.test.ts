import { describe, expect, it } from "vitest";
import { classifyQr, parseVietQr, qrChecksum } from "./vietqr";

const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, "0")}${value}`;

function vietQr(options: { bin?: string; amount?: string; purpose?: string } = {}): string {
  const receiver = field("00", options.bin ?? "970436") + field("01", "0000000000");
  const body =
    field("00", "01") +
    field("01", "12") +
    field("38", field("00", "A000000727") + field("01", receiver) + field("02", "QRIBFTTA")) +
    field("53", "704") +
    (options.amount ? field("54", options.amount) : "") +
    field("58", "VN") +
    (options.purpose ? field("62", field("08", options.purpose)) : "") +
    "6304";
  return body + qrChecksum(body);
}

describe("qrChecksum", () => {
  it("khớp giá trị kiểm tra chuẩn của CRC-16/CCITT-FALSE", () => {
    expect(qrChecksum("123456789")).toBe("29B1");
  });
});

describe("parseVietQr", () => {
  it("bóc ngân hàng, tài khoản, số tiền, nội dung", () => {
    expect(parseVietQr(vietQr({ amount: "500000", purpose: "nhan hoan tien" }))).toEqual({
      bankBin: "970436",
      bankName: "Vietcombank",
      accountNumber: "0000000000",
      toCard: false,
      amount: "500000",
      merchantName: null,
      purpose: "nhan hoan tien",
      checksumOk: true,
    });
  });

  it("phát hiện mã bị sửa và ngân hàng lạ", () => {
    const edited = vietQr({ amount: "100000" }).replace("5406100000", "5406900000");
    expect(parseVietQr(edited)?.checksumOk).toBe(false);
    expect(parseVietQr(vietQr({ bin: "111111" }))?.bankName).toBeNull();
  });

  it.each(["", "xin chao", "http://a.com", "000201", "00020138100006A000000727", vietQr().slice(0, 30)])(
    "không nhận %j là VietQR",
    (payload) => {
      expect(parseVietQr(payload)).toBeNull();
    },
  );
});

describe("classifyQr", () => {
  it("phân loại link, chữ và mã chuyển tiền", () => {
    expect(classifyQr(" http://momo-vn.top/qua ").kind).toBe("link");
    expect(classifyQr("WIFI:S:quan;P:123;;").kind).toBe("text");
    expect(classifyQr(vietQr()).kind).toBe("payment");
  });
});
