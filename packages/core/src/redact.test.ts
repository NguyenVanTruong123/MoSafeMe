import { describe, expect, it } from "vitest";
import { passesLuhn, redactSensitive, totalRedactions } from "./redact";

const r = (s: string) => redactSensitive(s);

describe("passesLuhn", () => {
  it("nhận số thẻ thử nghiệm hợp lệ", () => {
    expect(passesLuhn("4111111111111111")).toBe(true);
  });
  it("từ chối dãy số sai checksum", () => {
    expect(passesLuhn("4111111111111112")).toBe(false);
  });
});

describe("redactSensitive: số thẻ", () => {
  it("che số thẻ viết liền, có dấu cách hoặc gạch", () => {
    expect(r("Thẻ 4111111111111111 nhé").text).toBe("Thẻ [SỐ THẺ] nhé");
    expect(r("Thẻ 4111 1111 1111 1111 nhé").text).toBe("Thẻ [SỐ THẺ] nhé");
    expect(r("Thẻ 4111-1111-1111-1111").counts.card).toBe(1);
  });
  it("không coi dãy 16 số sai Luhn là số thẻ (nhưng vẫn che như dãy số dài)", () => {
    const out = r("Mã 4111111111111112");
    expect(out.counts.card).toBe(0);
    expect(out.text).toBe("Mã [DÃY SỐ]");
  });
});

describe("redactSensitive: số điện thoại", () => {
  it("che số di động các kiểu viết", () => {
    expect(r("Gọi 0901234567 nhé").text).toBe("Gọi [SỐ ĐIỆN THOẠI] nhé");
    expect(r("Gọi 0901 234 567").text).toBe("Gọi [SỐ ĐIỆN THOẠI]");
    expect(r("Gọi 0901.234.567").text).toBe("Gọi [SỐ ĐIỆN THOẠI]");
    expect(r("Gọi +84901234567").text).toBe("Gọi [SỐ ĐIỆN THOẠI]");
    expect(r("Gọi +84 90 123 4567").text).toBe("Gọi [SỐ ĐIỆN THOẠI]");
  });
  it("che số cố định 11 số", () => {
    expect(r("Bàn 02838123456").text).toBe("Bàn [SỐ ĐIỆN THOẠI]");
  });
  it("giữ nguyên tổng đài 1900/1800 (số công khai, là bằng chứng hữu ích)", () => {
    expect(r("Gọi 1900545454 để được hỗ trợ").text).toBe("Gọi 1900545454 để được hỗ trợ");
  });
});

describe("redactSensitive: CCCD", () => {
  it("che CCCD 12 số bắt đầu bằng 0", () => {
    expect(r("CCCD của tôi 001099012345").text).toBe("CCCD của tôi [SỐ CCCD]");
  });
  it("che CMND 9 số khi có từ khoá", () => {
    expect(r("Số CMND: 123456789").text).toBe("Số CMND: [SỐ CCCD]");
  });
});

describe("redactSensitive: OTP", () => {
  it("che mã sau từ khoá OTP", () => {
    expect(r("Mã OTP của bạn là 482913.").text).toBe("Mã OTP của bạn là [MÃ OTP].");
    expect(r("ma xac thuc 1234").counts.otp).toBe(0); // không dấu thì không phải từ khoá, và 4 số quá ngắn để che chung
    expect(r("Mã xác thực: 5521").text).toBe("Mã xác thực: [MÃ OTP]");
  });
  it("che mã đứng trước chữ OTP", () => {
    expect(r("482913 là mã OTP, không chia sẻ").text).toBe("[MÃ OTP] là mã OTP, không chia sẻ");
  });
  it("không che số không liên quan OTP", () => {
    expect(r("Khóa trong 30 phút").text).toBe("Khóa trong 30 phút");
    expect(r("barcode 123456").counts.otp).toBe(0);
  });
});

