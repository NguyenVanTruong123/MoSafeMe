import { inspectInput, uniqueEvidence, type ChatTurn, type Evidence } from "@scamlens/core";
import { checkLinks } from "./analyze-pipeline";

export type AttachmentCheck = { evidence: Evidence[]; checkedLinks: number; findings: string[] };

/**
 * Kiểm tra đầy đủ link trong câu hỏi và đoạn gắn thêm trước khi AI trả lời.
 * Trả về null khi không có gì để kiểm tra.
 */
export async function checkQuestion(turn: ChatTurn): Promise<AttachmentCheck | null> {
  const checkedAt = new Date().toISOString();
  const text = [turn.attachment?.text, turn.content].filter(Boolean).join("\n");
  const inspected = inspectInput(text, turn.attachment?.links ?? [], checkedAt);
  if (inspected.checkedLinks === 0 && inspected.evidence.length === 0) return null;

  const { destinations, google, domainAge } = await checkLinks(inspected.linkText, checkedAt);
  const evidence = uniqueEvidence([...google.evidence, ...inspected.evidence, ...destinations.evidence, ...domainAge]);
  const findings =
    evidence.length > 0
      ? evidence.map((e) => e.reason.slice(0, 500)).slice(0, 12)
      : [`Đã kiểm tra ${inspected.checkedLinks} đường link: chưa thấy dấu hiệu (không bảo đảm là an toàn).`];
  return { evidence, checkedLinks: inspected.checkedLinks, findings };
}
