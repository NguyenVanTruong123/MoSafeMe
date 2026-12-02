import { NO_SIGNAL_SUMMARY } from "../finalize";
import type { AnalysisResult } from "../schema";
import type { VerifiedLabels } from "./labels";
import { hitsToEvidence, type RulesOutcome } from "./rules";
import type { RuleHit } from "./schema";

/** Lời tóm tắt, việc nên làm và tên chiêu do code viết theo luật đã khớp, không lấy lời AI. */

const ACTIONS: readonly { codes: readonly string[]; text: string }[] = [
  { codes: ["N1", "N2", "MD1", "LK1", "LK2", "LK3", "LK4", "LK6"], text: "Không bấm link, không nhập thông tin hay mã OTP vào trang đó." },
  { codes: ["N1", "N2", "MD1", "LK1", "LK2", "LK3", "LK4", "LK6", "EM1"], text: "Tự mở ứng dụng hoặc gõ địa chỉ trang chính thức để kiểm tra, không đi theo link trong tin." },
  { codes: ["EM1"], text: "Không trả lời email đó, không gửi giấy tờ hay mã OTP." },
  { codes: ["N3", "DT1", "DT2", "DT3"], text: "Không gọi lại số trong tin. Tự tra số tổng đài trên trang chính thức." },
  { codes: ["N4", "TK1", "TK2", "TK3", "TK4"], text: "Chưa chuyển tiền. Gọi tổng đài chính thức của ngân hàng hoặc tổ chức để xác minh người nhận." },
  { codes: ["ND1"], text: "Không đưa OTP, mật khẩu, số thẻ cho bất kỳ ai, kể cả người tự xưng nhân viên ngân hàng." },
  { codes: ["ND2", "ND5"], text: "Không chuyển tiền hay đóng phí trước." },
  { codes: ["ND3"], text: "Không cài ứng dụng lạ, không chia sẻ màn hình." },
  { codes: ["ND4"], text: "Không chuyển tiền theo lời đe doạ. Giữ lại tin nhắn và báo công an." },
  { codes: ["ND6"], text: "Liên hệ trực tiếp người hoặc tổ chức đó qua kênh bạn tự tìm để xác minh." },
  { codes: ["ND7"], text: "Không tham gia việc làm, đầu tư hay dịch vụ lấy lại tiền qua tin nhắn." },
  { codes: ["ND9"], text: "Không mở hộ, cho thuê hay bán tài khoản ngân hàng, ví. Người đứng tên tài khoản có thể bị xử lý khi tài khoản dùng để nhận tiền lừa đảo." },
  { codes: ["ND11"], text: "Không nạp tiền vào trò chơi đổi thưởng, cá cược. Tiền nạp vào thường không rút ra được." },
];
/** Tin tuyển việc: luôn dặn câu này, kể cả khi chưa thấy dấu hiệu. */
const JOB_FACTS = ["DU2", "TI6", "NC4"] as const;
const JOB_ACTION = "Không đặt cọc, mua tài liệu hay nạp tiền trước để nhận việc. Nếu bị đòi thì dừng lại.";
const MAX_ACTIONS = 5;

/** Tóm tắt một câu theo mức và luật khớp. */
export function writeSummary(level: RulesOutcome["level"], hits: readonly RuleHit[], aiFailed: boolean): string {
  const tailAi = aiFailed ? " Chưa phân tích được bằng AI, có thể còn dấu hiệu khác." : "";
  if (level === "no_signal") return `${NO_SIGNAL_SUMMARY}${tailAi}`;
  const red = hits.filter((h) => h.level === "danger");
  const yellow = hits.filter((h) => h.level === "caution");
  if (level === "danger") {
    const more = yellow.length > 0 ? ` Có thêm ${yellow.length} dấu hiệu đáng ngờ.` : "";
    return `${red[0]?.reason ?? ""}${more} Đừng làm theo yêu cầu trong tin.${tailAi}`;
  }
  const count = new Set(yellow.map((h) => h.reason)).size;
  return `Có ${count} dấu hiệu đáng ngờ. Hãy kiểm tra kỹ trước khi làm theo.${tailAi}`;
}

export function writeActions(hits: readonly RuleHit[], labels: VerifiedLabels | null): string[] {
  const codes = new Set(hits.map((h) => h.code));
  const fromRules = ACTIONS.filter((a) => a.codes.some((c) => codes.has(c))).map((a) => a.text);
  const fromScenario = codes.has("ND8") && labels?.scenario ? labels.scenario.entry.actions : [];
  const job = JOB_FACTS.some((c) => labels?.facts.has(c)) ? [JOB_ACTION] : [];
  return [...new Set([...job, ...fromRules, ...fromScenario])].slice(0, MAX_ACTIONS);
}

const SCORE: Record<RulesOutcome["level"], number> = { no_signal: 0, caution: 55, danger: 90 };

/** Kết quả dạng cũ, dùng cho khung chat (AI đọc lại kết luận để trả lời câu hỏi tiếp). */
export function composeResult(outcome: RulesOutcome, labels: VerifiedLabels | null): AnalysisResult {
  const scenario = outcome.hits.some((h) => h.code === "ND8") ? labels?.scenario?.entry.title : undefined;
  return {
    level: outcome.level,
    score: SCORE[outcome.level],
    ...(scenario ? { scamType: scenario } : {}),
    summary: writeSummary(outcome.level, outcome.hits, labels === null),
    evidence: hitsToEvidence(outcome.hits),
    clarifyingQuestions: outcome.level === "no_signal" ? [] : (labels?.questions ?? []),
    actions: writeActions(outcome.hits, labels),
  };
}
