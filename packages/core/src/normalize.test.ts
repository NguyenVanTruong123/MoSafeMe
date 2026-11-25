import { describe, expect, it } from "vitest";
import { normalizeContent } from "./normalize";
import { redactSensitive } from "./redact";
import { extractUrls } from "./url/extract";

const hosts = (text: string) => extractUrls(normalizeContent(text).text).map((u) => u.hostname);

describe("normalizeContent: link viết né", () => {
  it.each([
    "vào momo-vn . top",
    "vào momo-vn[.]top",
    "vào momo-vn(chấm)top",
    "vào momo-vn chấm top",
    "vào momo-vn。top",
    "truy cập www.momo-vn.\ntop",
    "vào mom​o-vn.top",
    "vào mom‍o-vn.top",
    "vào hxxp://momo-vn[.]top",
    "vào ｍｏｍｏ-vn．top",
  ])("bóc đúng tên miền từ %j", (text) => {
    expect(hosts(text)[0]?.replace("www.", "")).toBe("momo-vn.top");
    expect(normalizeContent(text).tricks.length).toBeGreaterThan(0);
  });

  it("nối tên miền nhiều đoạn", () => {
    expect(hosts("vào www . momo . vn")).toEqual(["www.momo.vn"]);
  });

  it.each([
    "Trưa nay ăn gì. Shop quen nhé",
    "Họp xong rồi. Vn-Index tăng",
    "Hôm nay chấm công chưa",
    "Cả nhà 👨‍👩‍👧 đi chơi",
    "một hai ba, dô!",
  ])("không đổi câu bình thường %j", (text) => {
    expect(normalizeContent(text)).toEqual({ text, tricks: [] });
  });
});

describe("normalizeContent: số viết bằng chữ", () => {
  it("đổi thành số để che được", () => {
    const out = normalizeContent("gọi không chín một hai ba bốn năm sáu bảy tám nhé");
    expect(out.text).toBe("gọi 0912345678 nhé");
    expect(out.tricks).toEqual(["spelled_number"]);
    expect(redactSensitive(out.text).text).toBe("gọi [SỐ ĐIỆN THOẠI] nhé");
  });
});
