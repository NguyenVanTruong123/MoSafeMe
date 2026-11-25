import { describe, expect, it } from "vitest";
import { formatConversation } from "./conversation";
import { normalizeContent } from "./normalize";
import { redactSensitive } from "./redact";

describe("formatConversation", () => {
  it("ghi nhãn từng tin, gộp xuống dòng trong tin, bỏ tin rỗng", () => {
    const out = formatConversation([
      { speaker: "them", text: "Chào anh,\n  em bên hỗ trợ" },
      { speaker: "me", text: "   " },
      { speaker: "me", text: "Có việc gì?" },
    ]);
    expect(out).toBe("Người kia: Chào anh, em bên hỗ trợ\nTôi: Có việc gì?");
  });

  it("nhãn không làm hỏng bước làm sạch và che dữ liệu", () => {
    const out = formatConversation([
      { speaker: "them", text: "Đọc mã OTP 482913 cho em." },
      { speaker: "me", text: "Top quá" },
    ]);
    const cleaned = redactSensitive(normalizeContent(out).text).text;
    expect(cleaned).toBe("Người kia: Đọc mã OTP [MÃ OTP] cho em.\nTôi: Top quá");
  });
});
