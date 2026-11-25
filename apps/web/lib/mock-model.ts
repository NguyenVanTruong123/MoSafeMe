/**
 * TẠM THỜI: giả lập đầu ra của LLM khi chưa gọi được model thật.
 * File này sẽ bị xoá khi nối AI SDK. Kết quả của nó vẫn đi qua `finalizeAnalysis`
 * trong core, nên các quy tắc bằng chứng được áp dụng giống hệt khi dùng AI thật.
 */

type MockKnowledge = { id: string; title: string };

/** Kho tri thức mẫu. Nguồn thật sẽ được bổ sung ở bước làm kho tri thức. */
export const MOCK_KNOWLEDGE: readonly MockKnowledge[] = [
  { id: "KB-MOCK-OTP", title: "Giả danh nhân viên hỗ trợ để xin mã OTP" },
  { id: "KB-MOCK-TASK", title: "Việc nhẹ lương cao, làm nhiệm vụ phải nạp tiền trước" },
  { id: "KB-MOCK-GIFT", title: "Giả chương trình tặng quà, tri ân để lừa đăng nhập trang giả" },
];

export const MOCK_KNOWLEDGE_IDS: ReadonlySet<string> = new Set(MOCK_KNOWLEDGE.map((k) => k.id));

type Rule = {
  pattern: RegExp;
  reason: string;
  knowledgeId?: string;
};

const RULES: readonly Rule[] = [
  { pattern: /(tri ân|nhận quà|trúng thưởng)/iu, reason: "Hứa tặng quà, tiền thưởng để dụ bấm link hoặc đăng nhập.", knowledgeId: "KB-MOCK-GIFT" },
  { pattern: /\b[a-z0-9-]+\.(top|xyz|click|icu|vip)\b/iu, reason: "Đường link dùng tên miền giá rẻ, hay gặp trong lừa đảo. Lớp kiểm tra link thật sẽ xác minh thêm." },
  { pattern: /chỉ còn hôm nay/iu, reason: "Tạo cảm giác gấp gáp để người đọc không kịp suy nghĩ." },
  { pattern: /(đọc|gửi|cung cấp|nhập)[^.?!]{0,20}mã OTP/iu, reason: "Yêu cầu cung cấp mã OTP. Tổ chức tài chính không bao giờ xin OTP.", knowledgeId: "KB-MOCK-OTP" },
  { pattern: /(bị khóa|khóa trong \d+ phút|phong tỏa)/iu, reason: "Tạo áp lực thời gian, doạ khoá tài khoản." },
  { pattern: /không tắt máy/iu, reason: "Giữ nạn nhân trên cuộc gọi, không cho kịp hỏi người khác." },
  { pattern: /việc nhẹ lương cao/iu, reason: "Lời mời việc nhẹ lương cao, dấu hiệu tuyển dụng lừa đảo.", knowledgeId: "KB-MOCK-TASK" },
  { pattern: /nạp [\d.,]+\s?(đ|k|nghìn|triệu)/iu, reason: "Yêu cầu nạp tiền trước để nhận việc hoặc hoa hồng." },
  { pattern: /chuyển khoản vào tài khoản/iu, reason: "Yêu cầu chuyển khoản vào tài khoản lạ." },
];

type MockEvidence = {
  level: "ai" | "knowledge";
  reason: string;
  quote?: string;
  knowledgeId?: string;
  source?: { name: string };
};

function evidenceFor(text: string): MockEvidence[] {
  const out: MockEvidence[] = [];
  for (const rule of RULES) {
    const match = rule.pattern.exec(text);
    if (!match) continue;
    out.push({ level: "ai", reason: rule.reason, quote: match[0] });
    if (rule.knowledgeId) {
      const kb = MOCK_KNOWLEDGE.find((k) => k.id === rule.knowledgeId);
      out.push({
        level: "knowledge",
        reason: `Khớp kịch bản đã biết: ${kb?.title ?? rule.knowledgeId}`,
        knowledgeId: rule.knowledgeId,
        source: { name: "Kho tri thức mẫu (sẽ thay bằng nguồn chính thức)" },
      });
    }
  }
  return out;
}

/** Giả lập một câu trả lời của LLM, có cố ý chèn một trích dẫn bịa để minh hoạ bộ lọc. */
export async function mockAnalyze(text: string): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 600));
  const evidence = evidenceFor(text);
  const signals = evidence.filter((e) => e.level === "ai").length;

  if (signals > 0) {
    // Mô phỏng AI "bịa" bằng chứng: câu này không có trong văn bản nên sẽ bị core loại bỏ.
    evidence.push({ level: "ai", reason: "Đòi mật khẩu đăng nhập.", quote: "cho em xin mật khẩu" });
  }

  const level = signals >= 2 ? "danger" : signals === 1 ? "caution" : "no_signal";
  return {
    level,
    score: Math.min(10 + signals * 30, 100),
    scamType: evidence.find((e) => e.level === "knowledge")?.reason.replace("Khớp kịch bản đã biết: ", ""),
    summary:
      signals === 0
        ? "Chưa thấy dấu hiệu lừa đảo trong đoạn này. Vẫn nên cẩn thận nếu được yêu cầu chuyển tiền hay cung cấp mã."
        : "Đoạn tin nhắn có những dấu hiệu thường gặp trong các vụ lừa đảo.",
    evidence,
    clarifyingQuestions:
      signals === 0 ? [] : ["Bạn có thể cho mình số tổng đài chính thức để mình tự gọi lại không?"],
    actions:
      signals === 0
        ? ["Nếu sau đó có yêu cầu chuyển tiền, hãy quét lại."]
        : [
            "Không cung cấp mã OTP, mật khẩu hay chuyển tiền.",
            "Tự liên hệ tổng đài chính thức in trên ứng dụng hoặc thẻ để xác minh.",
            "Báo cáo tài khoản này trên nền tảng nhắn tin.",
          ],
  };
}