describe("redactSensitive: số tài khoản", () => {
  it("che số tài khoản sau từ khoá", () => {
    expect(r("STK: 19033456789012 Techcombank").text).toBe("STK: [SỐ TÀI KHOẢN] Techcombank");
    expect(r("chuyển vào tài khoản 123 456 789").text).toBe("chuyển vào tài khoản [SỐ TÀI KHOẢN]");
  });
  it("không che số tiền", () => {
    expect(r("Nạp vào tài khoản 2.000.000đ").text).toBe("Nạp vào tài khoản 2.000.000đ");
    expect(r("tài khoản 500000 đồng").text).toBe("tài khoản 500000 đồng");
    expect(r("Nạp 200.000đ để kích hoạt").text).toBe("Nạp 200.000đ để kích hoạt");
  });
  it("không khớp 'tk' nằm giữa từ", () => {
    expect(r("ntk 1234567").counts.bank_account).toBe(0);
  });
});

describe("redactSensitive: tổng hợp", () => {
  it("che dãy số dài còn sót", () => {
    expect(r("Mã hồ sơ 9876543210123").text).toBe("Mã hồ sơ [DÃY SỐ]");
  });
  it("không che số tiền lớn có đơn vị", () => {
    expect(r("Trúng 500000000đ").text).toBe("Trúng 500000000đ");
  });
  it("giữ nguyên link và chữ", () => {
    const s = "Đăng nhập tại vi-tri-an-2026.top để nhận quà 500.000đ";
    expect(r(s).text).toBe(s);
    expect(totalRedactions(r(s).counts)).toBe(0);
  });
  it("che nhiều loại trong một tin nhắn", () => {
    const out = r("Em là CSKH, anh gửi mã OTP 123456 và số thẻ 4111111111111111, gọi lại 0987654321.");
    expect(out.text).toBe("Em là CSKH, anh gửi mã OTP [MÃ OTP] và số thẻ [SỐ THẺ], gọi lại [SỐ ĐIỆN THOẠI].");
    expect(totalRedactions(out.counts)).toBe(3);
  });
});

describe("redactSensitive: cách viết từng bị lọt", () => {
  it("che mã viết cách quãng sau từ khoá", () => {
    expect(r("mã xác nhận: 12 34 56").text).toBe("mã xác nhận: [MÃ OTP]");
    expect(r("OTP 1-2-3-4-5-6 nhé").text).toBe("OTP [MÃ OTP] nhé");
  });
  it("che số tài khoản đứng cạnh tên ngân hàng", () => {
    expect(r("chuyển vào 19034567 MB Bank").text).toBe("chuyển vào [SỐ TÀI KHOẢN] MB Bank");
    expect(r("Vietcombank: 00710001234").counts.bank_account).toBe(1);
  });
  it("không che số tiền và tổng đài cạnh tên ngân hàng", () => {
    expect(r("MB tặng 500000đ").text).toBe("MB tặng 500000đ");
    expect(r("Vietcombank 1900545413").text).toBe("Vietcombank 1900545413");
  });
});

describe("redactSensitive: chữ bắt đầu bằng đ không phải đơn vị tiền", () => {
  it("vẫn che số đứng trước 'đi', 'để'", () => {
    expect(r("stk 190345678910 đi em").text).toBe("stk [SỐ TÀI KHOẢN] đi em");
    expect(r("mã 123456789012345 để nhận").counts.long_number).toBe(1);
  });
  it("vẫn giữ số tiền", () => {
    expect(r("chuyển 500000000 đ nhé").text).toBe("chuyển 500000000 đ nhé");
    expect(r("tổng 500000000 đồng").text).toBe("tổng 500000000 đồng");
  });
});

describe("redactSensitive: số tài khoản 12 số bắt đầu bằng 0", () => {
  it("che là số tài khoản, không phải CCCD, khi đứng cạnh tên ngân hàng", () => {
    const r = redactSensitive("chuyển vào 000055556666 TPBank");
    expect(r.text).toBe("chuyển vào [SỐ TÀI KHOẢN] TPBank");
    expect(r.counts.national_id).toBe(0);
  });
  it("12 số đứng một mình vẫn che là CCCD", () => {
    expect(redactSensitive("số 012345678901 nhé").text).toBe("số [SỐ CCCD] nhé");
  });
});
