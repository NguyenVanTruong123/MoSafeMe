import { describe, expect, it } from "vitest";
import { levelFromSystemEvidence } from "./finalize";
import { inspectInput } from "./inspect";
import { evidenceFromLinkTargets, unwrapRedirect } from "./link-target";

const AT = "2026-11-25T10:00:00.000Z";

describe("evidenceFromLinkTargets", () => {
  it("chữ ghi tên miền chính thức mà trỏ nơi khác là bằng chứng mạnh", () => {
    const out = evidenceFromLinkTargets([{ text: "momo.vn/qua", href: "http://qua-tang.example.com/" }], AT);
    expect(out).toHaveLength(1);
    expect(out[0]?.weight).toBeUndefined();
    expect(levelFromSystemEvidence(out)).toBe("danger");
  });

  it("tên miền thường trỏ nơi khác chỉ là dấu hiệu phụ", () => {
    const out = evidenceFromLinkTargets([{ text: "baocuatoi.com", href: "https://track.mailer.net/x" }], AT);
    expect(out[0]?.weight).toBe("supporting");
  });

  it("cùng tên miền, chữ không phải địa chỉ, hoặc link bọc của Facebook thì không báo", () => {
    expect(
      evidenceFromLinkTargets(
        [
          { text: "momo.vn", href: "https://www.momo.vn/khuyen-mai" },
          { text: "bấm vào đây", href: "https://example.com/" },
          { text: "momo.vn", href: "https://l.facebook.com/l.php?u=https%3A%2F%2Fmomo.vn%2Fa&h=1" },
        ],
        AT,
      ),
    ).toEqual([]);
  });

  it("gỡ link bọc để lộ đích thật", () => {
    expect(unwrapRedirect("https://www.google.com/url?q=http://xau.example.com/")).toBe("http://xau.example.com/");
  });
});

describe("inspectInput", () => {
  it("link viết né vẫn bị kiểm tra và được ghi nhận", () => {
    const out = inspectInput("Nhận quà tại momo-vn[.]top", [], AT);
    expect(out.contentText).toBe("Nhận quà tại momo-vn.top");
    expect(out.checkedLinks).toBe(1);
    expect(out.evidence.some((e) => e.reason.includes("giả mạo"))).toBe(true);
    expect(out.evidence.some((e) => e.reason.includes("biến dạng"))).toBe(true);
  });

  it("địa chỉ thật của link được kiểm tra dù chữ hiển thị không lộ", () => {
    const out = inspectInput("bấm vào đây", [{ text: "bấm vào đây", href: "http://momo-vn.top/" }], AT);
    expect(out.checkedLinks).toBe(1);
    expect(out.linkText).toContain("http://momo-vn.top/");
    expect(out.contentText).toBe("bấm vào đây");
    expect(levelFromSystemEvidence(out.evidence)).toBe("danger");
  });

  it("link bọc của Facebook được kiểm tra ở đích thật", () => {
    const href = "https://l.facebook.com/l.php?u=http%3A%2F%2Fmomo-vn.top%2F&h=1";
    const out = inspectInput("bấm vào", [{ text: "bấm vào", href }], AT);
    expect(out.linkText).toContain("http://momo-vn.top/");
    expect(out.linkText).not.toContain("l.facebook.com");
    expect(levelFromSystemEvidence(out.evidence)).toBe("danger");
  });

  it("câu thường không sinh bằng chứng", () => {
    expect(inspectInput("Trưa nay đi ăn không?", [], AT).evidence).toEqual([]);
  });
});
